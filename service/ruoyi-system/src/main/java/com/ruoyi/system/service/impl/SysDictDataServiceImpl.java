package com.ruoyi.system.service.impl;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.common.constant.UserConstants;
import com.ruoyi.common.core.domain.entity.SysDictData;
import com.ruoyi.common.utils.DictUtils;
import com.ruoyi.common.utils.StringUtils;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.system.mapper.SysDictDataMapper;
import com.ruoyi.system.service.ISysDictDataService;

/**
 * 字典 业务层处理
 * 
 * @author ruoyi
 */
@Service
public class SysDictDataServiceImpl implements ISysDictDataService
{
    @Autowired
    private SysDictDataMapper dictDataMapper;

    /**
     * 根据条件分页查询字典数据
     * 
     * @param dictData 字典数据信息
     * @return 字典数据集合信息
     */
    @Override
    public List<SysDictData> selectDictDataList(SysDictData dictData)
    {
        return dictDataMapper.selectDictDataList(dictData);
    }

    /**
     * 根据字典类型和字典键值查询字典数据信息
     * 
     * @param dictType 字典类型
     * @param dictValue 字典键值
     * @return 字典标签
     */
    @Override
    public String selectDictLabel(String dictType, String dictValue)
    {
        return dictDataMapper.selectDictLabel(dictType, dictValue);
    }

    /**
     * 根据字典数据ID查询信息
     * 
     * @param dictCode 字典数据ID
     * @return 字典数据
     */
    @Override
    public SysDictData selectDictDataById(Long dictCode)
    {
        return dictDataMapper.selectDictDataById(dictCode);
    }

    /**
     * 校验字典数据在同类型内是否唯一（字典值类型内唯一）
     * 
     * @param dictData 字典数据信息
     * @return 结果
     */
    @Override
    public boolean checkDictDataUnique(SysDictData dictData)
    {
        Long dictCode = StringUtils.isNull(dictData.getDictCode()) ? -1L : dictData.getDictCode();
        SysDictData data = dictDataMapper.checkDictDataUnique(dictData);
        if (StringUtils.isNotNull(data) && data.getDictCode().longValue() != dictCode.longValue())
        {
            return UserConstants.NOT_UNIQUE;
        }
        return UserConstants.UNIQUE;
    }

    /**
     * 批量删除字典数据信息
     * 
     * @param dictCodes 需要删除的字典数据ID
     */
    @Override
    public void deleteDictDataByIds(Long[] dictCodes)
    {
        for (Long dictCode : dictCodes)
        {
            SysDictData data = selectDictDataById(dictCode);
            if (data != null && data.getDictType().startsWith("tempo_profile_"))
            {
                throw new ServiceException("档案字典项需要保持稳定，请停用该字典项而不要删除");
            }
        }
        for (Long dictCode : dictCodes)
        {
            SysDictData data = selectDictDataById(dictCode);
            if (data == null) continue;
            dictDataMapper.deleteDictDataById(dictCode);
            List<SysDictData> dictDatas = dictDataMapper.selectDictDataByType(data.getDictType());
            DictUtils.setDictCache(data.getDictType(), dictDatas);
        }
    }

    /**
     * 新增保存字典数据信息
     * 
     * @param data 字典数据信息
     * @return 结果
     */
    @Override
    public int insertDictData(SysDictData data)
    {
        validateProfileDictValue(data);
        int row = dictDataMapper.insertDictData(data);
        if (row > 0)
        {
            List<SysDictData> dictDatas = dictDataMapper.selectDictDataByType(data.getDictType());
            DictUtils.setDictCache(data.getDictType(), dictDatas);
        }
        return row;
    }

    /**
     * 修改保存字典数据信息
     * 
     * @param data 字典数据信息
     * @return 结果
     */
    @Override
    public int updateDictData(SysDictData data)
    {
        validateProfileDictValue(data);
        SysDictData existing = selectDictDataById(data.getDictCode());
        if (existing != null && existing.getDictType().startsWith("tempo_profile_")
                && (!existing.getDictValue().equals(data.getDictValue())
                    || !existing.getDictType().equals(data.getDictType())))
        {
            throw new ServiceException("档案字典项编码及所属字典类型创建后不能修改");
        }
        int row = dictDataMapper.updateDictData(data);
        if (row > 0)
        {
            List<SysDictData> dictDatas = dictDataMapper.selectDictDataByType(data.getDictType());
            DictUtils.setDictCache(data.getDictType(), dictDatas);
        }
        return row;
    }

    private void validateProfileDictValue(SysDictData data)
    {
        if (data.getDictType() != null && data.getDictType().startsWith("tempo_profile_")
                && (data.getDictValue() == null || !data.getDictValue().matches("^[a-z][a-z0-9_]{0,63}$")))
        {
            throw new ServiceException("档案字典编码只能使用小写字母、数字和下划线，且以小写字母开头");
        }
    }
}
