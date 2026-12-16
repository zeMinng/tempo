package com.ruoyi.app.dto.profile;

import java.util.List;

/** Service 解析后的 SQL 过滤条件。 */
public class ProfileArchiveSearchFilter
{
    private String scope;
    private String keyword;
    private List<String> clothingCodes;
    private List<String> selectedCodes;
    private boolean uncategorizedOnly;
    private boolean matchesNothing;
    private int offset;
    private int pageSize;

    public String getScope() { return scope; }
    public void setScope(String scope) { this.scope = scope; }
    public String getKeyword() { return keyword; }
    public void setKeyword(String keyword) { this.keyword = keyword; }
    public List<String> getClothingCodes() { return clothingCodes; }
    public void setClothingCodes(List<String> clothingCodes) { this.clothingCodes = clothingCodes; }
    public List<String> getSelectedCodes() { return selectedCodes; }
    public void setSelectedCodes(List<String> selectedCodes) { this.selectedCodes = selectedCodes; }
    public boolean isUncategorizedOnly() { return uncategorizedOnly; }
    public void setUncategorizedOnly(boolean uncategorizedOnly) { this.uncategorizedOnly = uncategorizedOnly; }
    public boolean isMatchesNothing() { return matchesNothing; }
    public void setMatchesNothing(boolean matchesNothing) { this.matchesNothing = matchesNothing; }
    public int getOffset() { return offset; }
    public void setOffset(int offset) { this.offset = offset; }
    public int getPageSize() { return pageSize; }
    public void setPageSize(int pageSize) { this.pageSize = pageSize; }
}
