package com.ruoyi.app.dto.response;

public class ProfileDictionaryOptionVo
{
    private String value;
    private String label;
    private Long sort;
    private String status;

    public ProfileDictionaryOptionVo() { }
    public ProfileDictionaryOptionVo(String value, String label, Long sort)
    {
        this.value = value;
        this.label = label;
        this.sort = sort;
    }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public Long getSort() { return sort; }
    public void setSort(Long sort) { this.sort = sort; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
