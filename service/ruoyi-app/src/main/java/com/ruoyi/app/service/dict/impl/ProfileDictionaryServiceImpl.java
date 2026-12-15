package com.ruoyi.app.service.dict.impl;

import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.dto.dict.ProfileCategoryVo;
import com.ruoyi.app.dto.dict.ProfileDictionaryOptionVo;
import com.ruoyi.app.dto.dict.ProfileTemplateVo;
import com.ruoyi.app.service.dict.IProfileDictionaryService;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.domain.TreeDictType;
import com.ruoyi.system.service.ITreeDictService;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.common.core.domain.entity.SysDictType;
import com.ruoyi.system.service.ISysDictTypeService;

/** Read profile dictionary groups from standard and tree dictionary types. */
@Service
public class ProfileDictionaryServiceImpl implements IProfileDictionaryService
{
    private static final String PREFIX = "tempo_profile_";
    private static final String CATEGORY_TYPE = PREFIX + "category";
    private static final String PLACE_TYPE = PREFIX + "place";
    private static final String TEMPLATE_TYPE = PREFIX + "template";
    private static final String TEMPLATE_FIELD_PREFIX = PREFIX + "attr_";

    @Autowired
    private ISysDictTypeService dictTypeService;

    @Autowired
    private ITreeDictService treeDictService;

    @Override
    public List<ProfileCategoryVo> getCategories()
    {
        TreeDictType query = new TreeDictType();
        query.setDictType(CATEGORY_TYPE);
        List<TreeDictType> types = treeDictService.selectTypes(query);
        TreeDictType type = types == null || types.isEmpty() ? null : types.get(0);
        if (type == null || !"0".equals(type.getStatus())) return new ArrayList<>();
        List<ProfileCategoryVo> result = new ArrayList<>();
        for (TreeDictData root : treeDictService.selectNodeTree(CATEGORY_TYPE))
        {
            if ("0".equals(root.getStatus())) result.add(category(root));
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

    private ProfileCategoryVo category(TreeDictData data)
    {
        ProfileCategoryVo result = new ProfileCategoryVo();
        result.setId(data.getTreeDictCode());
        result.setCode(data.getDictValue());
        result.setLabel(data.getDictLabel());
        result.setSort(data.getDictSort());
        result.setStatus(data.getStatus());
        result.setParentId(data.getParentId() == null || data.getParentId() == 0L ? null : data.getParentId());
        for (TreeDictData child : data.getChildren())
        {
            if ("0".equals(child.getStatus())) result.getChildren().add(category(child));
        }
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
