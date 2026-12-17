package com.ruoyi.app.dto.profile;

import java.math.BigDecimal;

/** 用户固定的八项身材数据。 */
public class ProfileMeasureVo
{
    private BigDecimal shoulder;
    private BigDecimal chest;
    private BigDecimal waist;
    private BigDecimal hip;
    private BigDecimal thigh;
    private BigDecimal foot;
    private BigDecimal height;
    private BigDecimal weight;

    public BigDecimal getShoulder() { return shoulder; }
    public void setShoulder(BigDecimal shoulder) { this.shoulder = shoulder; }
    public BigDecimal getChest() { return chest; }
    public void setChest(BigDecimal chest) { this.chest = chest; }
    public BigDecimal getWaist() { return waist; }
    public void setWaist(BigDecimal waist) { this.waist = waist; }
    public BigDecimal getHip() { return hip; }
    public void setHip(BigDecimal hip) { this.hip = hip; }
    public BigDecimal getThigh() { return thigh; }
    public void setThigh(BigDecimal thigh) { this.thigh = thigh; }
    public BigDecimal getFoot() { return foot; }
    public void setFoot(BigDecimal foot) { this.foot = foot; }
    public BigDecimal getHeight() { return height; }
    public void setHeight(BigDecimal height) { this.height = height; }
    public BigDecimal getWeight() { return weight; }
    public void setWeight(BigDecimal weight) { this.weight = weight; }
}
