package com.ruoyi.app.dto.response;

import java.util.ArrayList;
import java.util.List;

public class ProfileCategoryVo
{
    private Long id;
    private String code;
    private String label;
    private Long sort;
    private String status;
    private Long parentId;
    private List<ProfileCategoryVo> children = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public Long getSort() { return sort; }
    public void setSort(Long sort) { this.sort = sort; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Long getParentId() { return parentId; }
    public void setParentId(Long parentId) { this.parentId = parentId; }
    public List<ProfileCategoryVo> getChildren() { return children; }
    public void setChildren(List<ProfileCategoryVo> children) { this.children = children; }
}
