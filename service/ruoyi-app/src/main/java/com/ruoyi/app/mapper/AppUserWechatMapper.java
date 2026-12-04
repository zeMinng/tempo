package com.ruoyi.app.mapper;

import org.apache.ibatis.annotations.Param;
import com.ruoyi.app.domain.entity.AppUserWechat;

/**
 * C端微信身份绑定数据层
 * 
 * @author tempo
 */
public interface AppUserWechatMapper
{
    /**
     * 按 (appid, openid) 查询绑定关系
     */
    AppUserWechat selectByAppidAndOpenid(@Param("appid") String appid, @Param("openid") String openid);

    java.util.List<AppUserWechat> selectByUserId(Long userId);

    /**
     * 新增绑定关系（回填主键 id）
     */
    int insertWechat(AppUserWechat wechat);

    /**
     * 更新 session_key
     */
    int updateSessionKey(AppUserWechat wechat);

    /**
     * 按用户ID删除微信绑定
     */
    int deleteByUserId(Long userId);
}
