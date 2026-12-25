SET NAMES utf8mb4;
-- Admin 菜单：C端用户管理。Super Admin 默认可见；其他角色可在「系统管理 → 角色管理」授权。
INSERT IGNORE INTO sys_menu VALUES
  (6000, 'App 管理', 0, 5, 'app', NULL, '', '', 1, 0, 'M', '0', '0', '', 'phone', 'admin', sysdate(), '', NULL, 'Tempo App 管理目录'),
  (6001, 'C端用户', 6000, 1, 'appUser', 'app/user/index', '', '', 1, 0, 'C', '0', '0', 'app:user:list', 'peoples', 'admin', sysdate(), '', NULL, 'C端用户管理');

INSERT IGNORE INTO sys_menu VALUES
  (6002, 'C端用户查询', 6001, 1, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:list', '#', 'admin', sysdate(), '', NULL, ''),
  (6003, 'C端用户状态修改', 6001, 2, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:edit', '#', 'admin', sysdate(), '', NULL, ''),
  (6004, 'C端用户删除', 6001, 3, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:remove', '#', 'admin', sysdate(), '', NULL, '');

-- 字典管理目录：105「普通字典」（01 脚本定义）与 6100「树形字典」（05 脚本定义）的父级。
INSERT IGNORE INTO sys_menu VALUES
  (6105, '字典管理', 1, 6, 'dict-manage', '', '', '', 1, 0, 'M', '0', '0', '', 'dict', 'admin', sysdate(), '', NULL, '字典管理目录');

-- 普通角色（2）在 01 里已有普通字典权限，补上父目录，否则侧边栏渲染不出这层。
INSERT IGNORE INTO sys_role_menu (role_id, menu_id) VALUES (2, 6105);

-- C 端个人档案数据，只读查看。
INSERT IGNORE INTO sys_menu VALUES
  (6005, '档案数据', 6000, 2, 'appProfile', 'app/profile/index', '', '', 1, 0, 'C', '0', '0', 'app:profile:query', 'list', 'admin', sysdate(), '', NULL, 'C端个人档案数据'),
  (6006, '档案查询', 6005, 1, '', '', '', '', 1, 0, 'F', '0', '0', 'app:profile:query', '#', 'admin', sysdate(), '', NULL, '');

