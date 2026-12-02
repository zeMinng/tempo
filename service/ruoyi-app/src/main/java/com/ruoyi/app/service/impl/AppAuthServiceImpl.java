package com.ruoyi.app.service.impl;

import java.util.Date;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.client.WechatApiClient;
import com.ruoyi.app.client.WechatSession;
import com.ruoyi.app.domain.AppUser;
import com.ruoyi.app.domain.AppUserWechat;
import com.ruoyi.app.domain.vo.LoginResultVo;
import com.ruoyi.app.mapper.AppUserWechatMapper;
import com.ruoyi.app.service.IAppAuthService;
import com.ruoyi.app.service.IAppUserService;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.utils.DateUtils;
import com.ruoyi.common.utils.StringUtils;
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
}
