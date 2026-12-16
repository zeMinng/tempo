package com.ruoyi.app.dto.profile;

/** C端档案列表查询参数：一个对象承载范围、搜索、分类与分页。 */
public class ProfileArchiveQuery
{
    private String scope;
    private String keyword;
    private String categoryCode;
    private Integer pageNum = 1;
    private Integer pageSize = 20;

    public String getScope() { return scope; }
    public void setScope(String scope) { this.scope = scope; }
    public String getKeyword() { return keyword; }
    public void setKeyword(String keyword) { this.keyword = keyword; }
    public String getCategoryCode() { return categoryCode; }
    public void setCategoryCode(String categoryCode) { this.categoryCode = categoryCode; }
    public Integer getPageNum() { return pageNum; }
    public void setPageNum(Integer pageNum) { this.pageNum = pageNum; }
    public Integer getPageSize() { return pageSize; }
    public void setPageSize(Integer pageSize) { this.pageSize = pageSize; }
}
