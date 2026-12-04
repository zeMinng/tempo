package com.ruoyi.app.dto.request;

/** Request data used by email and phone authentication endpoints. */
public class AppAuthRequest
{
    private String type;
    private String target;
    private String code;
    private String password;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getTarget() { return target; }
    public void setTarget(String target) { this.target = target; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
