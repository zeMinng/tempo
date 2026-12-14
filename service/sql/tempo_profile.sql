-- Tempo 档案字典种子数据
-- 档案所有字典均由若依 sys_dict_type / sys_dict_data 管理，不创建档案专用字典表或菜单。
-- 执行顺序：ry_20261117.sql、quartz.sql 后执行；已安装旧版档案字典的库可重复执行以补入本版类型与数据。

-- 清除旧版自建「App 管理 → 档案字典」菜单；分类和模板现由系统字典管理。
DELETE FROM sys_menu WHERE menu_id BETWEEN 6005 AND 6010;

INSERT IGNORE INTO sys_dict_type (dict_name, dict_type, status, create_by, create_time, remark) VALUES
  ('档案类别（一级）', 'tempo_profile_category_root', '0', 'admin', sysdate(), '一级类别；编码决定对应的二级字典类型'),
  ('档案类别 - 生活', 'tempo_profile_category_life', '0', 'admin', sysdate(), '生活类别的二级项'),
  ('档案类别 - 健康', 'tempo_profile_category_health', '0', 'admin', sysdate(), '健康类别的二级项'),
  ('档案类别 - 交通', 'tempo_profile_category_transport', '0', 'admin', sysdate(), '交通类别的二级项'),
  ('档案类别 - 饮食', 'tempo_profile_category_food', '0', 'admin', sysdate(), '饮食类别的二级项'),
  ('档案类别 - 植物', 'tempo_profile_category_plants', '0', 'admin', sysdate(), '植物类别的二级项'),
  ('档案类别 - 学习', 'tempo_profile_category_learning', '0', 'admin', sysdate(), '学习类别的二级项'),
  ('档案类别 - 证件', 'tempo_profile_category_documents', '0', 'admin', sysdate(), '证件类别的二级项'),
  ('档案类别 - 数码', 'tempo_profile_category_digital', '0', 'admin', sysdate(), '数码类别的二级项'),
  ('档案类别 - 衣物', 'tempo_profile_category_clothing', '0', 'admin', sysdate(), '衣物类别的二级项'),
  ('档案位置', 'tempo_profile_place', '0', 'admin', sysdate(), 'C端个人档案可选位置'),
  ('档案参数模板', 'tempo_profile_template', '0', 'admin', sysdate(), 'C端个人档案参数模板选项'),
  ('参数字段 - 裤子', 'tempo_profile_attr_pants', '0', 'admin', sysdate(), '裤子模板字段'),
  ('参数字段 - 上衣', 'tempo_profile_attr_tops', '0', 'admin', sysdate(), '上衣模板字段'),
  ('参数字段 - 鞋', 'tempo_profile_attr_shoes', '0', 'admin', sysdate(), '鞋模板字段'),
  ('参数字段 - 配件', 'tempo_profile_attr_accessories', '0', 'admin', sysdate(), '配件模板字段'),
  ('参数字段 - 家电', 'tempo_profile_attr_home_appliance', '0', 'admin', sysdate(), '家电模板字段');

-- Root categories
INSERT IGNORE INTO sys_dict_data (dict_sort, dict_label, dict_value, dict_type, is_default, status, create_by, create_time, remark) VALUES
  (1, '生活', 'life', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (2, '健康', 'health', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (3, '交通', 'transport', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (4, '饮食', 'food', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (5, '植物', 'plants', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (6, '学习', 'learning', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (7, '证件', 'documents', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (8, '数码', 'digital', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), ''),
  (9, '衣物', 'clothing', 'tempo_profile_category_root', 'N', '0', 'admin', sysdate(), '');

-- Child categories are stored in a dictionary type named by their root code.
INSERT IGNORE INTO sys_dict_data (dict_sort, dict_label, dict_value, dict_type, is_default, status, create_by, create_time, remark) VALUES
  (1, '家居', 'home', 'tempo_profile_category_life', 'N', '0', 'admin', sysdate(), ''),
  (2, '洗护', 'washing', 'tempo_profile_category_life', 'N', '0', 'admin', sysdate(), ''),
  (3, '个护', 'personal_care', 'tempo_profile_category_life', 'N', '0', 'admin', sysdate(), ''),
  (4, '清洁', 'cleaning', 'tempo_profile_category_life', 'N', '0', 'admin', sysdate(), ''),
  (5, '缴费', 'bills', 'tempo_profile_category_life', 'N', '0', 'admin', sysdate(), ''),
  (1, '饮食', 'health_food', 'tempo_profile_category_health', 'N', '0', 'admin', sysdate(), ''),
  (2, '用药', 'medicine', 'tempo_profile_category_health', 'N', '0', 'admin', sysdate(), ''),
  (3, '运动', 'exercise', 'tempo_profile_category_health', 'N', '0', 'admin', sysdate(), ''),
  (4, '体检', 'checkup', 'tempo_profile_category_health', 'N', '0', 'admin', sysdate(), ''),
  (1, '车辆', 'vehicles', 'tempo_profile_category_transport', 'N', '0', 'admin', sysdate(), ''),
  (2, '电动车', 'electric_bikes', 'tempo_profile_category_transport', 'N', '0', 'admin', sysdate(), ''),
  (1, '咖啡', 'coffee', 'tempo_profile_category_food', 'N', '0', 'admin', sysdate(), ''),
  (2, '食材', 'ingredients', 'tempo_profile_category_food', 'N', '0', 'admin', sysdate(), ''),
  (1, '阳台', 'plant_balcony', 'tempo_profile_category_plants', 'N', '0', 'admin', sysdate(), ''),
  (2, '室内', 'plant_indoor', 'tempo_profile_category_plants', 'N', '0', 'admin', sysdate(), ''),
  (1, '阅读', 'reading', 'tempo_profile_category_learning', 'N', '0', 'admin', sysdate(), ''),
  (2, '课程', 'courses', 'tempo_profile_category_learning', 'N', '0', 'admin', sysdate(), ''),
  (1, '驾照', 'driving_license', 'tempo_profile_category_documents', 'N', '0', 'admin', sysdate(), ''),
  (2, '证件', 'documents_other', 'tempo_profile_category_documents', 'N', '0', 'admin', sysdate(), ''),
  (3, '会员', 'membership', 'tempo_profile_category_documents', 'N', '0', 'admin', sysdate(), ''),
  (1, '设备', 'devices', 'tempo_profile_category_digital', 'N', '0', 'admin', sysdate(), ''),
  (2, '配件', 'accessories', 'tempo_profile_category_digital', 'N', '0', 'admin', sysdate(), ''),
  (1, '上衣', 'tops', 'tempo_profile_category_clothing', 'N', '0', 'admin', sysdate(), ''),
  (2, '裤子', 'pants', 'tempo_profile_category_clothing', 'N', '0', 'admin', sysdate(), ''),
  (3, '鞋', 'shoes', 'tempo_profile_category_clothing', 'N', '0', 'admin', sysdate(), ''),
  (4, '外套', 'outerwear', 'tempo_profile_category_clothing', 'N', '0', 'admin', sysdate(), ''),
  (5, '配饰', 'clothing_accessories', 'tempo_profile_category_clothing', 'N', '0', 'admin', sysdate(), '');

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
