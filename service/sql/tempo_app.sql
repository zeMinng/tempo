-- Tempo C 端（App）业务表
-- 执行顺序：在若依 ry_20261117.sql、quartz.sql 之后执行
-- 说明：C 端账号与运营后台(sys_user)完全隔离，独立建表

-- C 端用户主体
CREATE TABLE tempo_user (
  user_id     BIGINT       NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  nickname    VARCHAR(30)  NOT NULL DEFAULT '微信用户' COMMENT '昵称（登录兜底）',
  avatar      VARCHAR(255)          DEFAULT ''     COMMENT '头像URL',
  phone       VARCHAR(20)           DEFAULT NULL   COMMENT '手机号（首登补全卡）',
  email       VARCHAR(50)           DEFAULT NULL   COMMENT '邮箱（首登补全卡）',
  status      CHAR(1)      NOT NULL DEFAULT '0'    COMMENT '状态（0正常 1停用）',
  create_time DATETIME              DEFAULT NULL   COMMENT '创建时间',
  update_time DATETIME              DEFAULT NULL   COMMENT '更新时间',
  remark      VARCHAR(500)          DEFAULT NULL   COMMENT '备注',
  PRIMARY KEY (user_id),
  KEY idx_status (status),
  KEY idx_phone (phone),
  KEY idx_email (email)
) ENGINE=InnoDB AUTO_INCREMENT=10000 DEFAULT CHARSET=utf8mb4 COMMENT='C端用户表';

-- 微信身份绑定（一个 user_id 可绑多身份）
CREATE TABLE tempo_user_wechat (
  id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id     BIGINT       NOT NULL COMMENT '用户ID',
  appid       VARCHAR(64)  NOT NULL COMMENT '小程序appid',
  openid      VARCHAR(64)  NOT NULL COMMENT '微信openid',
  unionid     VARCHAR(64)           DEFAULT NULL   COMMENT '微信unionid',
  session_key VARCHAR(255)          DEFAULT NULL   COMMENT '会话密钥（仅服务端保存）',
  create_time DATETIME              DEFAULT NULL   COMMENT '创建时间',
  update_time DATETIME              DEFAULT NULL   COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_appid_openid (appid, openid),
  KEY idx_user_id (user_id),
  KEY idx_unionid (unionid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端微信身份绑定表';
