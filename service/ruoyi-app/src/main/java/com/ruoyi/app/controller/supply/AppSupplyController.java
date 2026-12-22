package com.ruoyi.app.controller.supply;

import java.util.Map;

import org.springframework.web.bind.annotation.*;
import com.ruoyi.app.service.supply.SupplyService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C 端物件：档案维护与换新/购买/开封/用完等动作。
 */
@RestController
@RequestMapping("/app/supplies")
public class AppSupplyController {
    private final SupplyService service;

    public AppSupplyController(SupplyService service) {
        this.service = service;
    }

    @GetMapping
    public AjaxResult list() {
        return AjaxResult.success(service.list(SecurityUtils.getUserId()));
    }

    @GetMapping("/{id}")
    public AjaxResult detail(@PathVariable("id") Long id) {
        return AjaxResult.success(service.detail(SecurityUtils.getUserId(), id));
    }

    @PostMapping
    public AjaxResult create(@RequestBody Map<String, Object> body) {
        return AjaxResult.success(service.create(SecurityUtils.getUserId(), body));
    }

    @PostMapping("/{id}/logs")
    public AjaxResult action(@PathVariable("id") Long id, @RequestBody Map<String, Object> body) {
        return AjaxResult.success(service.action(SecurityUtils.getUserId(), id, body));
    }

    @PostMapping("/{id}/pause")
    public AjaxResult pause(@PathVariable("id") Long id) {
        return AjaxResult.success(service.pause(SecurityUtils.getUserId(), id, true));
    }

    @PostMapping("/{id}/resume")
    public AjaxResult resume(@PathVariable("id") Long id) {
        return AjaxResult.success(service.pause(SecurityUtils.getUserId(), id, false));
    }
}
