package com.ruoyi.app.service.account;

import com.ruoyi.app.domain.entity.AppUser;

/**
 * C端用户业务层
 *
 * @author tempo
 */
public interface IAppUserService {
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
     * 刷新最后登录时间（登录成功后调用）
     */
    int updateLastLoginTime(Long userId);

    /**
     * 刷新最近活跃时间（打开小程序恢复登录态时调用）
     */
    int updateLastActiveTime(Long userId);

    /**
     * 删除用户（级联清理统一身份绑定）
     */
    int deleteUserById(Long userId);
}
