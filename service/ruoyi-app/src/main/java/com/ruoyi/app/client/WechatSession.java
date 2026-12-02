package com.ruoyi.app.client;

/**
 * 微信 jscode2session 会话结果
 * 
 * @author tempo
 */
public class WechatSession
{
    /** 小程序appid */
    private String appid;

    /** 微信openid */
    private String openid;

    /** 微信unionid（可空） */
    private String unionid;

    /** 会话密钥（仅服务端保存） */
    private String sessionKey;

    public String getAppid()
    {
        return appid;
    }

    public void setAppid(String appid)
    {
        this.appid = appid;
    }

    public String getOpenid()
    {
        return openid;
    }

    public void setOpenid(String openid)
    {
        this.openid = openid;
    }

    public String getUnionid()
    {
        return unionid;
    }

    public void setUnionid(String unionid)
    {
        this.unionid = unionid;
    }

    public String getSessionKey()
    {
        return sessionKey;
    }

    public void setSessionKey(String sessionKey)
    {
        this.sessionKey = sessionKey;
    }
}
