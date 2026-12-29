package com.ruoyi.app.controller.account;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.domain.entity.AppUser;
import com.ruoyi.app.dto.auth.AppAuthRequest;
import com.ruoyi.app.dto.auth.WechatLoginRequest;
import com.ruoyi.app.dto.account.AppIdentityVo;
import com.ruoyi.app.dto.account.AppProfileUpdateRequest;
import com.ruoyi.app.dto.account.ProfileVo;
import com.ruoyi.app.service.auth.IAppAuthService;
import com.ruoyi.app.service.account.IAppUserService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.annotation.RateLimiter;
import com.ruoyi.common.enums.LimitType;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C端个人资料和身份绑定接口。
 */
@RestController
@RequestMapping("/auth")
public class AppAccountController {
    @Autowired
    private IAppAuthService appAuthService;

    @Autowired
    private IAppUserService appUserService;

    /**
     * 已登录用户验证后绑定邮箱或手机号
     */
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/identity/bind")
    public AjaxResult bindIdentity(@RequestBody AppAuthRequest body) {
        appAuthService.bindIdentity(SecurityUtils.getUserId(), body.getType(), body.getTarget(), body.getCode());
        return AjaxResult.success();
    }

    /**
     * 已登录用户将当前微信身份绑定到该账号
     */
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/identity/wechat-bind")
    public AjaxResult bindWechat(@RequestBody WechatLoginRequest body) {
        appAuthService.bindWechat(SecurityUtils.getUserId(), body.getCode());
        return AjaxResult.success();
    }

    /**
     * 已登录用户二次验证后解绑身份；解绑会吊销该账号的全部会话。
     */
    @RateLimiter(time = 3600, count = 10, limitType = LimitType.IP_ACCOUNT)
    @PostMapping("/identity/unbind")
    public AjaxResult unbindIdentity(@RequestBody AppAuthRequest body) {
        appAuthService.unbindIdentity(SecurityUtils.getUserId(), body.getType(), body.getTarget(), body.getCode());
        return AjaxResult.success();
    }

    /**
     * 当前账号已绑定的微信、邮箱和手机号
     */
    @GetMapping("/identities")
    public AjaxResult identities() {
        List<AppIdentityVo> identities = appAuthService.listIdentities(SecurityUtils.getUserId());
        return AjaxResult.success(identities);
    }

    /**
     * 获取当前登录用户信息
     */
    @GetMapping("/profile")
    public AjaxResult profile() {
        Long userId = SecurityUtils.getUserId();
        AppUser user = appUserService.selectUserById(userId);
        if (user == null) {
            return AjaxResult.error("用户不存在");
        }
        // 小程序冷启动或切回前台时会调本接口，视为一次活跃（SQL 侧按分钟去重）
        appUserService.updateLastActiveTime(userId);
        return AjaxResult.success(new ProfileVo(user.getUserId(), user.getNickname(), user.getAvatar()));
    }

    /**
     * 修改当前用户的昵称与头像，改完返回最新资料，前端直接回写登录态
     */
    @PutMapping("/profile")
    public AjaxResult updateProfile(@RequestBody AppProfileUpdateRequest body) {
        Long userId = SecurityUtils.getUserId();
        String nickname = body.getNickname() == null ? null : body.getNickname().trim();
        // 空串视为「不改」，避免把昵称清空
        if (nickname != null && nickname.isEmpty()) {
            nickname = null;
        }
        if (nickname != null && nickname.length() > 20) {
            return AjaxResult.error("昵称最多 20 个字");
        }
        String avatar = body.getAvatar() == null ? null : body.getAvatar().trim();
        if (avatar != null && avatar.length() > 500) {
            return AjaxResult.error("头像地址过长");
        }
        AppUser user = new AppUser();
        user.setUserId(userId);
        user.setNickname(nickname);
        user.setAvatar(avatar);
        appUserService.updateUser(user);
        AppUser saved = appUserService.selectUserById(userId);
        if (saved == null) {
            return AjaxResult.error("用户不存在");
        }
        return AjaxResult.success(new ProfileVo(saved.getUserId(), saved.getNickname(), saved.getAvatar()));
    }
}
