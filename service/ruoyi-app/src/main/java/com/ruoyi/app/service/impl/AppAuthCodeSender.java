package com.ruoyi.app.service.impl;

public interface AppAuthCodeSender
{
    void send(String type, String target, String code);
}
