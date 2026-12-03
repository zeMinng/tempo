package com.ruoyi.web.controller.system;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.domain.AppUser;
import com.ruoyi.app.service.IAppUserService;
import com.ruoyi.common.annotation.Log;
import com.ruoyi.common.core.controller.BaseController;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.core.page.TableDataInfo;
import com.ruoyi.common.enums.BusinessType;
import com.ruoyi.common.exception.ServiceException;

/** Admin management for C端 Tempo accounts. */
@RestController
@RequestMapping("/system/app-user")
public class AppUserController extends BaseController
{
    @Autowired
    private IAppUserService appUserService;

    @PreAuthorize("@ss.hasPermi('app:user:list')")
    @GetMapping("/list")
    public TableDataInfo list(AppUser query)
    {
        startPage();
        List<AppUser> users = appUserService.selectUserList(query);
        return getDataTable(users);
    }

    @PreAuthorize("@ss.hasPermi('app:user:edit')")
    @Log(title = "App 用户管理", businessType = BusinessType.UPDATE)
    @PutMapping("/status")
    public AjaxResult updateStatus(@RequestBody AppUser user)
    {
        if (user.getUserId() == null || !("0".equals(user.getStatus()) || "1".equals(user.getStatus())))
        {
            throw new ServiceException("用户编号或账号状态无效");
        }
        return toAjax(appUserService.updateUser(user));
    }
}
