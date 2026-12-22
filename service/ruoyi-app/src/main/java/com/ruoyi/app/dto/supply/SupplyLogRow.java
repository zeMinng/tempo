package com.ruoyi.app.dto.supply;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class SupplyLogRow {
    public Long id, userId, supplyId;
    public String kind, channel, snapshotJson;
    public LocalDate localDate;
    public LocalDateTime happenAt;
    public int qty;
    public BigDecimal amount;
}
