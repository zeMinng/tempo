package com.ruoyi.app.service.auth.impl;

import java.util.Date;
import java.util.ArrayList;
import java.util.List;
import java.nio.charset.StandardCharsets;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.client.WechatApiClient;
import com.ruoyi.app.client.WechatSession;
import com.ruoyi.app.domain.entity.AppUser;
import com.ruoyi.app.domain.entity.AppUserWechat;
import com.ruoyi.app.domain.entity.AppUserIdentity;
import com.ruoyi.app.dto.account.AppIdentityVo;
import com.ruoyi.app.dto.auth.LoginResultVo;
import com.ruoyi.app.mapper.AppUserWechatMapper;
import com.ruoyi.app.mapper.AppUserIdentityMapper;
import com.ruoyi.app.service.auth.IAppAuthService;
import com.ruoyi.app.service.auth.IAppAuthCodeService;
import com.ruoyi.app.service.account.IAppUserService;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.utils.DateUtils;
import com.ruoyi.common.utils.StringUtils;
import com.ruoyi.common.utils.SecurityUtils;
import com.ruoyi.framework.web.service.TokenService;

/**
 * C端登录编排实现
 * 
 * @author tempo
 */
@Service
public class AppAuthServiceImpl implements IAppAuthService
{
    @Autowired
    private WechatApiClient wechatApiClient;

    @Autowired
    private AppUserWechatMapper appUserWechatMapper;

    @Autowired
    private AppUserIdentityMapper appUserIdentityMapper;

    @Autowired
    private IAppAuthCodeService authCodeService;

    @Autowired
    private IAppUserService appUserService;

    @Autowired
    private TokenService tokenService;

