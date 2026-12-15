package com.ruoyi.app.dto.profile;

/** 档案参数快照。 */
public class ProfileArchiveAttrVo
{
    private String label;
    private String value;

    public ProfileArchiveAttrVo() { }
    public ProfileArchiveAttrVo(String label, String value) { this.label = label; this.value = value; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
}
