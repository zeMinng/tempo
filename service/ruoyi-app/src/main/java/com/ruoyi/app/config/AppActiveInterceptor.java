package com.ruoyi.app.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import com.ruoyi.app.service.account.IAppUserService;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C端活跃时间拦截器
 *
 * 所有带 token 的 C 端请求统一在这里刷新 tempo_user.last_active_time，
 * 不再挂在某个具体业务接口上。写入频率由 SQL 侧「60 秒内不重复写」的条件控制，
 * 这里每次请求只发一条 PK 命中的 UPDATE，命中条件才真正落库。
 *
 * @author tempo
 */
@Component
public class AppActiveInterceptor implements HandlerInterceptor {
    private static final Logger log = LoggerFactory.getLogger(AppActiveInterceptor.class);

    @Autowired
    private IAppUserService appUserService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Authentication authentication = SecurityUtils.getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LoginUser loginUser)) {
            // 公开接口（登录、发码、注册等）没有登录态，直接放行
            return true;
        }
        if (!LoginUser.LOGIN_TYPE_APP.equals(loginUser.getLoginType())) {
            // 后台账号走管理端接口，不记 C 端活跃
            return true;
        }
        try {
            appUserService.updateLastActiveTime(loginUser.getUserId());
        } catch (Exception e) {
            // 活跃时间只是统计口径，写失败不能让正常请求失败
            log.warn("刷新最近活跃时间失败 userId={}", loginUser.getUserId(), e);
        }
        return true;
    }
}
