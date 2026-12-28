package com.ruoyi.app.dto.account;

/**
 * C端用户修改个人资料：只传哪项就改哪项，不传的不动。
 *
 * @author tempo
 */
public class AppProfileUpdateRequest {
    /**
     * 昵称，1–20 个字；不传或空串表示不改
     */
    private String nickname;

    /**
     * 头像地址，传空串表示清掉头像
     */
    private String avatar;

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }
}