package com.ruoyi.app.domain.entity;

import com.ruoyi.common.core.domain.BaseEntity;

/**
 * C端微信身份绑定实体（对应 tempo_user_wechat 表）
 * 
 * @author tempo
 */
public class AppUserWechat extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 主键 */
    private Long id;

    /** 用户ID */
    private Long userId;

    /** 小程序appid */
    private String appid;

    /** 微信openid */
    private String openid;

    /** 微信unionid */
    private String unionid;

    /** 会话密钥（仅服务端保存） */
    private String sessionKey;

    public Long getId()
    {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
    }

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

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
