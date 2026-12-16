package com.ruoyi.app.dto.profile;

import java.util.List;

/** C端档案分页结果。 */
public class ProfileArchivePageVo
{
    private List<ProfileArchiveVo> rows;
    private long total;
    private int pageNum;
    private int pageSize;
    private List<ProfileArchiveCategoryCountVo> categoryCounts;

    public ProfileArchivePageVo() { }

    public ProfileArchivePageVo(List<ProfileArchiveVo> rows, long total, int pageNum, int pageSize,
            List<ProfileArchiveCategoryCountVo> categoryCounts)
    {
        this.rows = rows;
        this.total = total;
        this.pageNum = pageNum;
        this.pageSize = pageSize;
        this.categoryCounts = categoryCounts;
    }

    public List<ProfileArchiveVo> getRows() { return rows; }
    public void setRows(List<ProfileArchiveVo> rows) { this.rows = rows; }
    public long getTotal() { return total; }
    public void setTotal(long total) { this.total = total; }
    public int getPageNum() { return pageNum; }
    public void setPageNum(int pageNum) { this.pageNum = pageNum; }
    public int getPageSize() { return pageSize; }
    public void setPageSize(int pageSize) { this.pageSize = pageSize; }
    public List<ProfileArchiveCategoryCountVo> getCategoryCounts() { return categoryCounts; }
    public void setCategoryCounts(List<ProfileArchiveCategoryCountVo> categoryCounts) { this.categoryCounts = categoryCounts; }
}
