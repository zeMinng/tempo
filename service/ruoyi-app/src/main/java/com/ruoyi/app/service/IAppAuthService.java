package com.ruoyi.app.service;

import com.ruoyi.app.domain.vo.LoginResultVo;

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
}
