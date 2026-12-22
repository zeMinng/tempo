-- 事项与物件的业务表，一次建齐四张：事项主表/事项日志、物件主表/物件日志。
-- 主表只存规则与参数，倒计时、库存、进度等派生值由接口从日志实时计算，不落库。
-- 执行顺序：03_tempo_app.sql、05_tempo_tree_dict.sql 之后执行；种子数据见 09_tempo_seed.sql。

-- ── 事项：用户定义的一组规则，五类（cycle/frequency/total/remind/once） ──
CREATE TABLE IF NOT EXISTS tempo_task (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(80) NOT NULL,
  type VARCHAR(20) NOT NULL,
  category_code VARCHAR(100),
  category_label VARCHAR(200),
  rule_json JSON NOT NULL,
  fields_json JSON NOT NULL,
  note VARCHAR(1000),
  paused_at DATETIME,
  deleted TINYINT NOT NULL DEFAULT 0,
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_task_user (user_id, deleted)
);

-- ── 事项日志：一次完成或跳过一条，是倒计时与进度的唯一事实来源 ──
CREATE TABLE IF NOT EXISTS tempo_task_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  task_id BIGINT NOT NULL,
  kind VARCHAR(20) NOT NULL,
  happen_at DATETIME NOT NULL,
  local_date DATE NOT NULL,
  value_delta DECIMAL(18,4),
  fields_json JSON NOT NULL,
  snapshot_json JSON NOT NULL,
  request_id VARCHAR(80) NOT NULL,
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_task_log_request (user_id, request_id),
  KEY idx_task_log_date (user_id, local_date),
  KEY idx_task_log_item (user_id, task_id, happen_at)
);

-- ── 物件：更换型（replace）与消耗型（consume），更换型通过 task_id 关联一条周期事项 ──
CREATE TABLE IF NOT EXISTS tempo_supply (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  task_id BIGINT,
  title VARCHAR(80) NOT NULL,
  form VARCHAR(20) NOT NULL,
  category_code VARCHAR(100),
  category_label VARCHAR(200),
  place_code VARCHAR(100),
  place_label VARCHAR(100),
  config_json JSON NOT NULL,
  attrs_json JSON NOT NULL,
  note VARCHAR(1000),
  paused TINYINT NOT NULL DEFAULT 0,
  deleted TINYINT NOT NULL DEFAULT 0,
  create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_supply_user (user_id, deleted)
);

-- ── 物件日志：换新/购买/开封/用完/弃用各一条，库存与单件计时都从这里推 ──
CREATE TABLE IF NOT EXISTS tempo_supply_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  supply_id BIGINT NOT NULL,
  kind VARCHAR(20) NOT NULL,
  local_date DATE NOT NULL,
  happen_at DATETIME NOT NULL,
  qty INT NOT NULL DEFAULT 1,
  amount DECIMAL(18,4),
  channel VARCHAR(100),
  snapshot_json JSON NOT NULL,
  KEY idx_supply_log (user_id, supply_id, local_date),
  KEY idx_supply_log_date (user_id, local_date)
);
