package com.ruoyi.app.controller.task;

import java.util.Map;

import org.springframework.web.bind.annotation.*;
import com.ruoyi.app.service.task.TaskService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C 端事项：规则维护与完成/跳过/暂停。
 */
@RestController
@RequestMapping("/app/tasks")
public class AppTaskController {
    private final TaskService service;

    public AppTaskController(TaskService service) {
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
        return AjaxResult.success(service.save(SecurityUtils.getUserId(), null, body));
    }

    @PutMapping("/{id}")
    public AjaxResult update(@PathVariable("id") Long id, @RequestBody Map<String, Object> body) {
        return AjaxResult.success(service.save(SecurityUtils.getUserId(), id, body));
    }

    @DeleteMapping("/{id}")
    public AjaxResult delete(@PathVariable("id") Long id) {
        service.delete(SecurityUtils.getUserId(), id);
        return AjaxResult.success();
    }

    @PostMapping("/{id}/logs")
    public AjaxResult log(@PathVariable("id") Long id, @RequestBody Map<String, Object> body) {
        return AjaxResult.success(service.log(SecurityUtils.getUserId(), id, body));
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
