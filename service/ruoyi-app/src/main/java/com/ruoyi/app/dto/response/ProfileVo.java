package com.ruoyi.app.dto.response;

/**
 * 当前登录用户信息
 * 
 * @author tempo
 */
public class ProfileVo
{
    /** 用户ID */
    private Long id;

    /** 昵称 */
    private String nickname;

    /** 头像URL */
    private String avatar;

    public ProfileVo()
    {
    }

    public ProfileVo(Long id, String nickname, String avatar)
    {
        this.id = id;
        this.nickname = nickname;
        this.avatar = avatar;
    }

    public Long getId()
    {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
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
}
