-- Tree dictionary tables and category tree for Tempo profile archives.
-- Execute after 01_ry_20261117.sql and before 06_tempo_profile.sql.

CREATE TABLE IF NOT EXISTS sys_tree_dict_type (
  tree_dict_id bigint(20) NOT NULL AUTO_INCREMENT COMMENT '树形字典类型主键',
  dict_name varchar(100) NOT NULL DEFAULT '' COMMENT '树形字典名称',
  dict_type varchar(100) NOT NULL DEFAULT '' COMMENT '树形字典类型',
  status char(1) NOT NULL DEFAULT '0' COMMENT '状态（0正常 1停用）',
  create_by varchar(64) DEFAULT '' COMMENT '创建者',
  create_time datetime DEFAULT NULL COMMENT '创建时间',
  update_by varchar(64) DEFAULT '' COMMENT '更新者',
  update_time datetime DEFAULT NULL COMMENT '更新时间',
  remark varchar(500) DEFAULT NULL COMMENT '备注',
  PRIMARY KEY (tree_dict_id),
  UNIQUE KEY uk_tree_dict_type (dict_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='树形字典类型表';

CREATE TABLE IF NOT EXISTS sys_tree_dict_data (
  tree_dict_code bigint(20) NOT NULL AUTO_INCREMENT COMMENT '树形字典节点主键',
  parent_id bigint(20) NOT NULL DEFAULT 0 COMMENT '父节点主键，0表示根节点',
  dict_sort int(4) NOT NULL DEFAULT 0 COMMENT '显示排序',
  dict_label varchar(100) NOT NULL DEFAULT '' COMMENT '节点名称',
  dict_value varchar(100) NOT NULL DEFAULT '' COMMENT '稳定编码',
  dict_type varchar(100) NOT NULL DEFAULT '' COMMENT '树形字典类型',
  status char(1) NOT NULL DEFAULT '0' COMMENT '状态（0正常 1停用）',
  create_by varchar(64) DEFAULT '' COMMENT '创建者',
  create_time datetime DEFAULT NULL COMMENT '创建时间',
  update_by varchar(64) DEFAULT '' COMMENT '更新者',
  update_time datetime DEFAULT NULL COMMENT '更新时间',
  remark varchar(500) DEFAULT NULL COMMENT '备注',
  PRIMARY KEY (tree_dict_code),
  UNIQUE KEY uk_tree_dict_value (dict_type, dict_value),
  KEY idx_tree_dict_parent (parent_id),
  KEY idx_tree_dict_type (dict_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='树形字典节点表';

INSERT IGNORE INTO sys_tree_dict_type (dict_name, dict_type, status, create_by, create_time, remark)
VALUES ('档案类别', 'tempo_profile_category', '0', 'admin', sysdate(), '个人档案类别树');

INSERT IGNORE INTO sys_tree_dict_data (parent_id, dict_sort, dict_label, dict_value, dict_type, status, create_by, create_time, remark) VALUES
  (0, 1, '生活', 'life', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 2, '健康', 'health', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 3, '交通', 'transport', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 4, '饮食', 'food', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 5, '植物', 'plants', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 6, '学习', 'learning', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 7, '证件', 'documents', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 8, '数码', 'digital', 'tempo_profile_category', '0', 'admin', sysdate(), ''),
  (0, 9, '衣物', 'clothing', 'tempo_profile_category', '0', 'admin', sysdate(), '');

INSERT IGNORE INTO sys_tree_dict_data (parent_id, dict_sort, dict_label, dict_value, dict_type, status, create_by, create_time, remark)
SELECT p.tree_dict_code, c.dict_sort, c.dict_label, c.dict_value, 'tempo_profile_category', '0', 'admin', sysdate(), ''
FROM (
  SELECT 'life' parent_value, 1 dict_sort, '家居' dict_label, 'home' dict_value UNION ALL
  SELECT 'life', 2, '洗护', 'washing' UNION ALL SELECT 'life', 3, '个护', 'personal_care' UNION ALL SELECT 'life', 4, '清洁', 'cleaning' UNION ALL SELECT 'life', 5, '缴费', 'bills' UNION ALL
  SELECT 'health', 1, '饮食', 'health_food' UNION ALL SELECT 'health', 2, '用药', 'medicine' UNION ALL SELECT 'health', 3, '运动', 'exercise' UNION ALL SELECT 'health', 4, '体检', 'checkup' UNION ALL
  SELECT 'transport', 1, '车辆', 'vehicles' UNION ALL SELECT 'transport', 2, '电动车', 'electric_bikes' UNION ALL
  SELECT 'food', 1, '咖啡', 'coffee' UNION ALL SELECT 'food', 2, '食材', 'ingredients' UNION ALL
  SELECT 'plants', 1, '阳台', 'plant_balcony' UNION ALL SELECT 'plants', 2, '室内', 'plant_indoor' UNION ALL
  SELECT 'learning', 1, '阅读', 'reading' UNION ALL SELECT 'learning', 2, '课程', 'courses' UNION ALL
  SELECT 'documents', 1, '驾照', 'driving_license' UNION ALL SELECT 'documents', 2, '证件', 'documents_other' UNION ALL SELECT 'documents', 3, '会员', 'membership' UNION ALL
  SELECT 'digital', 1, '设备', 'devices' UNION ALL SELECT 'digital', 2, '配件', 'accessories' UNION ALL
  SELECT 'clothing', 1, '上衣', 'tops' UNION ALL SELECT 'clothing', 2, '裤子', 'pants' UNION ALL SELECT 'clothing', 3, '鞋', 'shoes' UNION ALL SELECT 'clothing', 4, '外套', 'outerwear' UNION ALL SELECT 'clothing', 5, '配饰', 'clothing_accessories'
) c JOIN sys_tree_dict_data p ON p.dict_type='tempo_profile_category' AND p.dict_value=c.parent_value;

-- New tree dictionary entry under System Management. Existing roles can grant its button permissions.
INSERT IGNORE INTO sys_menu VALUES
  (6100, '树形字典', 1, 10, 'treeDict', 'system/treeDict/index', '', '', 1, 0, 'C', '0', '0', 'system:treeDict:list', 'tree', 'admin', sysdate(), '', NULL, '树形字典管理菜单'),
  (6101, '树形字典查询', 6100, 1, '#', '', '', '', 1, 0, 'F', '0', '0', 'system:treeDict:query', '#', 'admin', sysdate(), '', NULL, ''),
  (6102, '树形字典新增', 6100, 2, '#', '', '', '', 1, 0, 'F', '0', '0', 'system:treeDict:add', '#', 'admin', sysdate(), '', NULL, ''),
  (6103, '树形字典修改', 6100, 3, '#', '', '', '', 1, 0, 'F', '0', '0', 'system:treeDict:edit', '#', 'admin', sysdate(), '', NULL, ''),
  (6104, '树形字典删除', 6100, 4, '#', '', '', '', 1, 0, 'F', '0', '0', 'system:treeDict:remove', '#', 'admin', sysdate(), '', NULL, '');

INSERT IGNORE INTO sys_role_menu (role_id, menu_id) VALUES
  (1, 6100), (1, 6101), (1, 6102), (1, 6103), (1, 6104);
