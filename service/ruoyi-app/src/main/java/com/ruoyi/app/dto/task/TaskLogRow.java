package com.ruoyi.app.dto.task;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class TaskLogRow {
    public Long id;
    public Long userId;
    public Long taskId;
    public String kind;
    public LocalDateTime happenAt;
    public LocalDate localDate;
    public BigDecimal valueDelta;
    public String fieldsJson;
    public String snapshotJson;
    public String requestId;
}
