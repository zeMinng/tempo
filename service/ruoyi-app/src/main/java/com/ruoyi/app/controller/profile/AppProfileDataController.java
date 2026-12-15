package com.ruoyi.app.controller.profile;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.dto.profile.ProfileArchiveRequest;
import com.ruoyi.app.dto.profile.ProfileArchiveVo;
import com.ruoyi.app.dto.profile.ProfileMeasureVo;
import com.ruoyi.app.service.profile.IProfileDataService;
import com.ruoyi.common.core.domain.AjaxResult;
import com.ruoyi.common.utils.SecurityUtils;

/** 登录 C 端用户的私有档案数据接口。 */
@RestController
@RequestMapping("/app/profile")
public class AppProfileDataController
{
    @Autowired private IProfileDataService profileDataService;

    @GetMapping("/measures")
    public AjaxResult measures()
    {
        return AjaxResult.success(profileDataService.getMeasures(SecurityUtils.getUserId()));
    }

    @PutMapping("/measures")
    public AjaxResult updateMeasures(@RequestBody ProfileMeasureVo body)
    {
        profileDataService.updateMeasures(SecurityUtils.getUserId(), body);
        return AjaxResult.success();
    }

    @GetMapping("/archives")
    public AjaxResult archives(@RequestParam(value = "keyword", required = false) String keyword)
    {
        List<ProfileArchiveVo> archives = profileDataService.listArchives(SecurityUtils.getUserId(), keyword);
        return AjaxResult.success(archives);
    }

    @GetMapping("/archives/{id}")
    public AjaxResult archive(@PathVariable("id") Long archiveId)
    {
        return AjaxResult.success(profileDataService.getArchive(SecurityUtils.getUserId(), archiveId));
    }

    @PostMapping("/archives")
    public AjaxResult createArchive(@RequestBody ProfileArchiveRequest body)
    {
        return AjaxResult.success(profileDataService.createArchive(SecurityUtils.getUserId(), body));
    }

    @PutMapping("/archives/{id}")
    public AjaxResult updateArchive(@PathVariable("id") Long archiveId, @RequestBody ProfileArchiveRequest body)
    {
        return AjaxResult.success(profileDataService.updateArchive(SecurityUtils.getUserId(), archiveId, body));
    }

    @DeleteMapping("/archives/{id}")
    public AjaxResult deleteArchive(@PathVariable("id") Long archiveId)
    {
        profileDataService.deleteArchive(SecurityUtils.getUserId(), archiveId);
        return AjaxResult.success();
    }
}
