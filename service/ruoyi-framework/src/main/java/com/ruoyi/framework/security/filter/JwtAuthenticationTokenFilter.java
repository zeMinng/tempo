package com.ruoyi.framework.security.filter;

import java.io.IOException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import com.ruoyi.common.core.domain.model.LoginUser;
import com.ruoyi.common.utils.SecurityUtils;
import com.ruoyi.common.utils.StringUtils;
import com.ruoyi.framework.web.service.TokenService;

/**
 * token过滤器 验证token有效性
 * 
 * @author ruoyi
 */
@Component
public class JwtAuthenticationTokenFilter extends OncePerRequestFilter
{
    @Autowired
    private TokenService tokenService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException
    {
        LoginUser loginUser = tokenService.getLoginUser(request);
        if (StringUtils.isNotNull(loginUser) && !isLoginTypeAllowed(request, response, loginUser))
        {
            return;
        }
        if (StringUtils.isNotNull(loginUser) && StringUtils.isNull(SecurityUtils.getAuthentication()))
        {
            tokenService.verifyToken(loginUser);
            UsernamePasswordAuthenticationToken authenticationToken = new UsernamePasswordAuthenticationToken(loginUser, null, loginUser.getAuthorities());
            authenticationToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authenticationToken);
        }
        chain.doFilter(request, response);
    }

    /**
     * Keep C端 and admin tokens within their respective API namespaces.
     * The WeChat login endpoint is public and may be called regardless of an old token.
     */
    private boolean isLoginTypeAllowed(HttpServletRequest request, HttpServletResponse response, LoginUser loginUser)
            throws IOException
    {
        String path = request.getServletPath();
        boolean isPublicAppAuth = "/auth/wechat-login".equals(path)
                || "/auth/code/send".equals(path)
                || "/auth/password-login".equals(path) || "/auth/register".equals(path)
                || "/auth/password/reset".equals(path);
        if (isPublicAppAuth)
        {
            return true;
        }

        boolean isAppPath = path.startsWith("/auth/") || path.startsWith("/app/");
        boolean isAppLogin = LoginUser.LOGIN_TYPE_APP.equals(loginUser.getLoginType());
        if (isAppLogin == isAppPath)
        {
            return true;
        }

        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":403,\"msg\":\"无权访问该接口\"}");
        return false;
    }
}
