package com.ruoyi.app.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import com.ruoyi.common.exception.ServiceException;
import com.ruoyi.common.utils.StringUtils;
import com.ruoyi.common.utils.http.HttpUtils;

/**
 * 微信开放接口客户端（复用若依 HttpUtils）
 * 
 * @author tempo
 */
@Component
public class WechatApiClient
{
    private static final Logger log = LoggerFactory.getLogger(WechatApiClient.class);

    private static final String JSCODE2SESSION_URL = "https://api.weixin.qq.com/sns/jscode2session";

    @Value("${wechat.appid:}")
    private String appid;

    @Value("${wechat.secret:}")
    private String secret;

    /**
     * 用小程序登录凭证 code 换取 openid/unionid/session_key。
     */
    public WechatSession code2Session(String code)
    {
        if (StringUtils.isEmpty(appid) || StringUtils.isEmpty(secret))
        {
            throw new ServiceException("微信登录未配置 appid/secret，请在 application-local.yml 填写并以 druid,local profile 启动");
        }
        String param = "appid=" + appid + "&secret=" + secret + "&js_code=" + code + "&grant_type=authorization_code";
        String result = HttpUtils.sendGet(JSCODE2SESSION_URL, param);
        if (StringUtils.isEmpty(result))
        {
            throw new ServiceException("微信接口调用失败，请稍后重试");
        }
        JSONObject json = JSON.parseObject(result);
        Integer errcode = json.getInteger("errcode");
        if (errcode != null && errcode != 0)
        {
            throw new ServiceException(buildErrorMessage(errcode));
        }
        String openid = json.getString("openid");
        if (StringUtils.isEmpty(openid))
        {
            throw new ServiceException("微信登录失败：未获取到 openid");
        }
        WechatSession session = new WechatSession();
        session.setAppid(appid);
        session.setOpenid(openid);
        session.setUnionid(json.getString("unionid"));
        session.setSessionKey(json.getString("session_key"));
        return session;
    }

    private String buildErrorMessage(int errcode)
    {
        switch (errcode)
        {
            case 40029:
                return "微信登录凭证无效，请重新登录";
            case 40164:
                return "服务器出口 IP 不在微信白名单，请联系管理员配置";
            case 45011:
                return "微信登录请求过于频繁，请稍后重试";
            default:
                return "微信登录失败（错误码：" + errcode + "）";
        }
    }
}
