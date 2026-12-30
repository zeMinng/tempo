package com.ruoyi.app.service.auth.impl;

import java.util.Date;
import java.util.ArrayList;
import java.util.List;
import java.nio.charset.StandardCharsets;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.client.WechatApiClient;
import com.ruoyi.app.client.WechatSession;
import com.ruoyi.app.domain.entity.AppUser;
import com.ruoyi.app.domain.entity.AppUserIdentity;
import com.ruoyi.app.dto.account.AppIdentityVo;
import com.ruoyi.app.dto.auth.LoginResultVo;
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
public class AppAuthServiceImpl implements IAppAuthService {
    @Autowired
    private WechatApiClient wechatApiClient;

    @Autowired
    private AppUserIdentityMapper appUserIdentityMapper;

    @Autowired
    private IAppAuthCodeService authCodeService;

    @Autowired
    private IAppUserService appUserService;

    @Autowired
    private TokenService tokenService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LoginResultVo login(String code) {
        if (StringUtils.isEmpty(code)) throw new ServiceException("登录凭证 code 不能为空");
        WechatSession session = wechatApiClient.code2Session(code);
        AppUserIdentity wechat = appUserIdentityMapper.selectWechat(session.getAppid(), session.getOpenid());

        // UnionID 在微信开放平台下跨应用稳定，可将同一微信账号关联到既有 Tempo 用户。
        if (wechat == null && StringUtils.isNotEmpty(session.getUnionid())) {
            wechat = appUserIdentityMapper.selectWechatByUnionid(session.getUnionid());
            if (wechat != null) {
                wechat.setIdentifier(session.getAppid() + ":" + session.getOpenid());
                wechat.setProviderAppid(session.getAppid());
                wechat.setProviderSubject(session.getOpenid());
                wechat.setProviderUnionid(session.getUnionid());
                try {
                    appUserIdentityMapper.updateIdentity(wechat);
                } catch (DuplicateKeyException e) {
                    throw identityConflict();
                }
            }
        }

        AppUser user = null;
        if (wechat == null) {
            user = new AppUser();
            user.setNickname("微信用户");
            user.setAvatar("");
            user.setStatus("0");
            appUserService.insertUser(user);
            try {
                appUserIdentityMapper.insertIdentity(wechatIdentity(user.getUserId(), session.getAppid(), session.getOpenid(), session.getUnionid()));
            } catch (DuplicateKeyException e) {
                // 并发首登时数据库唯一键选出唯一赢家，清理本次临时用户并读取赢家绑定。
                appUserService.deleteUserById(user.getUserId());
                wechat = appUserIdentityMapper.selectWechat(session.getAppid(), session.getOpenid());
                if (wechat == null && StringUtils.isNotEmpty(session.getUnionid()))
                    wechat = appUserIdentityMapper.selectWechatByUnionid(session.getUnionid());
                if (wechat == null) throw identityConflict();
            }
        }
        if (wechat != null) user = appUserService.selectUserById(wechat.getUserId());
        if (user == null) throw new ServiceException("用户不存在或数据异常，请稍后重试");
        if (!"0".equals(user.getStatus())) throw new ServiceException("账号已被停用");
        return createLoginResult(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LoginResultVo loginByPassword(String type, String target, String password) {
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
    public LoginResultVo register(String type, String target, String code, String password) {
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
        appUserService.insertUser(user);
        insertIdentity(user.getUserId(), identityType, identifier);
        return createLoginResult(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void resetPassword(String type, String target, String code, String password) {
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
    public void setPassword(Long userId, String type, String target, String code, String password) {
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
    public void bindIdentity(Long userId, String type, String target, String code) {
        String identityType = authCodeService.normalizeType(type);
        String identifier = authCodeService.normalizeTarget(identityType, target);
        authCodeService.verify(identityType, identifier, code);
        requireActiveUser(userId);
        AppUserIdentity existing = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        if (existing != null && !userId.equals(existing.getUserId())) throw identityConflict();
        List<AppUserIdentity> current = appUserIdentityMapper.selectByUserId(userId);
        AppUserIdentity currentType = current.stream().filter(item -> identityType.equals(item.getIdentityType())).findFirst().orElse(null);
        if (currentType == null) insertIdentity(userId, identityType, identifier);
        else {
            if (identifier.equals(currentType.getIdentifier())) return;
            currentType.setIdentifier(identifier);
            try {
                appUserIdentityMapper.updateIdentity(currentType);
            } catch (DuplicateKeyException e) {
                throw identityConflict();
            }
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void bindWechat(Long userId, String code) {
        if (StringUtils.isEmpty(code)) throw new ServiceException("登录凭证 code 不能为空");
        requireActiveUser(userId);
        WechatSession session = wechatApiClient.code2Session(code);
        AppUserIdentity existing = appUserIdentityMapper.selectWechat(session.getAppid(), session.getOpenid());
        if (existing == null && StringUtils.isNotEmpty(session.getUnionid()))
            existing = appUserIdentityMapper.selectWechatByUnionid(session.getUnionid());
        if (existing != null) {
            if (userId.equals(existing.getUserId())) return;
            throw identityConflict();
        }
        AppUserIdentity currentWechat = appUserIdentityMapper.selectByUserId(userId).stream()
                .filter(item -> "WECHAT".equals(item.getIdentityType())).findFirst().orElse(null);
        AppUserIdentity replacement = wechatIdentity(userId, session.getAppid(), session.getOpenid(), session.getUnionid());
        if (currentWechat == null) insertIdentity(replacement);
        else {
            replacement.setId(currentWechat.getId());
            try {
                appUserIdentityMapper.updateIdentity(replacement);
            } catch (DuplicateKeyException e) {
                throw identityConflict();
            }
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void unbindIdentity(Long userId, String type, String target, String code) {
        requireActiveUser(userId);
        String identityType;
        AppUserIdentity identity;
        if ("WECHAT".equalsIgnoreCase(type)) {
            if (StringUtils.isEmpty(code)) throw new ServiceException("微信身份验证凭证不能为空");
            WechatSession session = wechatApiClient.code2Session(code);
            identityType = "WECHAT";
            identity = appUserIdentityMapper.selectWechat(session.getAppid(), session.getOpenid());
        } else {
            identityType = authCodeService.normalizeType(type);
            String identifier = authCodeService.normalizeTarget(identityType, target);
            authCodeService.verify(identityType, identifier, code);
            identity = appUserIdentityMapper.selectByIdentity(identityType, identifier);
        }
        if (identity == null || !userId.equals(identity.getUserId()))
            throw new ServiceException("验证码身份未绑定到当前账号");
        if (appUserIdentityMapper.selectByUserId(userId).size() <= 1)
            throw new ServiceException("账号至少需要保留一种登录方式");
        appUserIdentityMapper.deleteIdentity(userId, identityType);
        tokenService.revokeAppSessions(userId);
    }

    @Override
    public List<AppIdentityVo> listIdentities(Long userId) {
        List<AppIdentityVo> result = new ArrayList<>();
        List<AppUserIdentity> identities = appUserIdentityMapper.selectByUserId(userId);
        if (identities.stream().anyMatch(item -> "WECHAT".equals(item.getIdentityType())))
            result.add(new AppIdentityVo("WECHAT", "微信已绑定", true));
        else
            result.add(new AppIdentityVo("WECHAT", "", false));
        for (AppUserIdentity identity : identities)
            if (!"WECHAT".equals(identity.getIdentityType()))
                result.add(new AppIdentityVo(identity.getIdentityType(), mask(identity.getIdentityType(), identity.getIdentifier()), true));
        for (String type : new String[]{"PHONE", "EMAIL"}) {
            boolean present = result.stream().anyMatch(item -> type.equals(item.getType()));
            if (!present) result.add(new AppIdentityVo(type, "", false));
        }
        return result;
    }

    private void insertIdentity(Long userId, String type, String identifier) {
        AppUserIdentity identity = new AppUserIdentity();
        identity.setUserId(userId);
        identity.setIdentityType(type);
        identity.setIdentifier(identifier);
        insertIdentity(identity);
    }

    private void insertIdentity(AppUserIdentity identity) {
        try {
            appUserIdentityMapper.insertIdentity(identity);
        } catch (DuplicateKeyException e) {
            throw identityConflict();
        }
    }

    private AppUserIdentity wechatIdentity(Long userId, String appid, String openid, String unionid) {
        AppUserIdentity identity = new AppUserIdentity();
        identity.setUserId(userId);
        identity.setIdentityType("WECHAT");
        identity.setIdentifier(appid + ":" + openid);
        identity.setProvider("WECHAT");
        identity.setProviderAppid(appid);
        identity.setProviderSubject(openid);
        identity.setProviderUnionid(unionid);
        return identity;
    }

    private ServiceException identityConflict() {
        return new ServiceException("该身份已绑定其他账号，请切换账号或完成二次验证后重试", 40901);
    }

    private void updatePassword(Long userId, String password) {
        requireActiveUser(userId);
        AppUser update = new AppUser();
        update.setUserId(userId);
        update.setPasswordHash(SecurityUtils.encryptPassword(password));
        appUserService.updateUser(update);
        tokenService.revokeAppSessions(userId);
    }

    private void validatePassword(String password) {
        if (password == null || password.length() < 8 || password.length() > 64
                || password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ServiceException("密码需为 8–64 个字符，且不能超过 72 字节");
    }

    private AppUser requireActiveUser(Long userId) {
        AppUser user = appUserService.selectUserById(userId);
        if (user == null) throw new ServiceException("用户不存在或数据异常，请稍后重试");
        if (!"0".equals(user.getStatus())) throw new ServiceException("账号已被停用");
        return user;
    }

    private LoginResultVo createLoginResult(AppUser user) {
        LoginUser loginUser = new LoginUser();
        loginUser.setUserId(user.getUserId());
        loginUser.setLoginType(LoginUser.LOGIN_TYPE_APP);
        String accessToken = tokenService.createToken(loginUser);
        // 微信、手机号/邮箱密码登录与注册都走这里，登录时间只在这一处落库
        appUserService.updateLastLoginTime(user.getUserId());
        LoginResultVo result = new LoginResultVo();
        result.setUserId(user.getUserId());
        result.setAccessToken(accessToken);
        result.setExpiresTime(DateUtils.parseDateToStr(DateUtils.YYYY_MM_DD_HH_MM_SS, new Date(loginUser.getExpireTime())));
        result.setNickname(user.getNickname());
        result.setAvatar(user.getAvatar());
        result.setNeedProfile(needsProfile(user));
        return result;
    }

    /**
     * 资料是否还没填：只看昵称，还是空或注册时的占位值就算没填。
     * 头像不参与判断——用户只想让「谁叫什么」有意义，换不换头像随他自己。
     * 这里只做判断不落库，用户跳过引导下次登录还会被问，直到真的起了名字。
     */
    private boolean needsProfile(AppUser user) {
        String nickname = user.getNickname() == null ? "" : user.getNickname().trim();
        return nickname.isEmpty() || "微信用户".equals(nickname) || "Tempo用户".equals(nickname);
    }

    private String mask(String type, String value) {
        if ("EMAIL".equals(type)) {
            int at = value.indexOf('@');
            return at <= 1 ? "***" + value.substring(Math.max(at, 0)) : value.substring(0, 1) + "***" + value.substring(at);
        }
        return value.length() < 7 ? "***" : value.substring(0, 3) + "****" + value.substring(value.length() - 4);
    }
}
