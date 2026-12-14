package com.ruoyi.app.service.auth;

public interface IAppAuthCodeService
{
    String normalizeType(String type);

    String normalizeTarget(String type, String target);

    void send(String type, String target);

    void verify(String type, String target, String code);
}
