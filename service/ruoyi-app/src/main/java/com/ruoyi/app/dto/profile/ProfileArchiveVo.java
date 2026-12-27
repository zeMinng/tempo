package com.ruoyi.app.dto.profile;

import java.util.Date;
import java.util.List;

/** 档案详情与列表响应。 */
public class ProfileArchiveVo
{
    private Long id;
    private String title;
    private String categoryCode;
    private String category;
    private String placeCode;
    private String place;
    private List<ProfileArchiveAttrVo> attrs;
    private String cover;
    private String note;
    private Date createTime;
    private Date updateTime;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategoryCode() { return categoryCode; }
    public void setCategoryCode(String categoryCode) { this.categoryCode = categoryCode; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getPlaceCode() { return placeCode; }
    public void setPlaceCode(String placeCode) { this.placeCode = placeCode; }
    public String getPlace() { return place; }
    public void setPlace(String place) { this.place = place; }
    public List<ProfileArchiveAttrVo> getAttrs() { return attrs; }
    public void setAttrs(List<ProfileArchiveAttrVo> attrs) { this.attrs = attrs; }
    public String getCover() { return cover; }
    public void setCover(String cover) { this.cover = cover; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getUpdateTime() { return updateTime; }
    public void setUpdateTime(Date updateTime) { this.updateTime = updateTime; }
}
