SET NAMES utf8mb4;
-- 事项与物件的业务表，一次建齐四张：事项主表/事项日志、物件主表/物件日志。
-- 主表只存规则与参数，倒计时、库存、进度等派生值由接口从日志实时计算，不落库。
-- 执行顺序：03_tempo_app.sql、05_tempo_tree_dict.sql 之后执行；种子数据见 09_tempo_seed.sql。

-- ── 事项：用户定义的一组规则，五类（cycle/frequency/total/remind/once） ──
CREATE TABLE IF NOT EXISTS tempo_task (
  id             BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  user_id        BIGINT        NOT NULL COMMENT 'Tempo C端用户ID',
  title          VARCHAR(80)   NOT NULL COMMENT '事项名称',
  type           VARCHAR(20)   NOT NULL COMMENT '事项类型（cycle周期 frequency频次 total累计 remind提醒 once一次性）',
  category_code  VARCHAR(100)           DEFAULT NULL COMMENT '类别字典编码',
  category_label VARCHAR(200)           DEFAULT NULL COMMENT '类别展示路径，如「生活 › 家居」',
  rule_json      JSON          NOT NULL COMMENT '规则参数：cycle存cycleDays/firstDate；frequency存quotaPeriod/quotaTarget；total存totalTarget/totalUnit；once存deadline；remind存remindDate/remindTime',
  fields_json    JSON          NOT NULL COMMENT '定义级自定义字段定义（字段名、单位等）',
  note           VARCHAR(1000)          DEFAULT NULL COMMENT '备注',
  cover          VARCHAR(255)           DEFAULT NULL COMMENT '封面图地址，空表示没传',
  paused_at      DATETIME               DEFAULT NULL COMMENT '暂停时间，NULL表示进行中',
  deleted        TINYINT       NOT NULL DEFAULT 0 COMMENT '逻辑删除（0正常 1已删）',
  create_time    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  KEY idx_task_user (user_id, deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='事项主表：用户定义的规则与参数';

-- ── 事项日志：一次完成或跳过一条，是倒计时与进度的唯一事实来源 ──
CREATE TABLE IF NOT EXISTS tempo_task_log (
  id            BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  user_id       BIGINT        NOT NULL COMMENT 'Tempo C端用户ID',
  task_id       BIGINT        NOT NULL COMMENT '事项ID',
  kind          VARCHAR(20)   NOT NULL COMMENT '日志类型（done完成 skipped跳过）',
  happen_at     DATETIME      NOT NULL COMMENT '发生时间',
  local_date    DATE          NOT NULL COMMENT '发生自然日（按用户时区归日，倒计时与统计只认它）',
  value_delta   DECIMAL(18,4)          DEFAULT NULL COMMENT '本次增量，仅累计型完成时写入，其它类型为空',
  fields_json   JSON          NOT NULL COMMENT '本次执行填写的字段值，跳过时为空数组',
  snapshot_json JSON          NOT NULL COMMENT '写入时快照（标题、类型、类别、字段定义），主表改名改类别不影响历史',
  request_id    VARCHAR(80)   NOT NULL COMMENT '幂等请求号，防重复提交',
  create_time   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  UNIQUE KEY uk_task_log_request (user_id, request_id),
  KEY idx_task_log_date (user_id, local_date),
  KEY idx_task_log_item (user_id, task_id, happen_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='事项日志表：一次完成或跳过一条';

-- ── 物件：更换型（replace）与消耗型（consume），更换型通过 task_id 关联一条周期事项 ──
CREATE TABLE IF NOT EXISTS tempo_supply (
  id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  user_id        BIGINT       NOT NULL COMMENT 'Tempo C端用户ID',
  task_id        BIGINT                DEFAULT NULL COMMENT '关联的周期事项ID，更换型专用，用于复用倒计时',
  title          VARCHAR(80)  NOT NULL COMMENT '物件名称',
  form           VARCHAR(20)  NOT NULL COMMENT '物件形态（replace更换型 consume消耗型）',
  category_code  VARCHAR(100)          DEFAULT NULL COMMENT '类别字典编码',
  category_label VARCHAR(200)          DEFAULT NULL COMMENT '类别展示路径',
  place_code     VARCHAR(100)          DEFAULT NULL COMMENT '位置字典编码',
  place_label    VARCHAR(100)          DEFAULT NULL COMMENT '位置展示名，如「主卫」',
  config_json    JSON         NOT NULL COMMENT '形态配置：更换型存spanDays；消耗型存spanDays/initialStock/spec',
  attrs_json     JSON         NOT NULL COMMENT '档案型自定义参数（一屏列全，不做折叠）',
  note           VARCHAR(1000)         DEFAULT NULL COMMENT '备注，如收在哪、注意什么',
  cover          VARCHAR(255)          DEFAULT NULL COMMENT '封面图地址，空表示没传',
  paused         TINYINT      NOT NULL DEFAULT 0 COMMENT '是否暂停（0否 1是）',
  deleted        TINYINT      NOT NULL DEFAULT 0 COMMENT '逻辑删除（0正常 1已删）',
  create_time    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  KEY idx_supply_user (user_id, deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物件主表：更换型与消耗型的参数';

-- ── 物件日志：换新/购买/开封/用完/弃用各一条，库存与单件计时都从这里推 ──
CREATE TABLE IF NOT EXISTS tempo_supply_log (
  id            BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  user_id       BIGINT        NOT NULL COMMENT 'Tempo C端用户ID',
  supply_id     BIGINT        NOT NULL COMMENT '物件ID',
  kind          VARCHAR(20)   NOT NULL COMMENT '动作类型（replace换新 purchase购买 open开封 finish用完 discard弃用 note备注）',
  local_date    DATE          NOT NULL COMMENT '动作自然日，计时锚点',
  happen_at     DATETIME      NOT NULL COMMENT '动作时间',
  qty           INT           NOT NULL DEFAULT 1 COMMENT '数量，购买入库、开封出库按它增减库存',
  amount        DECIMAL(18,4)          DEFAULT NULL COMMENT '金额，购买/换新时记录，NULL表示未记',
  channel       VARCHAR(100)           DEFAULT NULL COMMENT '购买渠道，复购时对比',
  snapshot_json JSON          NOT NULL COMMENT '写入时快照（标题、类别、形态），主表改动不影响历史',
  KEY idx_supply_log (user_id, supply_id, local_date),
  KEY idx_supply_log_date (user_id, local_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物件日志表：换新/购买/开封/用完/弃用各一条';
