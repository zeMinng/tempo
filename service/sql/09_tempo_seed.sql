SET NAMES utf8mb4;
-- 事项与物件演示数据（C端用户 10000），覆盖五类事项与两类物件的全部状态。
-- 执行顺序：08_tempo_task_supply.sql（四张表：tempo_task / tempo_task_log / tempo_supply / tempo_supply_log）之后执行。
-- 日期全部按 CURDATE() 相对推算，任何一天导入都能得到“逾期 / 今天 / 未来”的对比状态。
-- 重复执行会先清掉本脚本占用的 id 区间（事项 1001-1100、物件 2001-2100）再重建。

SET @u := 10000;

DELETE FROM tempo_task_log  WHERE user_id=@u AND task_id  BETWEEN 1001 AND 1100;
DELETE FROM tempo_supply_log WHERE user_id=@u AND supply_id BETWEEN 2001 AND 2100;
DELETE FROM tempo_task  WHERE user_id=@u AND id BETWEEN 1001 AND 1100;
DELETE FROM tempo_supply WHERE user_id=@u AND id BETWEEN 2001 AND 2100;

-- ── 事项：五类各若干，另有暂停与已完成 ──────────────────────────
INSERT INTO tempo_task
  (id,user_id,title,type,category_code,category_label,rule_json,fields_json,note,paused_at,create_time) VALUES
-- 周期：还剩 5 天（即将到期）
(1001,@u,'换牙刷头','cycle','personal_care','生活 › 个护',
 JSON_OBJECT('cycleDays',90,'firstDate',DATE_FORMAT(CURDATE()-INTERVAL 175 DAY,'%Y-%m-%d')),
 JSON_ARRAY(JSON_OBJECT('label','更换原因')),
 '刷毛变形或满 90 天就换，抽屉第二格还剩两支',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 175 DAY,'09:12:00')),
-- 周期：逾期 7 天（要处理）
(1002,@u,'洗床单','cycle','cleaning','生活 › 清洁',
 JSON_OBJECT('cycleDays',14,'firstDate',DATE_FORMAT(CURDATE()-INTERVAL 120 DAY,'%Y-%m-%d')),
 JSON_ARRAY(),
 '和枕套一起洗，60 度水温',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 120 DAY,'20:05:00')),
-- 周期：今天到期（要处理），历史记录多条
(1003,@u,'浇绿萝','cycle','plant_indoor','植物 › 室内',
 JSON_OBJECT('cycleDays',5,'firstDate',DATE_FORMAT(CURDATE()-INTERVAL 30 DAY,'%Y-%m-%d')),
 JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml')),
 '阳台那盆见干再浇，室内这盆土略湿就少浇',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 30 DAY,'07:40:00')),
-- 频次：今天 2/3（要处理）
(1004,@u,'喝蛋白粉','frequency','health_food','健康 › 饮食',
 JSON_OBJECT('quotaPeriod','今天','quotaTarget',3),
 JSON_ARRAY(JSON_OBJECT('label','口味','unit','')),
 '训练日三次，温水冲，别用开水',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 60 DAY,'08:00:00')),
-- 频次：本周 2/4（进行中）
(1005,@u,'健身打卡','frequency','exercise','健康 › 运动',
 JSON_OBJECT('quotaPeriod','本周','quotaTarget',4),
 JSON_ARRAY(JSON_OBJECT('label','训练部位')),
 '周一推、周三拉、周五腿，周日补有氧',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 90 DAY,'18:30:00')),
-- 累计：224/400 页（进行中）
(1006,@u,'读完《长安的荔枝》','total','reading','学习 › 阅读',
 JSON_OBJECT('totalTarget',400,'totalUnit','页'),
 JSON_ARRAY(),
 'Kindle 上读，睡前半小时',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 18 DAY,'22:10:00')),
-- 单次：还剩 6 天（即将到期）
(1007,@u,'交物业费','once','bills','生活 › 缴费',
 JSON_OBJECT('deadline',DATE_FORMAT(CURDATE()+INTERVAL 6 DAY,'%Y-%m-%d')),
 JSON_ARRAY(JSON_OBJECT('label','应缴金额','unit','元')),
 '小程序缴费，发票存到家庭账本',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 9 DAY,'10:00:00')),
-- 提醒：今天 18:00（要处理）
(1008,@u,'取快递','remind','','',
 JSON_OBJECT('remindDate',DATE_FORMAT(CURDATE(),'%Y-%m-%d'),'remindTime','18:00:00'),
 JSON_ARRAY(),
 '丰巢 2 号柜，超时 0.5 元/天',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 2 DAY,'21:30:00')),
