-- C端密码字段与邮箱/手机号登录身份表；在已有数据库升级时执行一次。
-- 仅验证成功后写入，不自动把历史上未验证的 phone/email 认作登录身份。
ALTER TABLE tempo_user ADD COLUMN password_hash VARCHAR(100) DEFAULT NULL COMMENT 'C端账号密码BCrypt哈希';

CREATE TABLE IF NOT EXISTS tempo_user_identity (
  id            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  user_id       BIGINT       NOT NULL COMMENT 'Tempo C端用户ID',
  identity_type VARCHAR(16)  NOT NULL COMMENT '身份类型（EMAIL/PHONE）',
  identifier    VARCHAR(254) NOT NULL COMMENT '规范化后的邮箱或手机号',
  create_time   DATETIME              DEFAULT NULL COMMENT '绑定时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_identity (identity_type, identifier),
  UNIQUE KEY uk_user_type (user_id, identity_type),
  KEY idx_identity_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端登录身份绑定表';
