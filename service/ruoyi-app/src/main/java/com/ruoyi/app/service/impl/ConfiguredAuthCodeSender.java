package com.ruoyi.app.service.impl;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;
import com.ruoyi.common.exception.ServiceException;

@Component
public class ConfiguredAuthCodeSender implements AppAuthCodeSender
{
    @Autowired(required = false) private JavaMailSender mailSender;
    @Autowired private ObjectMapper objectMapper;
    @Value("${spring.mail.username:}") private String mailFrom;
    @Value("${tempo.auth.sms.endpoint:}") private String smsEndpoint;
    @Value("${tempo.auth.sms.token:}") private String smsToken;
    @Value("${tempo.auth.sms.template:}") private String smsTemplate;

    @Override
    public void send(String type, String target, String code)
    {
        try
        {
            if ("EMAIL".equals(type)) sendEmail(target, code);
            else sendSms(target, code);
        }
        catch (ServiceException e) { throw e; }
        catch (Exception e) { throw new ServiceException("验证码发送失败，请稍后重试"); }
    }

    private void sendEmail(String target, String code)
    {
        if (mailSender == null || mailFrom.isBlank()) throw new ServiceException("邮箱服务尚未配置");
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(target);
        message.setSubject("Tempo 登录验证码");
        message.setText("你的 Tempo 验证码是 " + code + "，5 分钟内有效。请勿向他人提供。");
        mailSender.send(message);
    }

    private void sendSms(String target, String code) throws Exception
    {
        if (smsEndpoint.isBlank() || smsToken.isBlank() || smsTemplate.isBlank())
            throw new ServiceException("短信服务尚未配置");
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "phone", target, "code", code, "template", smsTemplate));
        HttpRequest request = HttpRequest.newBuilder(URI.create(smsEndpoint)).timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + smsToken)
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8)).build();
        HttpResponse<Void> response = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
                .send(request, HttpResponse.BodyHandlers.discarding());
        if (response.statusCode() < 200 || response.statusCode() >= 300)
            throw new ServiceException("短信发送失败，请稍后重试");
    }
}
