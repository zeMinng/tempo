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
import com.ruoyi.app.domain.vo.ProfileVo;
import com.ruoyi.app.service.IAppAuthService;
import com.ruoyi.app.service.IAppUserService;
import com.ruoyi.common.annotation.Anonymous;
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

    /**
     * 微信一键登录（匿名）
     */
    @Anonymous
    @PostMapping("/wechat-login")
    public AjaxResult wechatLogin(@RequestBody WechatLoginBody body)
    {
        return AjaxResult.success(appAuthService.login(body.getCode()));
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