    @Override
    public LoginResultVo login(String code)
    {
        if (StringUtils.isEmpty(code))
        {
            throw new ServiceException("登录凭证 code 不能为空");
        }

        // 1. code 换 openid/unionid/session_key
        WechatSession session = wechatApiClient.code2Session(code);

        // 2. 按 (appid, openid) 查绑定，首次登录自动建号 + 建绑定
        AppUserWechat wechat = appUserWechatMapper.selectByAppidAndOpenid(session.getAppid(), session.getOpenid());
        AppUser user;
        if (wechat == null)
        {
            // 首次登录：建号（自动注册）
            user = new AppUser();
            user.setNickname("微信用户");
            user.setAvatar("");
            user.setStatus("0");
            appUserService.insertUser(user);

            wechat = new AppUserWechat();
            wechat.setUserId(user.getUserId());
            wechat.setAppid(session.getAppid());
            wechat.setOpenid(session.getOpenid());
            wechat.setUnionid(session.getUnionid());
            wechat.setSessionKey(session.getSessionKey());
            appUserWechatMapper.insertWechat(wechat);
        }
        else
        {
            user = appUserService.selectUserById(wechat.getUserId());
            if (user == null)
            {
                throw new ServiceException("用户不存在或数据异常，请稍后重试");
            }
            if (!"0".equals(user.getStatus()))
            {
                throw new ServiceException("账号已被停用");
            }
            // 刷新 session_key（用于后续解密手机号）
            if (StringUtils.isNotEmpty(session.getSessionKey()))
            {
                wechat.setSessionKey(session.getSessionKey());
                appUserWechatMapper.updateSessionKey(wechat);
            }
        }

        // 3. 复用若依 TokenService 签发 JWT（C 端主体，Redis 前缀 app_tokens:）
        LoginUser loginUser = new LoginUser();
        loginUser.setUserId(user.getUserId());
        loginUser.setLoginType(LoginUser.LOGIN_TYPE_APP);
        String accessToken = tokenService.createToken(loginUser);

        // 4. 组装返回
        LoginResultVo result = new LoginResultVo();
        result.setUserId(user.getUserId());
        result.setAccessToken(accessToken);
        result.setExpiresTime(DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, new Date(loginUser.getExpireTime())));
        result.setNickname(user.getNickname());
        result.setAvatar(user.getAvatar());
        return result;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LoginResultVo loginByPassword(String type, String target, String password)
    {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        validatePassword(password);
        AppUserIdentity identity = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        if (identity == null) throw new ServiceException("账号或密码错误");
        AppUser user = requireActiveUser(identity.getUserId());
        if (StringUtils.isEmpty(user.getPasswordHash()) || !SecurityUtils.matchesPassword(password, user.getPasswordHash()))
            throw new ServiceException("账号或密码错误");
        return createLoginResult(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LoginResultVo register(String type, String target, String code, String password)
    {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        validatePassword(password);
        authCodeService.verify(identityType, identifier, code);
        if (appUserIdentityMapper.selectByIdentity(identityType, identifier) != null)
            throw new ServiceException("该账号已注册，请直接登录或重置密码");

        AppUser user = new AppUser();
        user.setNickname("Tempo用户");
        user.setAvatar("");
        user.setStatus("0");
        user.setPasswordHash(SecurityUtils.encryptPassword(password));
        if ("EMAIL".equals(identityType)) user.setEmail(identifier);
        else user.setPhone(identifier);
        appUserService.insertUser(user);
        insertIdentity(user.getUserId(), identityType, identifier);
        return createLoginResult(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void resetPassword(String type, String target, String code, String password)
    {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        validatePassword(password);
        authCodeService.verify(identityType, identifier, code);
        AppUserIdentity identity = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        if (identity == null) throw new ServiceException("账号尚未注册");
        updatePassword(identity.getUserId(), password);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void setPassword(Long userId, String type, String target, String code, String password)
    {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        validatePassword(password);
        authCodeService.verify(identityType, identifier, code);
        AppUserIdentity identity = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        if (identity == null || !userId.equals(identity.getUserId()))
            throw new ServiceException("验证码账号未绑定到当前 Tempo 账号");
        updatePassword(userId, password);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void bindIdentity(Long userId, String type, String target, String code)
    {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        authCodeService.verify(identityType, identifier, code);
        requireActiveUser(userId);
        AppUserIdentity existing = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        if (existing != null)
        {
            if (userId.equals(existing.getUserId())) return;
            throw new ServiceException("该邮箱或手机号已绑定其他账号，请先登录对应账号");
        }
        List<AppUserIdentity> current = appUserIdentityMapper.selectByUserId(userId);
        for (AppUserIdentity item : current)
            if (identityType.equals(item.getIdentityType())) throw new ServiceException("该账号已绑定" + label(identityType));
        insertIdentity(userId, identityType, identifier);
        AppUser update = new AppUser();
        update.setUserId(userId);
        if ("EMAIL".equals(identityType)) update.setEmail(identifier);
        else update.setPhone(identifier);
        appUserService.updateUser(update);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void bindWechat(Long userId, String code)
    {
        if (StringUtils.isEmpty(code)) throw new ServiceException("登录凭证 code 不能为空");
        requireActiveUser(userId);
        WechatSession session = wechatApiClient.code2Session(code);
        AppUserWechat existing = appUserWechatMapper.selectByAppidAndOpenid(session.getAppid(), session.getOpenid());
        if (existing != null)
        {
            if (userId.equals(existing.getUserId())) return;
            throw new ServiceException("该微信已绑定其他 Tempo 账号。请登录原账号后绑定邮箱或手机号");
        }
        AppUserWechat wechat = new AppUserWechat();
        wechat.setUserId(userId);
        wechat.setAppid(session.getAppid());
        wechat.setOpenid(session.getOpenid());
        wechat.setUnionid(session.getUnionid());
        wechat.setSessionKey(session.getSessionKey());
        appUserWechatMapper.insertWechat(wechat);
    }

    @Override
    public List<AppIdentityVo> listIdentities(Long userId)
    {
        List<AppIdentityVo> result = new ArrayList<>();
        if (!appUserWechatMapper.selectByUserId(userId).isEmpty())
            result.add(new AppIdentityVo("WECHAT", "微信已绑定", true));
        else
            result.add(new AppIdentityVo("WECHAT", "", false));
        for (AppUserIdentity identity : appUserIdentityMapper.selectByUserId(userId))
            result.add(new AppIdentityVo(identity.getIdentityType(), mask(identity.getIdentityType(), identity.getIdentifier()), true));
        for (String type : new String[] { "PHONE", "EMAIL" })
        {
            boolean present = result.stream().anyMatch(item -> type.equals(item.getType()));
            if (!present) result.add(new AppIdentityVo(type, "", false));
        }
        return result;
    }

    private void insertIdentity(Long userId, String type, String identifier)
    {
        AppUserIdentity identity = new AppUserIdentity();
        identity.setUserId(userId);
        identity.setIdentityType(type);
        identity.setIdentifier(identifier);
        appUserIdentityMapper.insertIdentity(identity);
    }

    private void updatePassword(Long userId, String password)
    {
        requireActiveUser(userId);
        AppUser update = new AppUser();
        update.setUserId(userId);
        update.setPasswordHash(SecurityUtils.encryptPassword(password));
        appUserService.updateUser(update);
    }

    private void validatePassword(String password)
    {
        if (password == null || password.length() < 8 || password.length() > 64
                || password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ServiceException("密码需为 8–64 个字符，且不能超过 72 字节");
    }

    private AppUser requireActiveUser(Long userId)
    {
        AppUser user = appUserService.selectUserById(userId);
        if (user == null) throw new ServiceException("用户不存在或数据异常，请稍后重试");
        if (!"0".equals(user.getStatus())) throw new ServiceException("账号已被停用");
        return user;
    }

    private LoginResultVo createLoginResult(AppUser user)
    {
        LoginUser loginUser = new LoginUser();
        loginUser.setUserId(user.getUserId());
        loginUser.setLoginType(LoginUser.LOGIN_TYPE_APP);
        String accessToken = tokenService.createToken(loginUser);
        LoginResultVo result = new LoginResultVo();
        result.setUserId(user.getUserId());
        result.setAccessToken(accessToken);
        result.setExpiresTime(DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, new Date(loginUser.getExpireTime())));
        result.setNickname(user.getNickname());
        result.setAvatar(user.getAvatar());
        return result;
    }

    private String label(String type) { return "EMAIL".equals(type) ? "邮箱" : "手机号"; }
    private String mask(String type, String value)
    {
        if ("EMAIL".equals(type))
        {
            int at = value.indexOf('@');
            return at <= 1 ? "***" + value.substring(Math.max(at, 0)) : value.substring(0, 1) + "***" + value.substring(at);
        }
        return value.length() < 7 ? "***" : value.substring(0, 3) + "****" + value.substring(value.length() - 4);
    }
}
