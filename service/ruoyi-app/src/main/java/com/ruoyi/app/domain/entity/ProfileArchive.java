package com.ruoyi.app.domain.entity;

import java.util.Date;

/** C端个人档案记录。 */
public class ProfileArchive
{
    private Long archiveId;
    private Long userId;
    private String title;
    private String categoryCode;
    private String categoryLabel;
    private String placeCode;
    private String placeLabel;
    private String attrsJson;
    private String cover;
    private String note;
    private Date createTime;
    private Date updateTime;

    public Long getArchiveId() { return archiveId; }
    public void setArchiveId(Long archiveId) { this.archiveId = archiveId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategoryCode() { return categoryCode; }
    public void setCategoryCode(String categoryCode) { this.categoryCode = categoryCode; }
    public String getCategoryLabel() { return categoryLabel; }
    public void setCategoryLabel(String categoryLabel) { this.categoryLabel = categoryLabel; }
    public String getPlaceCode() { return placeCode; }
    public void setPlaceCode(String placeCode) { this.placeCode = placeCode; }
    public String getPlaceLabel() { return placeLabel; }
    public void setPlaceLabel(String placeLabel) { this.placeLabel = placeLabel; }
    public String getAttrsJson() { return attrsJson; }
    public void setAttrsJson(String attrsJson) { this.attrsJson = attrsJson; }
    public String getCover() { return cover; }
    public void setCover(String cover) { this.cover = cover; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Date getCreateTime() { return createTime; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getUpdateTime() { return updateTime; }
    public void setUpdateTime(Date updateTime) { this.updateTime = updateTime; }
}
