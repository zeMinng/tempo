package com.ruoyi.system.service.impl;

import java.util.List;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.utils.StringUtils;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.domain.TreeDictType;
import com.ruoyi.system.mapper.TreeDictMapper;
import com.ruoyi.system.service.ITreeDictService;

@Service
public class TreeDictServiceImpl implements ITreeDictService
{
    @Autowired
    private TreeDictMapper mapper;

    @Override public List<TreeDictType> selectTypes(TreeDictType query) { return mapper.selectTypes(query); }
    @Override public TreeDictType selectTypeById(Long id) { return mapper.selectTypeById(id); }

    @Override
    public int insertType(TreeDictType type)
    {
        validateStatus(type.getStatus());
        if (type.getDictType() == null || !type.getDictType().matches("^[a-z][a-z0-9_]{0,99}$"))
            throw new ServiceException("字典类型只能使用小写字母、数字和下划线，且以小写字母开头");
        if (mapper.selectTypeByCode(type.getDictType()) != null) throw new ServiceException("字典类型已存在");
        type.setStatus(StringUtils.isEmpty(type.getStatus()) ? "0" : type.getStatus());
        return mapper.insertType(type);
    }

    @Override
    public int updateType(TreeDictType type)
    {
        TreeDictType existing = mapper.selectTypeById(type.getTreeDictId());
        if (existing == null) throw new ServiceException("树形字典类型不存在");
        if (!existing.getDictType().equals(type.getDictType())) throw new ServiceException("字典类型编码创建后不能修改");
        validateStatus(type.getStatus());
        if (type.getStatus() == null) type.setStatus(existing.getStatus());
        return mapper.updateType(type);
    }

    @Override
    @Transactional
    public void deleteTypes(Long[] ids)
    {
        for (Long id : ids)
        {
            TreeDictType type = mapper.selectTypeById(id);
            if (type != null && mapper.countNodesByType(type.getDictType()) > 0) throw new ServiceException("请先删除该字典下的所有节点");
        }
        mapper.deleteTypes(ids);
    }

    @Override public List<TreeDictData> selectNodes(String dictType) { return mapper.selectNodes(dictType); }

    @Override
    public List<TreeDictData> selectNodeTree(String dictType)
    {
        List<TreeDictData> rows = mapper.selectNodes(dictType);
        Map<Long, TreeDictData> nodes = new HashMap<>();
        for (TreeDictData row : rows)
        {
            row.setChildren(new ArrayList<>());
            nodes.put(row.getTreeDictCode(), row);
        }
        List<TreeDictData> roots = new ArrayList<>();
        for (TreeDictData row : rows)
        {
            TreeDictData parent = row.getParentId() == null || row.getParentId() == 0L
                    ? null : nodes.get(row.getParentId());
            if (parent == null) roots.add(row);
            else parent.getChildren().add(row);
        }
        return roots;
    }

    @Override public TreeDictData selectNodeById(Long id) { return mapper.selectNodeById(id); }

    @Override
    public int insertNode(TreeDictData data)
    {
        validateStatus(data.getStatus());
        validateNode(data, null);
        data.setStatus(StringUtils.isEmpty(data.getStatus()) ? "0" : data.getStatus());
        data.setParentId(data.getParentId() == null ? 0L : data.getParentId());
        data.setDictSort(data.getDictSort() == null ? 0L : data.getDictSort());
        return mapper.insertNode(data);
    }

    @Override
    public int updateNode(TreeDictData data)
    {
        TreeDictData existing = mapper.selectNodeById(data.getTreeDictCode());
        if (existing == null) throw new ServiceException("树形字典节点不存在");
        if (!existing.getDictType().equals(data.getDictType())) throw new ServiceException("节点所属字典类型不能修改");
        if (!existing.getDictValue().equals(data.getDictValue())) throw new ServiceException("节点编码创建后不能修改");
        validateStatus(data.getStatus());
        if (data.getStatus() == null) data.setStatus(existing.getStatus());
        data.setParentId(data.getParentId() == null ? 0L : data.getParentId());
        data.setDictSort(data.getDictSort() == null ? 0L : data.getDictSort());
        validateNode(data, data.getTreeDictCode());
        return mapper.updateNode(data);
    }

    private void validateNode(TreeDictData data, Long id)
    {
        if (mapper.selectTypeByCode(data.getDictType()) == null) throw new ServiceException("树形字典类型不存在");
        TreeDictData sameValue = mapper.selectNodeByValue(data.getDictType(), data.getDictValue());
        if (sameValue != null && !sameValue.getTreeDictCode().equals(id))
            throw new ServiceException("该字典类型下节点编码已存在");
        if (data.getParentId() != null && data.getParentId() != 0L)
        {
            TreeDictData parent = mapper.selectNodeById(data.getParentId());
            if (parent == null || !parent.getDictType().equals(data.getDictType())) throw new ServiceException("父节点无效");
        }
        if (id != null)
        {
            Long ancestorId = data.getParentId();
            while (ancestorId != null && ancestorId != 0L)
            {
                if (ancestorId.equals(id)) throw new ServiceException("不能将节点移动到自身或其子节点下");
                TreeDictData ancestor = mapper.selectNodeById(ancestorId);
                if (ancestor == null) break;
                ancestorId = ancestor.getParentId();
            }
        }
    }

    private void validateStatus(String status)
    {
        if (status != null && !"0".equals(status) && !"1".equals(status)) throw new ServiceException("字典状态无效");
    }

    @Override
    @Transactional
    public void deleteNodes(Long[] ids)
    {
        for (Long id : ids)
        {
            if (mapper.countChildren(id) > 0) throw new ServiceException("请先删除该节点的子节点");
        }
        mapper.deleteNodes(ids);
    }
}
