package com.ruoyi.app.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.ruoyi.app.domain.entity.AppUserIdentity;

public interface AppUserIdentityMapper
{
    AppUserIdentity selectByIdentity(@Param("type") String type, @Param("identifier") String identifier);
    List<AppUserIdentity> selectByUserId(Long userId);
    int insertIdentity(AppUserIdentity identity);

    /**
     * 按用户ID删除身份绑定
     */
    int deleteByUserId(Long userId);
}
