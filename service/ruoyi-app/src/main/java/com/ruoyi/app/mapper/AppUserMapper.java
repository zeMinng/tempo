package com.ruoyi.app.mapper;

import com.ruoyi.app.domain.entity.AppUser;

/**
 * C端用户数据层
 * 
 * @author tempo
 */
public interface AppUserMapper
{
    /**
     * 根据用户ID查询用户
     */
    AppUser selectUserById(Long userId);

    java.util.List<AppUser> selectUserList(AppUser query);

    /**
     * 新增用户（回填主键 userId）
     */
    int insertUser(AppUser user);

    /**
     * 更新用户
     */
    int updateUser(AppUser user);

    /**
     * 只刷新最后登录时间（不触碰 update_time）
     */
    int updateLastLoginTime(Long userId);

    /**
     * 刷新最近活跃时间（一分钟内不重复写，不触碰 update_time）
     */
    int updateLastActiveTime(Long userId);

    /**
     * 根据用户ID删除用户
     */
    int deleteUserById(Long userId);
}
