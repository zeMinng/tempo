-- Tempo C 端（App）业务表
-- 执行顺序：在若依 01_ry_20261117.sql、02_quartz.sql 之后执行
-- 说明：C 端账号与运营后台(sys_user)完全隔离，独立建表

-- C 端用户主体
CREATE TABLE IF NOT EXISTS tempo_user (
  user_id     BIGINT       NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  nickname    VARCHAR(30)  NOT NULL DEFAULT '微信用户' COMMENT '昵称（登录兜底）',
  avatar      VARCHAR(255)          DEFAULT ''     COMMENT '头像URL',
  phone       VARCHAR(20)           DEFAULT NULL   COMMENT '手机号（首登补全卡）',
  email       VARCHAR(50)           DEFAULT NULL   COMMENT '邮箱（首登补全卡）',
  password_hash VARCHAR(100)        DEFAULT NULL   COMMENT 'C端账号密码BCrypt哈希',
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
CREATE TABLE IF NOT EXISTS tempo_user_wechat (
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

-- 邮箱/手机号登录身份；验证码验证通过后写入，与微信共享 tempo_user.user_id
CREATE TABLE IF NOT EXISTS tempo_user_identity (
  id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id     BIGINT       NOT NULL COMMENT 'Tempo C端用户ID',
  identity_type VARCHAR(16) NOT NULL COMMENT '身份类型（EMAIL/PHONE）',
  identifier  VARCHAR(254) NOT NULL COMMENT '规范化后的邮箱或手机号',
  create_time DATETIME              DEFAULT NULL COMMENT '绑定时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_identity (identity_type, identifier),
  UNIQUE KEY uk_user_type (user_id, identity_type),
  KEY idx_identity_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端登录身份绑定表';
