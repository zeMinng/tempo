package com.ruoyi.system.service;

import java.util.List;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.domain.TreeDictType;

public interface ITreeDictService
{
    List<TreeDictType> selectTypes(TreeDictType query);
    TreeDictType selectTypeById(Long id);
    int insertType(TreeDictType type);
    int updateType(TreeDictType type);
    void deleteTypes(Long[] ids);
    List<TreeDictData> selectNodes(String dictType);
    List<TreeDictData> selectNodeTree(String dictType);
    TreeDictData selectNodeById(Long id);
    int insertNode(TreeDictData data);
    int updateNode(TreeDictData data);
    void deleteNodes(Long[] ids);
}
