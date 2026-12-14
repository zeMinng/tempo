package com.ruoyi.app.controller.dict;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.ruoyi.app.service.dict.IProfileDictionaryService;
import com.ruoyi.common.core.domain.AjaxResult;

/** Separate read endpoints for each C-end profile dictionary group. */
@RestController
@RequestMapping("/app/dict")
public class AppProfileDictController
{
    @Autowired
    private IProfileDictionaryService profileDictionaryService;

    @GetMapping("/profile/categories")
    public AjaxResult categories()
    {
        return AjaxResult.success(profileDictionaryService.getCategories());
    }

    @GetMapping("/profile/places")
    public AjaxResult places()
    {
        return AjaxResult.success(profileDictionaryService.getPlaces());
    }

    @GetMapping("/profile/templates")
    public AjaxResult templates()
    {
        return AjaxResult.success(profileDictionaryService.getTemplates());
    }
}
