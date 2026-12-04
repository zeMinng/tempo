package com.ruoyi.app.dto.response;

public class AppIdentityVo
{
    private String type;
    private String maskedValue;
    private boolean bound;

    public AppIdentityVo(String type, String maskedValue, boolean bound)
    {
        this.type = type;
        this.maskedValue = maskedValue;
        this.bound = bound;
    }
    public String getType() { return type; }
    public String getMaskedValue() { return maskedValue; }
    public boolean isBound() { return bound; }
}
