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
     * 根据用户ID删除用户
     */
    int deleteUserById(Long userId);
}
