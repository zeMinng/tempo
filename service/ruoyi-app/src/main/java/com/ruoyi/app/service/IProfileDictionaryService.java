package com.ruoyi.app.service;

import java.util.List;
import com.ruoyi.app.dto.response.ProfileCategoryVo;
import com.ruoyi.app.dto.response.ProfileDictionaryOptionVo;
import com.ruoyi.app.dto.response.ProfileTemplateVo;

public interface IProfileDictionaryService
{
    List<ProfileCategoryVo> getCategories();
    List<ProfileDictionaryOptionVo> getPlaces();
    List<ProfileTemplateVo> getTemplates();
}
