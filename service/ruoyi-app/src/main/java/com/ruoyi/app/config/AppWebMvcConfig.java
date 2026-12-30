package com.ruoyi.app.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * C端 Web 配置
 *
 * @author tempo
 */
@Configuration
public class AppWebMvcConfig implements WebMvcConfigurer {
    @Autowired
    private AppActiveInterceptor appActiveInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(appActiveInterceptor)
            .addPathPatterns("/app/**", "/auth/**")
            // 公开接口没有登录态，列出来只是让「这里不记活跃」这件事显式可见
            .excludePathPatterns("/auth/wechat-login", "/auth/code/send", "/auth/password-login",
                "/auth/register", "/auth/password/reset");
    }
}
