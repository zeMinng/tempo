package com.ruoyi.web.controller.app;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.domain.AppUser;
import com.ruoyi.app.domain.WechatLoginBody;
import com.ruoyi.app.domain.AuthCodeBody;
import com.ruoyi.app.domain.vo.AppIdentityVo;
import com.ruoyi.app.domain.vo.ProfileVo;
import com.ruoyi.app.service.IAppAuthService;
import com.ruoyi.app.service.IAppUserService;
import com.ruoyi.common.annotation.Anonymous;
import com.ruoyi.common.annotation.RateLimiter;
import com.ruoyi.common.enums.LimitType;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.utils.SecurityUtils;
import com.ruoyi.framework.web.service.TokenService;

/**
 * C端微信登录
 * 
 * @author tempo
 */
@RestController
@RequestMapping("/auth")
public class WechatAuthController
{
    @Autowired
    private IAppAuthService appAuthService;

    @Autowired
    private IAppUserService appUserService;

    @Autowired
    private TokenService tokenService;

    @Autowired
    private com.ruoyi.app.service.impl.AppAuthCodeService authCodeService;

    /**
     * 微信一键登录（匿名）
     */
    @Anonymous
    @PostMapping("/wechat-login")
    public AjaxResult wechatLogin(@RequestBody WechatLoginBody body)
    {
        return AjaxResult.success(appAuthService.login(body.getCode()));
    }

    /** 发送邮箱或手机号验证码（匿名） */
    @Anonymous
    @RateLimiter(time = 3600, count = 20, limitType = LimitType.IP)
    @PostMapping("/code/send")
    public AjaxResult sendCode(@RequestBody AuthCodeBody body)
    {
        String type = authCodeService.normalizeType(body.getType());
        String target = authCodeService.normalizeTarget(type, body.getTarget());
        authCodeService.send(type, target);
        return AjaxResult.success();
    }

    /** 邮箱或手机号密码登录 */
    @Anonymous
    @RateLimiter(time = 60, count = 10, limitType = LimitType.IP)
    @PostMapping("/password-login")
    public AjaxResult passwordLogin(@RequestBody AuthCodeBody body)
    {
        return AjaxResult.success(appAuthService.loginByPassword(body.getType(), body.getTarget(), body.getPassword()));
    }

    /** 邮箱或手机号验证码注册并设置密码 */
    @Anonymous
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP)
    @PostMapping("/register")
    public AjaxResult register(@RequestBody AuthCodeBody body)
    {
        return AjaxResult.success(appAuthService.register(body.getType(), body.getTarget(), body.getCode(), body.getPassword()));
    }

    /** 忘记密码：通过已绑定身份验证码重置 */
    @Anonymous
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP)
    @PostMapping("/password/reset")
    public AjaxResult resetPassword(@RequestBody AuthCodeBody body)
    {
        appAuthService.resetPassword(body.getType(), body.getTarget(), body.getCode(), body.getPassword());
        return AjaxResult.success();
    }

    /** 已登录用户通过已绑定身份验证码设置或修改密码 */
    @PostMapping("/password/set")
    public AjaxResult setPassword(@RequestBody AuthCodeBody body)
    {
        appAuthService.setPassword(SecurityUtils.getUserId(), body.getType(), body.getTarget(), body.getCode(), body.getPassword());
        return AjaxResult.success();
    }

    /** 已登录用户验证后绑定邮箱或手机号 */
    @PostMapping("/identity/bind")
    public AjaxResult bindIdentity(@RequestBody AuthCodeBody body)
    {
        appAuthService.bindIdentity(SecurityUtils.getUserId(), body.getType(), body.getTarget(), body.getCode());
        return AjaxResult.success();
    }

    /** 已登录用户将当前微信身份绑定到该账号 */
    @PostMapping("/identity/wechat-bind")
    public AjaxResult bindWechat(@RequestBody WechatLoginBody body)
    {
        appAuthService.bindWechat(SecurityUtils.getUserId(), body.getCode());
        return AjaxResult.success();
    }

    /** 当前账号已绑定的邮箱、手机号 */
    @GetMapping("/identities")
    public AjaxResult identities()
    {
        java.util.List<AppIdentityVo> identities = appAuthService.listIdentities(SecurityUtils.getUserId());
        return AjaxResult.success(identities);
    }

    /**
     * 获取当前登录用户信息
     */
    @GetMapping("/profile")
    public AjaxResult profile()
    {
        Long userId = SecurityUtils.getUserId();
        AppUser user = appUserService.selectUserById(userId);
        if (user == null)
        {
            return AjaxResult.error("用户不存在");
        }
        return AjaxResult.success(new ProfileVo(user.getUserId(), user.getNickname(), user.getAvatar()));
    }

    /**
     * 退出登录
     */
    @DeleteMapping("/logout")
    public AjaxResult logout()
    {
        LoginUser loginUser = SecurityUtils.getLoginUser();
        tokenService.delLoginUser(loginUser);
        return AjaxResult.success();
    }
}
