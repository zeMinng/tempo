package com.ruoyi.app.dto.task;

import java.time.LocalDateTime;

public class TaskRow {
    public Long id;
    public Long userId;
    public String title;
    public String type;
    public String categoryCode;
    public String categoryLabel;
    public String ruleJson;
    public String fieldsJson;
    public String note;
    public String cover;
    public LocalDateTime pausedAt;
    public LocalDateTime createTime;
}