-- 提醒：5 天后（未到期，首页不出现，用于验证提醒过滤）
(1009,@u,'预约洗牙','remind','checkup','健康 › 体检',
 JSON_OBJECT('remindDate',DATE_FORMAT(CURDATE()+INTERVAL 5 DAY,'%Y-%m-%d'),'remindTime','10:30:00'),
 JSON_ARRAY(),
 '上次是半年前，直接打诊所前台电话',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 20 DAY,'11:00:00')),
-- 单次：已在前天完成（completed，应离开首页）
(1010,@u,'换驾照','once','driving_license','证件 › 驾照',
 JSON_OBJECT('deadline',DATE_FORMAT(CURDATE()-INTERVAL 10 DAY,'%Y-%m-%d')),
 JSON_ARRAY(),
 '已换好，新证有效期 10 年',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 45 DAY,'09:00:00')),
-- 周期：已暂停（应留在进行中）
(1011,@u,'洗车','cycle','vehicles','交通 › 车辆',
 JSON_OBJECT('cycleDays',30,'firstDate',DATE_FORMAT(CURDATE()-INTERVAL 25 DAY,'%Y-%m-%d')),
 JSON_ARRAY(),
 '冬天停在地库，可以拉长到 45 天',
 TIMESTAMP(CURDATE()-INTERVAL 3 DAY,'08:00:00'), TIMESTAMP(CURDATE()-INTERVAL 100 DAY,'16:20:00')),
-- 周期：与“净水器滤芯”物件一对一，由物件代表，首页不重复出现
(1012,@u,'净水器滤芯','cycle','home','生活 › 家居',
 JSON_OBJECT('cycleDays',90,'firstDate',DATE_FORMAT(CURDATE()-INTERVAL 80 DAY,'%Y-%m-%d')),
 JSON_ARRAY(),
 '厨下机，滤芯号对应物件档案',
 NULL, TIMESTAMP(CURDATE()-INTERVAL 80 DAY,'14:00:00'));

-- ── 事项日志：完成 / 跳过，决定倒计时与进度 ──────────────────────
INSERT INTO tempo_task_log
  (user_id,task_id,kind,happen_at,local_date,value_delta,fields_json,snapshot_json,request_id) VALUES
(@u,1001,'done',TIMESTAMP(CURDATE()-INTERVAL 85 DAY,'08:20:00'),CURDATE()-INTERVAL 85 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','更换原因','value','刷毛变形')),
 JSON_OBJECT('title','换牙刷头','type','cycle','category','生活 › 个护','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','更换原因'))),
 'seed-1001-01'),
(@u,1002,'done',TIMESTAMP(CURDATE()-INTERVAL 21 DAY,'20:40:00'),CURDATE()-INTERVAL 21 DAY,NULL,
 JSON_ARRAY(),
 JSON_OBJECT('title','洗床单','type','cycle','category','生活 › 清洁','fieldDefinitions',JSON_ARRAY()),
 'seed-1002-01'),
(@u,1002,'skipped',TIMESTAMP(CURDATE()-INTERVAL 7 DAY,'21:10:00'),CURDATE()-INTERVAL 7 DAY,NULL,
 JSON_ARRAY(),
 JSON_OBJECT('title','洗床单','type','cycle','category','生活 › 清洁','fieldDefinitions',JSON_ARRAY()),
 'seed-1002-02'),
(@u,1003,'done',TIMESTAMP(CURDATE()-INTERVAL 25 DAY,'07:50:00'),CURDATE()-INTERVAL 25 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','浇水量','value','300','unit','ml')),
 JSON_OBJECT('title','浇绿萝','type','cycle','category','植物 › 室内','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml'))),
 'seed-1003-01'),
(@u,1003,'done',TIMESTAMP(CURDATE()-INTERVAL 20 DAY,'08:05:00'),CURDATE()-INTERVAL 20 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','浇水量','value','250','unit','ml')),
 JSON_OBJECT('title','浇绿萝','type','cycle','category','植物 › 室内','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml'))),
 'seed-1003-02'),
(@u,1003,'done',TIMESTAMP(CURDATE()-INTERVAL 15 DAY,'07:45:00'),CURDATE()-INTERVAL 15 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','浇水量','value','280','unit','ml')),
 JSON_OBJECT('title','浇绿萝','type','cycle','category','植物 › 室内','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml'))),
 'seed-1003-03'),
