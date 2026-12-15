package com.ruoyi.system.domain;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import com.ruoyi.common.core.domain.BaseEntity;

/** Tree dictionary type. */
public class TreeDictType extends BaseEntity
{
    private static final long serialVersionUID = 1L;
    private Long treeDictId;
    private String dictName;
    private String dictType;
    private String status;

    public Long getTreeDictId() { return treeDictId; }
    public void setTreeDictId(Long treeDictId) { this.treeDictId = treeDictId; }
    @NotBlank(message = "字典名称不能为空")
    @Size(max = 100, message = "字典名称不能超过100个字符")
    public String getDictName() { return dictName; }
    public void setDictName(String dictName) { this.dictName = dictName; }
    @NotBlank(message = "字典类型不能为空")
    @Size(max = 100, message = "字典类型不能超过100个字符")
    public String getDictType() { return dictType; }
    public void setDictType(String dictType) { this.dictType = dictType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
