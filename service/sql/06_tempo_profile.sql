SET NAMES utf8mb4;
-- Tempo 档案字典种子数据（全新库基线，不含历史清理）
-- 档案位置、参数模板及模板字段继续使用若依通用字典。
-- 档案类别由 05_tempo_tree_dict.sql 提供树形字典。
-- 执行顺序：01_ry_20261117.sql、02_quartz.sql、03_tempo_app.sql、04_tempo_admin_menu.sql、05_tempo_tree_dict.sql 后执行。

-- 全新库基线：只插入，不做任何历史数据清理；重复执行靠唯一键幂等（sys_dict_type.dict_type、sys_dict_data.uk_dict_type_value）。

INSERT IGNORE INTO sys_dict_type (dict_name, dict_type, status, create_by, create_time, remark) VALUES
  ('档案位置', 'tempo_profile_place', '0', 'admin', sysdate(), 'C端个人档案可选位置'),
  ('档案参数模板', 'tempo_profile_template', '0', 'admin', sysdate(), 'C端个人档案参数模板选项'),
  ('参数字段 - 裤子', 'tempo_profile_attr_pants', '0', 'admin', sysdate(), '裤子模板字段'),
  ('参数字段 - 上衣', 'tempo_profile_attr_tops', '0', 'admin', sysdate(), '上衣模板字段'),
  ('参数字段 - 鞋', 'tempo_profile_attr_shoes', '0', 'admin', sysdate(), '鞋模板字段'),
  ('参数字段 - 配件', 'tempo_profile_attr_accessories', '0', 'admin', sysdate(), '配件模板字段'),
  ('参数字段 - 家电', 'tempo_profile_attr_home_appliance', '0', 'admin', sysdate(), '家电模板字段');

-- Places
INSERT IGNORE INTO sys_dict_data (dict_sort, dict_label, dict_value, dict_type, is_default, status, create_by, create_time, remark) VALUES
  (1, '主卧', 'main_bedroom', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (2, '次卧', 'second_bedroom', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (3, '主卫', 'main_bathroom', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (4, '次卫', 'second_bathroom', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (5, '浴室柜', 'bathroom_cabinet', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (6, '厨房', 'kitchen', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (7, '客厅', 'living_room', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (8, '阳台', 'balcony', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (9, '书桌', 'desk', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (10, '工位', 'workstation', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (11, '储物间', 'storage_room', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (12, '衣柜', 'wardrobe', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), ''),
  (13, '随身', 'on_person', 'tempo_profile_place', 'N', '0', 'admin', sysdate(), '');

-- Selectable attribute templates
INSERT IGNORE INTO sys_dict_data (dict_sort, dict_label, dict_value, dict_type, is_default, status, create_by, create_time, remark) VALUES
  (1, '裤子', 'pants', 'tempo_profile_template', 'N', '0', 'admin', sysdate(), ''),
  (2, '上衣', 'tops', 'tempo_profile_template', 'N', '0', 'admin', sysdate(), ''),
  (3, '鞋', 'shoes', 'tempo_profile_template', 'N', '0', 'admin', sysdate(), ''),
  (4, '配件', 'accessories', 'tempo_profile_template', 'N', '0', 'admin', sysdate(), ''),
  (5, '家电', 'home_appliance', 'tempo_profile_template', 'N', '0', 'admin', sysdate(), '');

-- Template fields; each template uses tempo_profile_attr_<template_code>.
INSERT IGNORE INTO sys_dict_data (dict_sort, dict_label, dict_value, dict_type, is_default, status, create_by, create_time, remark) VALUES
  (1, '裤长', 'inseam', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (2, '腰围', 'waist', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (3, '臀围', 'hip', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (4, '大腿围', 'thigh', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (5, '前裆', 'front_rise', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (6, '后裆', 'back_rise', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (7, '脚口', 'leg_opening', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (8, '材质', 'material', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (9, '版型', 'fit', 'tempo_profile_attr_pants', 'N', '0', 'admin', sysdate(), ''),
  (1, '肩宽', 'shoulder', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (2, '胸围', 'chest', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (3, '衣长', 'length', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (4, '袖长', 'sleeve', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (5, '领围', 'neck', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (6, '材质', 'material', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (7, '版型', 'fit', 'tempo_profile_attr_tops', 'N', '0', 'admin', sysdate(), ''),
  (1, '脚长', 'foot_length', 'tempo_profile_attr_shoes', 'N', '0', 'admin', sysdate(), ''),
  (2, '标准码', 'standard_size', 'tempo_profile_attr_shoes', 'N', '0', 'admin', sysdate(), ''),
  (3, '楦宽', 'last_width', 'tempo_profile_attr_shoes', 'N', '0', 'admin', sysdate(), ''),
  (4, '鞋型', 'shoe_type', 'tempo_profile_attr_shoes', 'N', '0', 'admin', sysdate(), ''),
  (1, '指围', 'finger_circumference', 'tempo_profile_attr_accessories', 'N', '0', 'admin', sysdate(), ''),
  (2, '腕围', 'wrist_circumference', 'tempo_profile_attr_accessories', 'N', '0', 'admin', sysdate(), ''),
  (3, '帽围', 'head_circumference', 'tempo_profile_attr_accessories', 'N', '0', 'admin', sysdate(), ''),
  (1, '品牌', 'brand', 'tempo_profile_attr_home_appliance', 'N', '0', 'admin', sysdate(), ''),
  (2, '型号', 'model', 'tempo_profile_attr_home_appliance', 'N', '0', 'admin', sysdate(), ''),
  (3, '功率', 'power', 'tempo_profile_attr_home_appliance', 'N', '0', 'admin', sysdate(), ''),
  (4, '购入日期', 'purchase_date', 'tempo_profile_attr_home_appliance', 'N', '0', 'admin', sysdate(), '');
