@echo off
chcp 936 >nul
setlocal enableextensions

rem ============================================
rem  Tempo 打包脚本（Windows）
rem  双击：弹菜单选「全部 / 只后端 / 只前端」
rem  命令行：deploy\scripts\build.bat [all^|backend^|admin]
rem  前提：后端需要 Docker Desktop 已启动（Linux containers 模式）
rem ============================================

rem Docker Desktop 的 cli 不一定在 PATH 里，补一条
set "PATH=C:\Program Files\Docker\Docker\resources\bin;%PATH%"
cd /d "%~dp0..\.."

set "INTERACTIVE="
set "TARGET=%~1"
if not "%TARGET%"=="" goto dispatch
set "INTERACTIVE=1"

:menu
echo.
echo ========================================
echo   Tempo 打包
echo ========================================
echo    1  全部：后端镜像 + 前端产物
echo    2  只打包后端镜像
echo    3  只打包前端产物
echo    0  退出
echo.
set "PICK="
set /p "PICK=请输入序号后回车: "
if not defined PICK goto bye
if "%PICK%"=="1" goto pick_all
if "%PICK%"=="2" goto pick_backend
if "%PICK%"=="3" goto pick_admin
if "%PICK%"=="0" goto bye
echo   只能输 0 1 2 3
goto menu

:pick_all
set "TARGET=all"
goto dispatch

:pick_backend
set "TARGET=backend"
goto dispatch

:pick_admin
set "TARGET=admin"
goto dispatch

:dispatch
for /f "delims=" %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd"') do set "TAG=%%i"
if not defined TAG set "TAG=dev"
set "IMG=tempo-backend:%TAG%"
set "TAR=deploy\dist\tempo-backend-%TAG%.tar"

if /i "%TARGET%"=="all" goto run_all
if /i "%TARGET%"=="backend" goto run_backend
if /i "%TARGET%"=="admin" goto run_admin
echo 未知参数: %TARGET%
echo 用法: build.bat [all^|backend^|admin]
goto finish_fail

:run_all
call :do_backend
if errorlevel 1 goto finish_fail
call :do_admin
if errorlevel 1 goto finish_fail
goto finish_ok

:run_backend
call :do_backend
if errorlevel 1 goto finish_fail
goto finish_ok

:run_admin
call :do_admin
if errorlevel 1 goto finish_fail
goto finish_ok

rem ---------------- 子过程 ----------------

:do_backend
docker info >nul 2>nul
if errorlevel 1 (
  echo !! Docker 没跑起来，先启动 Docker Desktop 再重试
  exit /b 1
)

echo.
echo ==^> 构建 %IMG%
docker build --platform linux/amd64 -t %IMG% ./service
if errorlevel 1 exit /b 1

for /f "delims=" %%a in ('docker image inspect %IMG% --format "{{.Architecture}}/{{.Os}}"') do set "ARCH=%%a"
echo     架构: %ARCH%
if not "%ARCH%"=="amd64/linux" (
  echo !! 架构 %ARCH% 不对，传到服务器会 exec format error
  exit /b 1
)

if not exist deploy\dist mkdir deploy\dist
echo ==^> 导出 %TAR%
docker save -o %TAR% %IMG%
if errorlevel 1 exit /b 1
for %%f in ("%TAR%") do echo     已生成，%%~zf 字节
exit /b 0

:do_admin
where npm >nul 2>nul
if errorlevel 1 (
  echo !! 没找到 npm，本机没装 Node.js，前端打不了包
  exit /b 1
)

echo.
echo ==^> 构建前端产物
cd admin
if not exist node_modules call npm install
call npm run build:prod
if errorlevel 1 exit /b 1
cd ..
echo     产物在 admin\dist
exit /b 0

rem ---------------- 收尾 ----------------

:finish_ok
echo.
echo ----------------------------------------
echo 打包完成，上传清单（Termius 的 SFTP）:
if exist "%TAR%" echo    %TAR%  -^>  /opt/tempo/apps/backend/
if exist "admin\dist\index.html" echo    admin\dist 里的内容  -^>  /opt/tempo/apps/admin/
echo.
echo 传完在服务器上执行: bash /opt/tempo/up.sh
echo ----------------------------------------
set "RC=0"
goto finish

:finish_fail
echo.
echo 打包失败，按上面的报错处理后重跑
set "RC=1"

:finish
if defined INTERACTIVE pause
exit /b %RC%

:bye
exit /b 0
