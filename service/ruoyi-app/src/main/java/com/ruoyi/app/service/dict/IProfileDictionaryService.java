package com.ruoyi.app.service.dict;

import java.util.List;

import com.ruoyi.app.dto.dict.ProfileCategoryVo;
import com.ruoyi.app.dto.dict.ProfileDictionaryOptionVo;
import com.ruoyi.app.dto.dict.ProfileTemplateVo;

public interface IProfileDictionaryService {
    List<ProfileCategoryVo> getCategories();

    List<ProfileDictionaryOptionVo> getPlaces();

    List<ProfileTemplateVo> getTemplates();
}
