package com.ruoyi.app.dto.auth;

/**
 * 微信登录返回结果
 * 
 * @author tempo
 */
public class LoginResultVo
{
    /** 用户ID */
    private Long userId;

    /** JWT 令牌 */
    private String accessToken;

    /** 过期时间（yyyy-MM-dd HH:mm:ss） */
    private String expiresTime;

    /** 昵称 */
    private String nickname;

    /** 头像URL */
    private String avatar;

    /** 是否还需要补资料：昵称还是空或占位值时为 true，由前端决定要不要弹引导 */
    private Boolean needProfile;

    public Long getUserId()
    {
        return userId;
    }

    public void setUserId(Long userId)
    {
        this.userId = userId;
    }

    public String getAccessToken()
    {
        return accessToken;
    }

    public void setAccessToken(String accessToken)
    {
        this.accessToken = accessToken;
    }

    public String getExpiresTime()
    {
        return expiresTime;
    }

    public void setExpiresTime(String expiresTime)
    {
        this.expiresTime = expiresTime;
    }

    public String getNickname()
    {
        return nickname;
    }

    public void setNickname(String nickname)
    {
        this.nickname = nickname;
    }

    public String getAvatar()
    {
        return avatar;
    }

    public void setAvatar(String avatar)
    {
        this.avatar = avatar;
    }

    public Boolean getNeedProfile()
    {
        return needProfile;
    }

    public void setNeedProfile(Boolean needProfile)
    {
        this.needProfile = needProfile;
    }
}
