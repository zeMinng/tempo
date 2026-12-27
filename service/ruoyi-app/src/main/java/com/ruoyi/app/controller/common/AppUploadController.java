package com.ruoyi.app.controller.common;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.ruoyi.common.config.RuoYiConfig;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.file.FileUploadUtils;
import com.ruoyi.framework.config.ServerConfig;

/**
 * C 端图片上传。
 *
 * <p>落盘逻辑与后台 /common/upload 相同，但在 /app 命名空间下另开一条：
 * 令牌端隔离（JwtAuthenticationTokenFilter）只让 C 端令牌访问 /auth/** 与 /app/**，
 * 直连 /common/upload 会被判 403。
 */
@RestController
@RequestMapping("/app")
public class AppUploadController {
    private final ServerConfig serverConfig;

    public AppUploadController(ServerConfig serverConfig) {
        this.serverConfig = serverConfig;
    }

    @PostMapping("/upload")
    public AjaxResult upload(@RequestParam("file") MultipartFile file) throws Exception {
        String fileName = FileUploadUtils.upload(RuoYiConfig.getUploadPath(), file);
        AjaxResult ajax = AjaxResult.success();
        ajax.put("url", serverConfig.getUrl() + fileName);
        ajax.put("fileName", fileName);
        ajax.put("originalFilename", file.getOriginalFilename());
        return ajax;
    }
}
