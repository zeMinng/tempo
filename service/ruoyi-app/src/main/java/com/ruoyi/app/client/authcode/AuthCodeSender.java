package com.ruoyi.app.client.authcode;

public interface AuthCodeSender
{
    void send(String type, String target, String code);
}
