package com.ruoyi.app.service.auth.impl;

import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.ruoyi.app.client.authcode.AuthCodeSender;
import com.ruoyi.app.service.auth.IAppAuthCodeService;
import com.ruoyi.common.core.redis.RedisCache;
import com.ruoyi.common.exception.ServiceException;

@Service
public class AppAuthCodeServiceImpl implements IAppAuthCodeService
{
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE = Pattern.compile("^\\+?[0-9]{7,15}$");
    private static final SecureRandom RANDOM = new SecureRandom();

    @Autowired private RedisCache redisCache;
    @Autowired private AuthCodeSender sender;
    @Value("${tempo.auth.code.enabled:true}") private boolean enabled;

    @Override
    public String normalizeType(String type)
    {
        String normalized = type == null ? "" : type.trim().toUpperCase(Locale.ROOT);
        if (!"EMAIL".equals(normalized) && !"PHONE".equals(normalized))
            throw new ServiceException("登录方式无效");
        return normalized;
    }

    @Override
    public String normalizeTarget(String type, String target)
    {
        if (target == null) throw new ServiceException("请输入邮箱或手机号");
        String normalized = "EMAIL".equals(type) ? target.trim().toLowerCase(Locale.ROOT)
                : target.replaceAll("[\\s()-]", "");
        if (normalized.length() > 254 || ("EMAIL".equals(type) && !EMAIL.matcher(normalized).matches())
                || ("PHONE".equals(type) && !PHONE.matcher(normalized).matches()))
            throw new ServiceException("邮箱或手机号格式不正确");
        return normalized;
    }

    @Override
    public void send(String type, String target)
    {
        if (!enabled) throw new ServiceException("验证码功能暂未开放");
        String key = codeKey(type, target);
        String cooldownKey = key + ":cooldown";
        Boolean acquired = redisCache.redisTemplate.opsForValue().setIfAbsent(cooldownKey, "1", Duration.ofSeconds(60));
        if (!Boolean.TRUE.equals(acquired)) throw new ServiceException("验证码已发送，请稍后再试");
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        try
        {
            sender.send(type, target, code);
            redisCache.setCacheObject(key, code, 5, TimeUnit.MINUTES);
        }
        catch (RuntimeException e)
        {
            redisCache.deleteObject(cooldownKey);
            throw e;
        }
    }

    @Override
    public void verify(String type, String target, String code)
    {
        if (code == null || !code.matches("[0-9]{6}")) throw new ServiceException("验证码错误或已过期");
        String key = codeKey(type, target);
        String expected = redisCache.getCacheObject(key);
        if (expected == null) throw new ServiceException("验证码已过期，请重新获取");
        if (!expected.equals(code))
        {
            String attemptsKey = key + ":attempts";
            Number attempts = redisCache.getCacheObject(attemptsKey);
            int next = attempts == null ? 1 : attempts.intValue() + 1;
            redisCache.setCacheObject(attemptsKey, next, 5, TimeUnit.MINUTES);
            if (next >= 5)
            {
                redisCache.deleteObject(key);
                redisCache.deleteObject(attemptsKey);
            }
            throw new ServiceException(next >= 5 ? "验证码错误次数过多，请重新获取" : "验证码错误");
        }
        redisCache.deleteObject(key);
        redisCache.deleteObject(key + ":attempts");
    }

    private String codeKey(String type, String target)
    {
        try
        {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(target.getBytes(StandardCharsets.UTF_8));
            return "app_auth_code:" + type + ":" + HexFormat.of().formatHex(digest);
        }
        catch (NoSuchAlgorithmException e)
        {
            throw new IllegalStateException("SHA-256 is unavailable", e);
        }
    }
}
