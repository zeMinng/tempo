package com.ruoyi.web.controller.app;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.dto.profile.ProfileArchivePageVo;
import com.ruoyi.app.dto.profile.ProfileArchiveQuery;
import com.ruoyi.app.service.profile.IProfileDataService;
import com.ruoyi.common.constant.HttpStatus;
import com.ruoyi.common.core.controller.BaseController;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.core.page.TableDataInfo;

/** Admin 只读查看 C 端用户的个人档案与身材数据。 */
@RestController
@RequestMapping("/system/app-profile")
public class AppProfileController extends BaseController
{
    @Autowired
    private IProfileDataService profileDataService;

    @PreAuthorize("@ss.hasPermi('app:profile:query')")
    @GetMapping("/measures/{userId}")
    public AjaxResult measures(@PathVariable Long userId)
    {
        return success(profileDataService.getMeasures(userId));
    }

    @PreAuthorize("@ss.hasPermi('app:profile:query')")
    @GetMapping("/archives")
    public TableDataInfo archives(@RequestParam Long userId, @ModelAttribute ProfileArchiveQuery query)
    {
        ProfileArchivePageVo page = profileDataService.searchArchives(userId, query);
        TableDataInfo table = new TableDataInfo();
        table.setCode(HttpStatus.SUCCESS);
        table.setMsg("查询成功");
        table.setTotal(page.getTotal());
        table.setRows(page.getRows());
        return table;
    }

    @PreAuthorize("@ss.hasPermi('app:profile:query')")
    @GetMapping("/archives/{userId}/{archiveId}")
    public AjaxResult archive(@PathVariable Long userId, @PathVariable Long archiveId)
    {
        return success(profileDataService.getArchive(userId, archiveId));
    }
}
