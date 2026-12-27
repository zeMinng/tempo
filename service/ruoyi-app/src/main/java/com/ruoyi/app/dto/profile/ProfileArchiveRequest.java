package com.ruoyi.app.dto.profile;

import java.util.List;

/** 新增或更新档案的请求体；用户归属只能从登录态取得。 */
public class ProfileArchiveRequest
{
    private String title;
    private String categoryCode;
    private String placeCode;
    private String note;
    private String cover;
    private List<ProfileArchiveAttrVo> attrs;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategoryCode() { return categoryCode; }
    public void setCategoryCode(String categoryCode) { this.categoryCode = categoryCode; }
    public String getPlaceCode() { return placeCode; }
    public void setPlaceCode(String placeCode) { this.placeCode = placeCode; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getCover() { return cover; }
    public void setCover(String cover) { this.cover = cover; }
    public List<ProfileArchiveAttrVo> getAttrs() { return attrs; }
    public void setAttrs(List<ProfileArchiveAttrVo> attrs) { this.attrs = attrs; }
}
