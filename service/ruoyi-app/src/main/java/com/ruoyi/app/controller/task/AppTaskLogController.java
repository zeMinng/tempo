package com.ruoyi.app.controller.task;

import org.springframework.web.bind.annotation.*;
import com.ruoyi.app.service.task.TaskService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C 端事项的历史流水，按日期范围读取。
 */
@RestController
@RequestMapping("/app/task-logs")
public class AppTaskLogController {
    private final TaskService service;

    public AppTaskLogController(TaskService service) {
        this.service = service;
    }

    @GetMapping
    public AjaxResult records(@RequestParam("start") String start, @RequestParam("end") String end) {
        return AjaxResult.success(service.records(SecurityUtils.getUserId(), start, end));
    }
}