(@u,1003,'done',TIMESTAMP(CURDATE()-INTERVAL 10 DAY,'08:15:00'),CURDATE()-INTERVAL 10 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','浇水量','value','220','unit','ml')),
 JSON_OBJECT('title','浇绿萝','type','cycle','category','植物 › 室内','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml'))),
 'seed-1003-04'),
(@u,1003,'done',TIMESTAMP(CURDATE()-INTERVAL 5 DAY,'07:55:00'),CURDATE()-INTERVAL 5 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','浇水量','value','260','unit','ml')),
 JSON_OBJECT('title','浇绿萝','type','cycle','category','植物 › 室内','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','浇水量','unit','ml'))),
 'seed-1003-05'),
(@u,1004,'done',TIMESTAMP(CURDATE(),'08:10:00'),CURDATE(),NULL,
 JSON_ARRAY(JSON_OBJECT('label','口味','value','巧克力')),
 JSON_OBJECT('title','喝蛋白粉','type','frequency','category','健康 › 饮食','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','口味','unit',''))),
 'seed-1004-01'),
(@u,1004,'done',TIMESTAMP(CURDATE(),'12:30:00'),CURDATE(),NULL,
 JSON_ARRAY(JSON_OBJECT('label','口味','value','香草')),
 JSON_OBJECT('title','喝蛋白粉','type','frequency','category','健康 › 饮食','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','口味','unit',''))),
 'seed-1004-02'),
(@u,1005,'done',TIMESTAMP(CURDATE()-INTERVAL 1 DAY,'19:30:00'),CURDATE()-INTERVAL 1 DAY,NULL,
 JSON_ARRAY(JSON_OBJECT('label','训练部位','value','背 + 二头')),
 JSON_OBJECT('title','健身打卡','type','frequency','category','健康 › 运动','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','训练部位'))),
 'seed-1005-01'),
(@u,1005,'done',TIMESTAMP(CURDATE(),'07:20:00'),CURDATE(),NULL,
 JSON_ARRAY(JSON_OBJECT('label','训练部位','value','胸 + 三头')),
 JSON_OBJECT('title','健身打卡','type','frequency','category','健康 › 运动','fieldDefinitions',JSON_ARRAY(JSON_OBJECT('label','训练部位'))),
 'seed-1005-02'),
(@u,1006,'done',TIMESTAMP(CURDATE()-INTERVAL 2 DAY,'22:40:00'),CURDATE()-INTERVAL 2 DAY,128.0000,
 JSON_ARRAY(),
 JSON_OBJECT('title','读完《长安的荔枝》','type','total','category','学习 › 阅读','fieldDefinitions',JSON_ARRAY()),
 'seed-1006-01'),
(@u,1006,'done',TIMESTAMP(CURDATE(),'22:15:00'),CURDATE(),96.0000,
 JSON_ARRAY(),
 JSON_OBJECT('title','读完《长安的荔枝》','type','total','category','学习 › 阅读','fieldDefinitions',JSON_ARRAY()),
 'seed-1006-02'),
(@u,1010,'done',TIMESTAMP(CURDATE()-INTERVAL 12 DAY,'10:30:00'),CURDATE()-INTERVAL 12 DAY,NULL,
 JSON_ARRAY(),
 JSON_OBJECT('title','换驾照','type','once','category','证件 › 驾照','fieldDefinitions',JSON_ARRAY()),
 'seed-1010-01'),
(@u,1011,'done',TIMESTAMP(CURDATE()-INTERVAL 25 DAY,'16:45:00'),CURDATE()-INTERVAL 25 DAY,NULL,
 JSON_ARRAY(),
 JSON_OBJECT('title','洗车','type','cycle','category','交通 › 车辆','fieldDefinitions',JSON_ARRAY()),
 'seed-1011-01');

-- ── 物件：更换型 1 件 + 消耗型 4 件，覆盖过期、有囤货、未开封、暂停 ──
INSERT INTO tempo_supply
  (id,user_id,task_id,title,form,category_code,category_label,place_code,place_label,config_json,attrs_json,note,paused,create_time) VALUES
(2001,@u,1012,'净水器滤芯','replace','home','生活 › 家居','kitchen','厨房',
 JSON_OBJECT('spanDays',90),
 JSON_ARRAY(JSON_OBJECT('label','滤芯型号','value','RO-400G'),JSON_OBJECT('label','购买渠道','value','官方旗舰店')),
 '换之前先关角阀，记得冲 10 分钟再用',
 0, TIMESTAMP(CURDATE()-INTERVAL 170 DAY,'15:00:00')),
