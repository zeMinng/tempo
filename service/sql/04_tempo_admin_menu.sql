-- Admin 菜单：C端用户管理。Super Admin 默认可见；其他角色可在「系统管理 → 角色管理」授权。
INSERT IGNORE INTO sys_menu VALUES
  (6000, 'App 管理', 0, 5, 'app', NULL, '', '', 1, 0, 'M', '0', '0', '', 'phone', 'admin', sysdate(), '', NULL, 'Tempo App 管理目录'),
  (6001, 'C端用户', 6000, 1, 'appUser', 'app/user/index', '', '', 1, 0, 'C', '0', '0', 'app:user:list', 'peoples', 'admin', sysdate(), '', NULL, 'C端用户管理');

INSERT IGNORE INTO sys_menu VALUES
  (6002, 'C端用户查询', 6001, 1, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:list', '#', 'admin', sysdate(), '', NULL, ''),
  (6003, 'C端用户状态修改', 6001, 2, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:edit', '#', 'admin', sysdate(), '', NULL, ''),
  (6004, 'C端用户删除', 6001, 3, '', '', '', '', 1, 0, 'F', '0', '0', 'app:user:remove', '#', 'admin', sysdate(), '', NULL, '');
