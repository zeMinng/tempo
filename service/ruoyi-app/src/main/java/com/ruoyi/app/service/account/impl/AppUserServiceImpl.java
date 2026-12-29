package com.ruoyi.app.service.account.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.ruoyi.app.domain.entity.AppUser;
import com.ruoyi.app.mapper.AppUserIdentityMapper;
import com.ruoyi.app.mapper.AppUserMapper;
import com.ruoyi.app.service.account.IAppUserService;

/**
 * C端用户业务实现
 *
 * @author tempo
 */
@Service
public class AppUserServiceImpl implements IAppUserService {
    @Autowired
    private AppUserMapper appUserMapper;

    @Autowired
    private AppUserIdentityMapper identityMapper;

    @Override
    public AppUser selectUserById(Long userId) {
        return appUserMapper.selectUserById(userId);
    }

    @Override
    public java.util.List<AppUser> selectUserList(AppUser query) {
        return appUserMapper.selectUserList(query);
    }

    @Override
    public int insertUser(AppUser user) {
        return appUserMapper.insertUser(user);
    }

    @Override
    public int updateUser(AppUser user) {
        return appUserMapper.updateUser(user);
    }

    @Override
    public int updateLastLoginTime(Long userId) {
        return appUserMapper.updateLastLoginTime(userId);
    }

    @Override
    public int updateLastActiveTime(Long userId) {
        return appUserMapper.updateLastActiveTime(userId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteUserById(Long userId) {
        identityMapper.deleteByUserId(userId);
        return appUserMapper.deleteUserById(userId);
    }
}
