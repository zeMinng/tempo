package com.ruoyi.system.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.ruoyi.system.domain.TreeDictData;
import com.ruoyi.system.domain.TreeDictType;

public interface TreeDictMapper
{
    List<TreeDictType> selectTypes(TreeDictType query);
    TreeDictType selectTypeById(Long id);
    TreeDictType selectTypeByCode(String dictType);
    int insertType(TreeDictType type);
    int updateType(TreeDictType type);
    int deleteTypes(@Param("ids") Long[] ids);
    int countNodesByType(String dictType);
    List<TreeDictData> selectNodes(String dictType);
    TreeDictData selectNodeById(Long id);
    TreeDictData selectNodeByValue(@Param("dictType") String dictType, @Param("dictValue") String dictValue);
    int countChildren(Long id);
    int insertNode(TreeDictData data);
    int updateNode(TreeDictData data);
    int deleteNodes(@Param("ids") Long[] ids);
}
