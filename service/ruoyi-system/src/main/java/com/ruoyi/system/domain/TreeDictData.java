package com.ruoyi.system.domain;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.List;
import com.ruoyi.common.core.domain.BaseEntity;

/** Node in a tree dictionary. */
public class TreeDictData extends BaseEntity
{
    private static final long serialVersionUID = 1L;
    private Long treeDictCode;
    private Long parentId;
    private Long dictSort;
    private String dictLabel;
    private String dictValue;
    private String dictType;
    private String status;
    private List<TreeDictData> children = new ArrayList<>();

    public Long getTreeDictCode() { return treeDictCode; }
    public void setTreeDictCode(Long treeDictCode) { this.treeDictCode = treeDictCode; }
    public Long getParentId() { return parentId; }
    public void setParentId(Long parentId) { this.parentId = parentId; }
    public Long getDictSort() { return dictSort; }
    public void setDictSort(Long dictSort) { this.dictSort = dictSort; }
    @NotBlank(message = "节点名称不能为空")
    @Size(max = 100, message = "节点名称不能超过100个字符")
    public String getDictLabel() { return dictLabel; }
    public void setDictLabel(String dictLabel) { this.dictLabel = dictLabel; }
    @NotBlank(message = "节点编码不能为空")
    @Size(max = 100, message = "节点编码不能超过100个字符")
    public String getDictValue() { return dictValue; }
    public void setDictValue(String dictValue) { this.dictValue = dictValue; }
    @NotBlank(message = "字典类型不能为空")
    public String getDictType() { return dictType; }
    public void setDictType(String dictType) { this.dictType = dictType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<TreeDictData> getChildren() { return children; }
    public void setChildren(List<TreeDictData> children) { this.children = children; }
}
