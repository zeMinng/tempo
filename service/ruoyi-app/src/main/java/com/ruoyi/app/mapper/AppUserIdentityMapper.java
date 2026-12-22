package com.ruoyi.app.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;
import com.ruoyi.app.domain.entity.AppUserIdentity;

public interface AppUserIdentityMapper {
    AppUserIdentity selectByIdentity(@Param("type") String type, @Param("identifier") String identifier);

    AppUserIdentity selectWechat(@Param("appid") String appid, @Param("openid") String openid);

    AppUserIdentity selectWechatByUnionid(@Param("unionid") String unionid);

    List<AppUserIdentity> selectByUserId(Long userId);

    int insertIdentity(AppUserIdentity identity);

    int updateIdentity(AppUserIdentity identity);

    int deleteIdentity(@Param("userId") Long userId, @Param("identityType") String identityType);

    /**
     * 按用户ID删除身份绑定
     */
    int deleteByUserId(Long userId);
}
