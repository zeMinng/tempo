SET NAMES utf8mb4;
-- C端个人档案数据，直接归属 tempo_user；不依赖空间。
-- 执行顺序：在 03_tempo_app.sql、05_tempo_tree_dict.sql 和 06_tempo_profile.sql 之后执行。

CREATE TABLE IF NOT EXISTS tempo_profile_measure (
  user_id BIGINT NOT NULL COMMENT 'C端用户ID',
  shoulder DECIMAL(6,1) DEFAULT NULL COMMENT '肩宽 cm',
  chest DECIMAL(6,1) DEFAULT NULL COMMENT '胸围 cm',
  waist DECIMAL(6,1) DEFAULT NULL COMMENT '腰围 cm',
  hip DECIMAL(6,1) DEFAULT NULL COMMENT '臀围 cm',
  thigh DECIMAL(6,1) DEFAULT NULL COMMENT '大腿围 cm',
  foot DECIMAL(6,1) DEFAULT NULL COMMENT '脚长 mm',
  height DECIMAL(6,1) DEFAULT NULL COMMENT '身高 cm',
  weight DECIMAL(6,1) DEFAULT NULL COMMENT '体重 kg',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (user_id),
  CONSTRAINT fk_tempo_profile_measure_user FOREIGN KEY (user_id) REFERENCES tempo_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端个人身材数据';

CREATE TABLE IF NOT EXISTS tempo_profile_archive (
  archive_id BIGINT NOT NULL AUTO_INCREMENT COMMENT '档案ID',
  user_id BIGINT NOT NULL COMMENT 'C端用户ID',
  title VARCHAR(80) NOT NULL COMMENT '档案名称',
  category_code VARCHAR(64) DEFAULT NULL COMMENT '类别稳定编码',
  category_label VARCHAR(120) DEFAULT NULL COMMENT '填写时类别路径快照',
  place_code VARCHAR(64) DEFAULT NULL COMMENT '位置稳定编码',
  place_label VARCHAR(120) DEFAULT NULL COMMENT '填写时位置名称快照',
  attrs JSON NOT NULL COMMENT '有序参数快照 [{label,value}]',
  cover VARCHAR(255) DEFAULT NULL COMMENT '封面图地址，空表示没传',
  note VARCHAR(1000) DEFAULT NULL COMMENT '备注',
  del_flag CHAR(1) NOT NULL DEFAULT '0' COMMENT '删除标记（0存在 2已删除）',
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (archive_id),
  KEY idx_user_category (user_id, category_code, del_flag),
  KEY idx_user_update (user_id, update_time),
  CONSTRAINT fk_tempo_profile_archive_user FOREIGN KEY (user_id) REFERENCES tempo_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='C端个人档案物件';
