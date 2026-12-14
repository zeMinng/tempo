package com.ruoyi.app.service.impl;

import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.dto.response.ProfileCategoryVo;
import com.ruoyi.app.dto.response.ProfileDictionaryOptionVo;
import com.ruoyi.app.dto.response.ProfileTemplateVo;
import com.ruoyi.app.service.IProfileDictionaryService;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.common.core.domain.entity.SysDictType;
import com.ruoyi.system.service.ISysDictTypeService;

/** Read separate app dictionary groups from the standard RuoYi dictionary tables. */
@Service
public class ProfileDictionaryServiceImpl implements IProfileDictionaryService
{
    private static final String PREFIX = "tempo_profile_";
    private static final String CATEGORY_ROOT_TYPE = PREFIX + "category_root";
    private static final String CATEGORY_CHILD_PREFIX = PREFIX + "category_";
    private static final String PLACE_TYPE = PREFIX + "place";
    private static final String TEMPLATE_TYPE = PREFIX + "template";
    private static final String TEMPLATE_FIELD_PREFIX = PREFIX + "attr_";

    @Autowired
    private ISysDictTypeService dictTypeService;

    @Override
    public List<ProfileCategoryVo> getCategories()
    {
        List<ProfileCategoryVo> result = new ArrayList<>();
        if (!isTypeActive(CATEGORY_ROOT_TYPE)) return result;

        for (SysDictData root : safe(dictTypeService.selectDictDataByType(CATEGORY_ROOT_TYPE)))
        {
            ProfileCategoryVo node = category(root, null);
            String childType = CATEGORY_CHILD_PREFIX + root.getDictValue();
            if (!CATEGORY_ROOT_TYPE.equals(childType) && isTypeActive(childType))
            {
                for (SysDictData child : safe(dictTypeService.selectDictDataByType(childType)))
                {
                    node.getChildren().add(category(child, root.getDictCode()));
                }
            }
            result.add(node);
        }
        return result;
    }

    @Override
    public List<ProfileDictionaryOptionVo> getPlaces()
    {
        return isTypeActive(PLACE_TYPE) ? options(dictTypeService.selectDictDataByType(PLACE_TYPE)) : new ArrayList<>();
    }

    @Override
    public List<ProfileTemplateVo> getTemplates()
    {
        List<ProfileTemplateVo> result = new ArrayList<>();
        if (!isTypeActive(TEMPLATE_TYPE)) return result;

        for (SysDictData template : safe(dictTypeService.selectDictDataByType(TEMPLATE_TYPE)))
        {
            ProfileTemplateVo item = new ProfileTemplateVo();
            item.setId(template.getDictCode());
            item.setCode(template.getDictValue());
            item.setLabel(template.getDictLabel());
            item.setSort(template.getDictSort());
            item.setStatus(template.getStatus());
            String fieldsType = TEMPLATE_FIELD_PREFIX + template.getDictValue();
            item.setFields(isTypeActive(fieldsType)
                    ? options(dictTypeService.selectDictDataByType(fieldsType)) : new ArrayList<>());
            result.add(item);
        }
        return result;
    }

    private boolean isTypeActive(String dictType)
    {
        SysDictType type = dictTypeService.selectDictTypeByType(dictType);
        return type != null && "0".equals(type.getStatus());
    }

    private ProfileCategoryVo category(SysDictData data, Long parentId)
    {
        ProfileCategoryVo result = new ProfileCategoryVo();
        result.setId(data.getDictCode());
        result.setCode(data.getDictValue());
        result.setLabel(data.getDictLabel());
        result.setSort(data.getDictSort());
        result.setStatus(data.getStatus());
        result.setParentId(parentId);
        return result;
    }

    private List<ProfileDictionaryOptionVo> options(List<SysDictData> rows)
    {
        List<ProfileDictionaryOptionVo> result = new ArrayList<>();
        for (SysDictData row : safe(rows))
        {
            ProfileDictionaryOptionVo option = new ProfileDictionaryOptionVo(row.getDictValue(), row.getDictLabel(), row.getDictSort());
            option.setStatus(row.getStatus());
            result.add(option);
        }
        return result;
    }

    private List<SysDictData> safe(List<SysDictData> rows)
    {
        return rows == null ? List.of() : rows;
    }
}