(2002,@u,NULL,'牙膏','consume','personal_care','生活 › 个护','main_bathroom','主卫',
 JSON_OBJECT('spanDays',45,'initialStock',0,'spec','140g'),
 JSON_ARRAY(JSON_OBJECT('label','口味','value','薄荷')),
 '一支大概用一个半月',
 0, TIMESTAMP(CURDATE()-INTERVAL 60 DAY,'09:30:00')),
(2003,@u,NULL,'洗衣液','consume','washing','生活 › 洗护','storage_room','储物间',
 JSON_OBJECT('spanDays',60,'initialStock',0,'spec','3kg'),
 JSON_ARRAY(JSON_OBJECT('label','香味','value','薰衣草')),
 '两件装更划算，阳台柜里还有一瓶',
 0, TIMESTAMP(CURDATE()-INTERVAL 120 DAY,'19:00:00')),
(2004,@u,NULL,'洗发水','consume','personal_care','生活 › 个护','main_bathroom','主卫',
 JSON_OBJECT('spanDays',120,'initialStock',0,'spec','500ml'),
 JSON_ARRAY(JSON_OBJECT('label','类型','value','控油')),
 '囤货两瓶，用完再开新的',
 0, TIMESTAMP(CURDATE()-INTERVAL 15 DAY,'22:20:00')),
(2005,@u,NULL,'纸巾','consume','cleaning','生活 › 清洁','living_room','客厅',
 JSON_OBJECT('spanDays',30,'initialStock',0,'spec','3层100抽'),
 JSON_ARRAY(),
 '大促囤了一箱，暂停提醒三个月',
 1, TIMESTAMP(CURDATE()-INTERVAL 40 DAY,'13:00:00'));

-- ── 物件日志：更换一次、购买、开封，货源与金额接近真实 ──────────
INSERT INTO tempo_supply_log
  (user_id,supply_id,kind,local_date,happen_at,qty,amount,channel,snapshot_json) VALUES
(@u,2001,'replace',CURDATE()-INTERVAL 80 DAY,TIMESTAMP(CURDATE()-INTERVAL 80 DAY,'15:20:00'),1,NULL,'',
 JSON_OBJECT('title','净水器滤芯','category','生活 › 家居','form','replace')),
(@u,2002,'purchase',CURDATE()-INTERVAL 50 DAY,TIMESTAMP(CURDATE()-INTERVAL 50 DAY,'09:30:00'),1,24.9000,'永辉超市',
 JSON_OBJECT('title','牙膏','category','生活 › 个护','form','consume')),
(@u,2002,'open',CURDATE()-INTERVAL 50 DAY,TIMESTAMP(CURDATE()-INTERVAL 50 DAY,'09:35:00'),1,NULL,'',
 JSON_OBJECT('title','牙膏','category','生活 › 个护','form','consume')),
(@u,2003,'purchase',CURDATE()-INTERVAL 52 DAY,TIMESTAMP(CURDATE()-INTERVAL 52 DAY,'19:00:00'),2,139.8000,'京东',
 JSON_OBJECT('title','洗衣液','category','生活 › 洗护','form','consume')),
(@u,2003,'open',CURDATE()-INTERVAL 52 DAY,TIMESTAMP(CURDATE()-INTERVAL 52 DAY,'19:10:00'),1,NULL,'',
 JSON_OBJECT('title','洗衣液','category','生活 › 洗护','form','consume')),
(@u,2004,'purchase',CURDATE()-INTERVAL 15 DAY,TIMESTAMP(CURDATE()-INTERVAL 15 DAY,'22:20:00'),2,178.0000,'天猫',
 JSON_OBJECT('title','洗发水','category','生活 › 个护','form','consume')),
(@u,2005,'purchase',CURDATE()-INTERVAL 40 DAY,TIMESTAMP(CURDATE()-INTERVAL 40 DAY,'13:00:00'),3,59.7000,'拼多多',
 JSON_OBJECT('title','纸巾','category','生活 › 清洁','form','consume')),
(@u,2005,'open',CURDATE()-INTERVAL 10 DAY,TIMESTAMP(CURDATE()-INTERVAL 10 DAY,'13:05:00'),1,NULL,'',
 JSON_OBJECT('title','纸巾','category','生活 › 清洁','form','consume'));
