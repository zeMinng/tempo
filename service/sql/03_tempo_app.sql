SET NAMES utf8mb4;
-- Tempo C 端（App）业务表
-- 执行顺序：在若依 01_ry_20261117.sql、02_quartz.sql 之后执行
-- 说明：C 端账号与运营后台(sys_user)完全隔离，独立建表

-- C 端用户主体；微信、手机号、邮箱均通过 user_id 关联身份绑定表。
CREATE TABLE IF NOT EXISTS tempo_user (
  user_id       BIGINT       NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  nickname      VARCHAR(30)  NOT NULL DEFAULT '微信用户' COMMENT '昵称（登录兜底）',
  avatar        VARCHAR(255)          DEFAULT ''     COMMENT '头像URL',
  password_hash VARCHAR(100)          DEFAULT NULL   COMMENT 'C端账号密码BCrypt哈希',
  status        CHAR(1)      NOT NULL DEFAULT '0'    COMMENT '状态（0正常 1停用）',
  create_time   DATETIME              DEFAULT NULL   COMMENT '创建时间',
  update_time   DATETIME              DEFAULT NULL   COMMENT '更新时间',
  last_login_time DATETIME            DEFAULT NULL   COMMENT '最后登录时间',
  last_active_time DATETIME           DEFAULT NULL   COMMENT '最近活跃时间',
  remark        VARCHAR(500)          DEFAULT NULL   COMMENT '备注',
  PRIMARY KEY (user_id),
  KEY idx_status (status)
) ENGINE=InnoDB AUTO_INCREMENT=10000 DEFAULT CHARSET=utf8mb4 COMMENT='C端用户表';

-- 统一身份绑定。每个账号最多一个微信、一个手机号、一个邮箱；身份值全局唯一。
-- 微信 identifier 使用 appid:openid；provider_unionid 为跨端关联预留。
-- session_key 为短期凭据，不在数据库长期保存。
CREATE TABLE IF NOT EXISTS tempo_user_identity (
  id                BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id           BIGINT       NOT NULL COMMENT 'Tempo C端用户ID',
  identity_type     VARCHAR(16)  NOT NULL COMMENT '身份类型（WECHAT/EMAIL/PHONE）',
  identifier        VARCHAR(254) NOT NULL COMMENT '规范化身份值；微信为 appid:openid',
  provider          VARCHAR(32)           DEFAULT NULL COMMENT '身份提供方（微信为 WECHAT）',
  provider_appid    VARCHAR(64)           DEFAULT NULL COMMENT '微信小程序appid',
  provider_subject  VARCHAR(128)          DEFAULT NULL COMMENT '提供方内主体（微信openid）',
  provider_unionid  VARCHAR(64)           DEFAULT NULL COMMENT '微信开放平台unionid（可空）',
  create_time       DATETIME              DEFAULT NULL COMMENT '绑定时间',
  update_time       DATETIME              DEFAULT NULL COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_identity (identity_type, identifier),
  UNIQUE KEY uk_user_type (user_id, identity_type),
  UNIQUE KEY uk_provider_subject (provider, provider_appid, provider_subject),
  UNIQUE KEY uk_provider_unionid (provider, provider_unionid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端统一身份绑定表';
