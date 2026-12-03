package com.ruoyi.app.service.impl;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.app.domain.AppUser;
import com.ruoyi.app.mapper.AppUserMapper;
import com.ruoyi.app.service.IAppUserService;

/**
 * C端用户业务实现
 * 
 * @author tempo
 */
@Service
public class AppUserServiceImpl implements IAppUserService
{
    @Autowired
    private AppUserMapper appUserMapper;

    @Override
    public AppUser selectUserById(Long userId)
    {
        return appUserMapper.selectUserById(userId);
    }

    @Override
    public java.util.List<AppUser> selectUserList(AppUser query)
    {
        return appUserMapper.selectUserList(query);
    }

    @Override
    public int insertUser(AppUser user)
    {
        return appUserMapper.insertUser(user);
    }

    @Override
    public int updateUser(AppUser user)
    {
        return appUserMapper.updateUser(user);
    }
}
