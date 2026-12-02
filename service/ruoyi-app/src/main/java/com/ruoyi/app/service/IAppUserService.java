package com.ruoyi.app.service;

import com.ruoyi.app.domain.AppUser;

/**
 * C端用户业务层
 * 
 * @author tempo
 */
public interface IAppUserService
{
    /**
     * 根据用户ID查询用户
     */
    AppUser selectUserById(Long userId);

    /**
     * 新增用户（回填主键 userId）
     */
    int insertUser(AppUser user);

    /**
     * 更新用户
     */
    int updateUser(AppUser user);
}
