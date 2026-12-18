package com.ruoyi.app.controller.auth;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.dto.auth.AppAuthRequest;
import com.ruoyi.app.dto.auth.WechatLoginRequest;
import com.ruoyi.app.service.auth.IAppAuthCodeService;
import com.ruoyi.app.service.auth.IAppAuthService;
import com.ruoyi.common.annotation.Anonymous;
import com.ruoyi.common.annotation.RateLimiter;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.enums.LimitType;
import com.ruoyi.common.utils.SecurityUtils;
import com.ruoyi.framework.web.service.TokenService;

/**
 * C端登录、注册、密码和会话接口。
 */
@RestController
@RequestMapping("/auth")
public class AppAuthController {
    @Autowired
    private IAppAuthService appAuthService;

    @Autowired
    private IAppAuthCodeService authCodeService;

    @Autowired
    private TokenService tokenService;

    /**
     * 微信一键登录（匿名）
     */
    @Anonymous
    @PostMapping("/wechat-login")
    public AjaxResult wechatLogin(@RequestBody WechatLoginRequest body) {
        return AjaxResult.success(appAuthService.login(body.getCode()));
    }

    /**
     * 发送邮箱或手机号验证码（匿名）
     */
    @Anonymous
    @RateLimiter(time = 3600, count = 20, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/code/send")
    public AjaxResult sendCode(@RequestBody AppAuthRequest body) {
        String type = authCodeService.normalizeType(body.getType());
        String target = authCodeService.normalizeTarget(type, body.getTarget());
        authCodeService.send(type, target);
        return AjaxResult.success();
    }

    /**
     * 邮箱或手机号密码登录
     */
    @Anonymous
    @RateLimiter(time = 60, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/password-login")
    public AjaxResult passwordLogin(@RequestBody AppAuthRequest body) {
        return AjaxResult.success(appAuthService.loginByPassword(body.getType(), body.getTarget(), body.getPassword()));
    }

    /**
     * 邮箱或手机号验证码注册并设置密码
     */
    @Anonymous
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/register")
    public AjaxResult register(@RequestBody AppAuthRequest body) {
        return AjaxResult.success(appAuthService.register(body.getType(), body.getTarget(), body.getCode(), body.getPassword()));
    }

    /**
     * 忘记密码：通过已绑定身份验证码重置
     */
    @Anonymous
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/password/reset")
    public AjaxResult resetPassword(@RequestBody AppAuthRequest body) {
        appAuthService.resetPassword(body.getType(), body.getTarget(), body.getCode(), body.getPassword());
        return AjaxResult.success();
    }

    /**
     * 已登录用户通过已绑定身份验证码设置或修改密码
     */
    @PostMapping("/password/set")
    public AjaxResult setPassword(@RequestBody AppAuthRequest body) {
        appAuthService.setPassword(SecurityUtils.getUserId(), body.getType(), body.getTarget(), body.getCode(), body.getPassword());
        return AjaxResult.success();
    }

    /**
     * 退出登录
     */
    @DeleteMapping("/logout")
    public AjaxResult logout() {
        LoginUser loginUser = SecurityUtils.getLoginUser();
        tokenService.delLoginUser(loginUser);
        return AjaxResult.success();
    }
}
