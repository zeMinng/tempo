package com.ruoyi.app.dto.profile;

/** 分类计数：用于渲染「只显示有数据的分类」tab。 */
public class ProfileArchiveCategoryCountVo
{
    private String categoryCode;
    private String label;
    private long count;

    public ProfileArchiveCategoryCountVo() { }

    public ProfileArchiveCategoryCountVo(String categoryCode, String label, long count)
    {
        this.categoryCode = categoryCode;
        this.label = label;
        this.count = count;
    }

    public String getCategoryCode() { return categoryCode; }
    public void setCategoryCode(String categoryCode) { this.categoryCode = categoryCode; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public long getCount() { return count; }
    public void setCount(long count) { this.count = count; }
}
