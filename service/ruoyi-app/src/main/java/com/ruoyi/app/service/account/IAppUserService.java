package com.ruoyi.app.service.account;

import com.ruoyi.app.domain.entity.AppUser;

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
     * 删除用户（级联清理身份与微信绑定）
     */
    int deleteUserById(Long userId);
}
