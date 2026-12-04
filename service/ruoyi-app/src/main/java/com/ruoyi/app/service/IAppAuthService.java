package com.ruoyi.app.service;

import com.ruoyi.app.dto.response.LoginResultVo;
import com.ruoyi.app.dto.response.AppIdentityVo;
import java.util.List;

/**
 * C端登录编排
 * 
 * @author tempo
 */
public interface IAppAuthService
{
    /**
     * 微信登录：code 换 openid → 查/建号 → 签 JWT
     */
    LoginResultVo login(String code);

    LoginResultVo loginByPassword(String type, String target, String password);

    LoginResultVo register(String type, String target, String code, String password);

    void resetPassword(String type, String target, String code, String password);

    void setPassword(Long userId, String type, String target, String code, String password);

    void bindIdentity(Long userId, String type, String target, String code);

    void bindWechat(Long userId, String code);

    List<AppIdentityVo> listIdentities(Long userId);
}
