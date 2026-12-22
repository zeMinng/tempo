package com.ruoyi.app.controller.supply;

import org.springframework.web.bind.annotation.*;
import com.ruoyi.app.service.supply.SupplyService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.SecurityUtils;

/**
 * C 端物件的历史流水，按日期范围读取。
 */
@RestController
@RequestMapping("/app/supply-logs")
public class AppSupplyLogController {
    private final SupplyService service;

    public AppSupplyLogController(SupplyService service) {
        this.service = service;
    }

    @GetMapping
    public AjaxResult records(@RequestParam("start") String start, @RequestParam("end") String end) {
        return AjaxResult.success(service.records(SecurityUtils.getUserId(), start, end));
    }
}
