package com.ruoyi.app.dto.request;

/** Admin request for changing a C端 user's account status. */
public class AppUserStatusRequest
{
    private Long userId;
    private String status;

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
