package com.ruoyi.app.domain;

/**
 * 微信登录请求体
 * 
 * @author tempo
 */
public class WechatLoginBody
{
    /** 小程序 uni.login 获取的 code */
    private String code;

    public String getCode()
    {
        return code;
    }

    public void setCode(String code)
    {
        this.code = code;
    }
}
