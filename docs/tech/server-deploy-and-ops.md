# 服务器部署与运维

## 概要

一台刚买回来、只有 root 密码的服务器，怎么一步步变成能跑 Tempo 的机器？从控制台选镜像，到浏览器打开首页，每步都是可直接复制粘贴的命令。

## 一、示例配置

本文所有命令都以这台机器为准（腾讯云，内地地域）：

| 项     | 配置             | 对部署的影响                                    |
| ------ | ---------------- | ----------------------------------------------- |
| CPU    | 2 核             | 构建在本地做，服务器只跑 Java 与 MySQL          |
| 内存   | 2GB              | 下限，必须配 2G swap，否则启动峰值被 OOM killed |
| 系统盘 | SSD 云硬盘 50GB  | 镜像 1.5G + 数据日志 3–5G，余量充足             |
| 带宽   | 4Mbps            | 200MB 镜像上传约 7 分钟，慢属正常               |
| 流量包 | 300GB/月         | 静态站 + 上传图片够用，超量按量计费             |
| 系统   | Debian 12 x86_64 | 与本地构建产物架构一致                          |
| 地域   | 内地（腾讯云）   | 域名指向必须 ICP 备案                           |

两条硬约束：**服务器保持 x86**，本地构建一律钉 `--platform linux/amd64`；**2GB 必须配 swap**（第二节）。容器日志在第三节锁死在 150MB，50GB 盘头一年用不完。

**端口**：安全组入站只开三条，其他一律不开。

| 端口 | 来源                        | 用途                |
| ---- | --------------------------- | ------------------- |
| 22   | 你的公网 IP（能固定就固定） | SSH                 |
| 80   | 0.0.0.0/0                   | HTTP，nginx         |
| 443  | 0.0.0.0/0                   | HTTPS，上证书后再加 |

backend 的 8080 在 compose 里已绑 `127.0.0.1`，不会经公网暴露；不要放行 8080、3306、6379。

::: warning ⚠️ 备案
内地服务器绑定域名必须先完成 ICP 备案，备案期间只能用 IP 访问。小程序正式发布要求 HTTPS + 已备案域名，这条绕不过去。
:::

## 二、服务器准备

用 [Termius](https://termius.com/) 连服务器，第一次只拿 root 密码进去：

1. **Hosts → New Host**，Address 填公网 IP，Port 填 `22`，Username 填 `root`
2. 认证选 Key（Keychain 里导入 `~/.ssh/id_ed25519`），或直接填 root 密码
3. 双击主机连上，指纹确认点 Continue

### 1. 建账号并禁用 root 登录

:::code-group
```bash [建deploy账户]
# 执行：root 只留作救援，日常全走 deploy
adduser deploy
usermod -aG sudo deploy # Debian 的 sudo 组

# Termius 新建 Host：切换到deploy测试连接
whoami
sudo whoami

su - deploy # 后续使用
```

```bash [系统更新和工具装齐]
# 更新系统
apt update && apt full-upgrade -y
# 安装基础工具
sudo apt install -y \
  curl \
  wget \
  git \
  vim \
  nano \
  unzip \
  zip \
  ca-certificates \
  gnupg \
  lsb-release \
  htop \
  tree \
  rsync
```

```bash [检查服务器信息-可省略]
# 这几条分别查看系统版本、内核、内存和磁盘空间
cat /etc/os-release
uname -a
free -h
df -h
```
:::

Termius 里再新建一台主机，Username 改 `deploy`、先用密码登录，把同一把公钥写进去：

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
echo 'ssh-ed25519 AAAA...你的公钥... tempo-deploy' >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

把 deploy 主机切到 Key 认证，能免密进、`sudo -v` 能提权，再关 root 密码登录（`sshd_config` 顶部已启用 `sshd_config.d`，规则单独成文件）：

```bash
sudo tee /etc/ssh/sshd_config.d/00-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
EOF

sudo sshd -t && sudo systemctl reload ssh
```

::: warning ⚠️ 别把自己锁在门外
reload 之后**先用 Termius 的 deploy 主机再连一次**，确认能进再关当前会话。改坏了用云控制台的 VNC 登录救。
:::

### 2. 时区与 swap

JWT 过期、定时任务、日志时间都依赖时区；2G 内存不配 swap，MySQL 初始化或导入镜像的峰值会被 OOM killer 直接杀掉。

:::code-group
```bash [设置时区和swap]
# 执行：设置时区
sudo timedatectl set-timezone Asia/Shanghai
timedatectl # 检查

# 执行：设置swap
sudo fallocate -l 2G /swapfile # 使用 deploy 账户执行
sudo chmod 600 /swapfile # 设置文件权限
sudo mkswap /swapfile # 格式化为 Swap
sudo swapon /swapfile # 启用 Swap
sudo sh -c "echo '/swapfile none swap sw 0 0' >> /etc/fstab" # 设置开机自动挂载
free -h # Swap 一行应为 2.0Gi
```

```bash [设置防火墙-可省略]
# 安全组是云平台侧，ufw 是机器侧，两层都只放 22/80/443：
# 可省略
sudo apt install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```
:::

::: warning ⚠️ Docker 绕过 ufw
容器发布端口时 Docker 直接改 iptables 的 `DOCKER` 链，**不经过 ufw 的 INPUT 规则**。所以「ufw 只开 80」不等于「容器只暴露 80」——只发布必要端口，backend 一律绑 `127.0.0.1`，其余靠安全组把关。
:::

## 三、装 Docker 与基础镜像

按腾讯云官方文档 [搭建 Docker](https://cloud.tencent.com/document/product/213/46000) 的 Debian 12 步骤，源指向腾讯云镜像：

:::code-group
```bash [1、添加 Docker 软件源]
sudo apt-get update
sudo apt-get install ca-certificates curl -y
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://mirrors.cloud.tencent.com/docker-ce/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo   "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://mirrors.cloud.tencent.com/docker-ce/linux/debian/ \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" |   sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
```

```bash [2、安装与运行 Docker]
# 执行以下命令，安装 Docker
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 执行以下命令，运行 Docker
sudo systemctl start docker
sudo docker info
```

```bash [3、设置镜像]
# 容器日志默认无限增长，2G 机器一周就能被塞满，必须先限流：
sudo mkdir -p /etc/docker # 可以不执行

sudo tee /etc/docker/daemon.json <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "50m", "max-file": "3" },
  "registry-mirrors": ["https://mirror.ccs.tencentyun.com"]
}
EOF

sudo systemctl daemon-reload # 重载配置
sudo systemctl enable --now docker # 开机自启
sudo systemctl restart docker # 重新启动

docker --version && docker compose version   # compose 要是 v2（有空格）
```
:::

装完让 `deploy` 免 sudo 用 docker，退出重登生效：

```bash
# 执行：设置 Docker 开机启动
sudo systemctl enable --now docker

# 执行：将 deploy 加入 Docker 用户组，该用户执行命令不用加 sudo
sudo usermod -aG docker deploy
```

三个基础镜像版本都写在 compose 里，`docker compose up` 时自动拉，不用提前 pull：

| 镜像              | 用途          | 为什么选它                                                 |
| ----------------- | ------------- | ---------------------------------------------------------- |
| mysql:8.0         | 业务库        | 8.0 是仍在维护的 LTS，跟项目用的驱动、语法都匹配，别追 8.4 |
| redis:7-alpine    | 缓存          | alpine 体积小，7.x 够用，2G 机器吃得住                     |
| nginx:1.28-alpine | 静态站 + 反代 | 官方 stable 分支，alpine 版几十 MB                         |

服务器直拉慢就先在本地拉好、导出、用 Termius 的 SFTP 传到 `/tmp/`，再在终端 load：

```bash
docker pull --platform linux/amd64 mysql:8.0 redis:7-alpine nginx:1.28-alpine
docker save mysql:8.0 redis:7-alpine nginx:1.28-alpine -o tempo-base.tar
# 传到 /tmp 后执行：docker load -i /tmp/tempo-base.tar
```

## 四、目录树与部署文件

### 1. 目录树

服务器上的 `/opt/tempo` 是目标态，compose 的挂载路径与它严格对应，少一层容器就起不来。树右侧只标两类来源：**传**是你要传上去的文件，**生成**是容器自己写的，不用管。标传的五个文件，下一节逐行列出。

```
/opt/tempo/
├── docker-compose.yml    ← 传    仓库 deploy/docker-compose.yml
├── .env                  ← 传    仓库 deploy/.env，权限 600
├── apps/
│   ├── admin/            ← 传    admin/dist 里的内容，第六节传
│   ├── backend/uploads/  ← 生成  容器写入的用户上传
│   └── sql/              ← 传    service/sql/*.sql，仅首次初始化读一次
├── nginx/
│   └── conf.d/tempo.conf ← 传    仓库 deploy/nginx/conf.d/tempo.conf
├── data/                 ← 生成  容器自己管，绝不手动改
│   ├── mysql/
│   └── redis/
└── logs/                 ← 生成  容器写日志
    ├── backend/
    └── nginx/
```

:::code-group
```bash [创建目录]
# 执行：创建目录
sudo mkdir -p /opt/tempo/{apps/admin,apps/backend/uploads,apps/sql,nginx/conf.d,data/mysql,data/redis,logs/backend,logs/nginx}
# 执行：让 deploy 用户有权限读写指定文件夹
sudo chown -R deploy:deploy /opt/tempo
```

```bash [修改权限-可省略]
# 根目录交给 deploy，才能在 /opt/tempo 下传 compose 和 .env；这里不能用 -R
sudo chown deploy:deploy /opt/tempo
sudo chown -R deploy:deploy /opt/tempo/apps /opt/tempo/nginx /opt/tempo/logs
# data/ 保持 root，属主由容器自己处理
```
:::

### 2. 上传部署文件

本节传前四个，最后一个（前端产物）第六节才传，表里一并列出便于对照。Termius 连上主机点 **SFTP**，左边选中本地文件，拖到右边对应的服务器路径：

| 从哪来（仓库 / 本地）          | 传到哪里（服务器）                 | 说明                       |
| ------------------------------ | ---------------------------------- | -------------------------- |
| deploy/docker-compose.yml      | /opt/tempo/docker-compose.yml      | 文件名不能改               |
| deploy/.env                    | /opt/tempo/.env                    | 须与 compose 同目录        |
| deploy/nginx/conf.d/tempo.conf | /opt/tempo/nginx/conf.d/tempo.conf | 站点配置                   |
| service/sql/*.sql              | /opt/tempo/apps/sql/               | 首次启动前必须到位         |
| admin/dist 里的内容            | /opt/tempo/apps/admin/             | 第六节才传，传内容不是目录 |

传完在终端核对，/opt/tempo 下应看到 compose 和 .env：

```bash
ls -l /opt/tempo/
```

`.env` 是明文密钥，传完在终端收紧权限：

```bash
chmod 600 /opt/tempo/.env
```

compose 里用 `${VAR:?}` 校验，缺任何一个必需键，`docker compose config` 直接报错，不会带半截配置启动。

| 键                                | 含义                | 说明                                |
| --------------------------------- | ------------------- | ----------------------------------- |
| `MYSQL_ROOT_PASSWORD`             | MySQL 超管密码      | 备份与排障用                        |
| `MYSQL_DATABASE`                  | 业务库名，当前 `ry` | 仅首次初始化生效                    |
| `MYSQL_USER` / `MYSQL_PASSWORD`   | 应用连接账号        | 仅首次初始化生效                    |
| `WECHAT_APPID` / `WECHAT_SECRET`  | 小程序凭据          | 映射到 `wechat.*`                   |
| `TOKEN_SECRET`                    | JWT 签名密钥        | 不填启动失败，别用 yml 里的弱默认值 |
| `MAIL_HOST` / `MAIL_PORT`         | SMTP 服务           | 默认 `smtp.qq.com:465`              |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | 发件账号 + 授权码   | 授权码不是登录密码                  |

`IMAGE_TAG=latest` 已无实际作用，保留无害。这份 `.env` 不进仓库（`.gitignore` 里忽略了 `/.env` 与 `/deploy/.env`）。

## 五、起数据层与初始化

业务镜像还没上传，先只起 mysql 和 redis。这一步把库、账号、表建好，问题早暴露，不用等整站起来再排查。

```bash
# 执行：检查 Compose 配置
cd /opt/tempo
docker compose config --quiet
docker compose config --services
# 查看 Nginx 配置
cat /opt/tempo/nginx/conf.d/tempo.conf
# 查看 Compose 配置
cat /opt/tempo/docker-compose.yml
# 校验 Docker Compose 配置（包括变量替换）是否有效
docker compose config > /dev/null && echo "变量校验通过"

# 执行：启动 MySQL 和 Redis
docker compose up -d mysql redis
# 执行：查看容器
docker compose ps

# 查看 MySQL 初始化日志
docker logs -f tempo-mysql
# 检查 Redis
docker exec tempo-redis redis-cli ping
```

两个容器都 `healthy` 后核对结果，命令接着在同一个终端执行，`$MYSQL_ROOT_PASSWORD`、`$MYSQL_PASSWORD` 才是有效值；换了新终端要先重跑一次 `set -a; . ./.env; set +a`。

| 检查     | 命令                                                                                      | 期望   |
| -------- | ----------------------------------------------------------------------------------------- | ------ |
| 建表成功 | `docker exec tempo-mysql mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e 'use ry; show tables;'` | 一堆表 |
| 应用账号 | `docker exec tempo-mysql mysql -utempo -p"$MYSQL_PASSWORD" -e 'select 1' ry`              | 返回 1 |

::: warning ⚠️ 建库只在第一次
`/opt/tempo/data/mysql` 为空时，mysql 容器首次启动才会按 `.env` 建库建账号，并按文件名字母序导入 `/opt/tempo/apps/sql/` 下的 `.sql`。**目录一旦初始化过，再补 SQL 也不会执行**，只能手动导入：

```bash
docker exec -i tempo-mysql mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ry < /opt/tempo/apps/sql/新文件.sql
```
:::

## 六、构建应用与启动

### 1. 本地构建

以 linux/amd64 平台为目标，用 `./service` 目录下的 Dockerfile 构建一个镜像，并把它命名为 `tempo-backend:latest`。

:::code-group
```bash [后端镜像]
cd <仓库根目录>

# 执行：构建后端镜像
docker build --platform linux/amd64 -t tempo-backend:latest ./service

# 执行：不压缩直接导出，约 190–200MB
docker save -o tempo-backend.tar tempo-backend:latest
```

```bash [前端产物]
cd <仓库根目录>/admin
npm install           # 已有 node_modules 可跳过
npm run build:prod    # 产物在 admin/dist
```
:::

首次构建后端要下 Maven 依赖，5–10 分钟正常。镜像里已装 `fontconfig + fonts-dejavu-core`，验证码（kaptcha）靠它渲染，**不要换成裸 `eclipse-temurin:17-jre` 跑 jar**，否则 `/captchaImage` 直接 500。

### 2. 上传产物

Termius 的 SFTP 面板：

| 本地              | 服务器                   | 注意                          |
| ----------------- | ------------------------ | ----------------------------- |
| tempo-backend.tar | `/tmp/apps/backend/`     | 约 190–200MB，上传约 6–7 分钟 |
| admin/dist        | `/opt/tempo/apps/admin/` | 传 `dist` 里的内容            |

```bash
# 执行：导入 Docker 镜像
cd /opt/tempo/apps/backend
docker load -i tempo-backend.tar
# 检查镜像
docker images | grep tempo-backend

# 执行：启动 Backend
docker compose up -d backend
docker compose ps
# 执行：启动 Nginx
docker compose up -d nginx
```

### 3. nginx 站点配置

nginx 跑在 `nginx:1.28-alpine` 容器里，宿主机不装 nginx，也没有 systemd 服务。容器读什么由挂载决定：

| 容器内路径              | 宿主机路径                | 内容            |
| ----------------------- | ------------------------- | --------------- |
| `/usr/share/nginx/html` | `/opt/tempo/apps/admin`   | admin/dist 产物 |
| `/etc/nginx/conf.d`     | `/opt/tempo/nginx/conf.d` | 站点配置        |
| `/var/log/nginx`        | `/opt/tempo/logs/nginx`   | 访问与错误日志  |

配置文件以仓库 `deploy/nginx/conf.d/tempo.conf` 为准。这一节把内容写好、用 SFTP 传到 `/opt/tempo/nginx/conf.d/`（落点见第四节上传表），容器启动时自动加载；以后改配置再覆盖同名文件，回终端校验并重载：

```bash
docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
```

首次只写 HTTP 这一份（文件名随意，容器内 `*.conf` 全部加载），HTTPS 等第八节证书就位后整份替换：

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;
    charset utf-8;
    gzip_static on;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /prod-api/ {
        proxy_pass http://backend:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

四处别改错：

| 位置                               | 要求                                                            |
| ---------------------------------- | --------------------------------------------------------------- |
| `root /usr/share/nginx/html`       | 容器内路径，对应宿主机 `apps/admin`，不要写成 `/opt/tempo/...`  |
| `charset utf-8;`                   | 删了中文乱码                                                    |
| `proxy_pass http://backend:8080/;` | 主机名用 compose 服务名 `backend`；末尾斜杠必须留，去掉全变 404 |
| `gzip_static on;`                  | 用 admin 构建出的 `.gz`，保留                                   |

`/prod-api/` 对应 `admin/.env.production` 的 `VITE_APP_BASE_API`。

### 4. 导入镜像并启动

```bash
docker load -i /tmp/tempo-backend.tar
docker images | grep tempo-backend        # 应为 tempo-backend:latest

cd /opt/tempo
docker compose up -d
docker compose ps
```

启动顺序由 `depends_on` 的 healthy 条件控制：mysql、redis 先健康 → backend → nginx。

### 5. 验收

| 检查项   | 命令                                                                              | 期望                                           |
| -------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| 四个容器 | `docker compose ps`                                                               | mysql/redis/backend 都是 `healthy`，nginx `Up` |
| 后端存活 | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/`                 | 2xx/3xx/4xx 任一                               |
| 首页     | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/`                      | 200，且不是 `Welcome to nginx`                 |
| 接口反代 | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/prod-api/captchaImage` | 200，且是真 PNG 不是 500                       |

浏览器打开 `http://<公网IP>/` 能看到登录页、验证码能显示，首次部署就算完成。**服务器内部 `curl` 自己的公网 IP 不通是正常的**（云上 NAT 回环限制），不能用它判断外网访问。

### 6. 收尾

```bash
# 删掉上传的镜像包，省 200MB
rm -f /tmp/tempo-backend.tar

# 立刻做一次基线备份
docker exec tempo-mysql mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --databases ry \
  --single-transaction --routines | gzip > ~/tempo-baseline-$(date +%F).sql.gz
```

之后每月看三样：控制台流量（300GB）、`docker system df`（镜像与卷）、`du -sh /opt/tempo/*`（数据增长）。机器信息（IP、域名、备案号、`.env` 位置、`deploy` 公钥指纹）记进自己的运维笔记，重装或换机全靠它。

## 七、日常发版

### 1. 确认线上版本

改完代码就发版是最容易踩的坑：镜像还是旧的，你却在代码里找 bug。发之前先比两个时间：

```bash
cd <仓库根目录>
git log -1 --format='%cd'
docker image inspect tempo-backend:latest --format '{{.Created}}'
```

镜像创建时间早于最后一次提交，就必须重新构建。或者直接查源码有没有比镜像新：

```bash
docker image inspect tempo-backend:latest --format '{{.Created}}'
find service -type f \( -name '*.java' -o -name '*.xml' -o -name '*.yml' \) \
  -newermt '<上面的时间>' ! -path '*/target/*'
```

有输出说明镜像落后，下面后端与前端两节必须重跑。

### 2. 后端发版

:::code-group
```bash [本地构建 + 导出]
cd <仓库根目录>
docker build --platform linux/amd64 -t tempo-backend:latest ./service

docker image inspect tempo-backend:latest --format '{{.Architecture}}/{{.Os}}'
# 必须输出 amd64/linux

docker save -o tempo-backend.tar tempo-backend:latest
```

```bash [上传 + 重启]
# Termius 的 SFTP 把 tempo-backend.tar 拖到服务器 /tmp/，再在终端执行：
docker load -i /tmp/tempo-backend.tar && cd /opt/tempo && docker compose up -d backend
```
:::

验收看三样，缺一样都不算发完：

```bash
docker ps --filter name=tempo-backend
docker inspect tempo-backend --format '{{.State.Health.Status}}'
docker logs --tail 50 tempo-backend
```

期望 `Up (healthy)`，日志看到 8080 起监听。`Restarting` 或 `unhealthy` 先看日志，不要继续发前端。

### 3. 前端发版

admin 是纯静态产物，不进镜像，直接替换 nginx 挂载目录里的文件。

本地先出包：

```bash
cd <仓库根目录>/admin
npm run build:prod        # 产物在 admin/dist
```

然后用 Termius 的 SFTP，把本地 `admin/dist` **里面的内容**拖到服务器 `/opt/tempo/apps/admin/` 覆盖，再回终端重载：

```bash
docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
```

三个硬约束：

- 拖的是 `dist` **里面的内容**，不是 `dist` 目录，否则首页变成 `/opt/tempo/apps/admin/dist/index.html`，访问 403。
- 覆盖前不用删旧文件，Vite 产物带 hash，旧文件留着不影响；想干净就先清空目录再拖。
- `docker exec tempo-nginx nginx -t` 必须先过再 reload，配置坏了直接 reload 会把线上站点打挂。

验收：

```bash
curl -s -o /dev/null -w 'root=%{http_code}\n' http://127.0.0.1/
curl -s -o /dev/null -w 'api=%{http_code}\n' http://127.0.0.1/prod-api/captchaImage
```

浏览器看页面记得硬刷新（Mac `Cmd+Shift+R`），`index.html` 有缓存。

### 4. 改站点配置

容器只是壳，改的是仓库 `deploy/nginx/conf.d/` 里的文件，Termius 的 SFTP 面板拖上去，再回终端重载，不用重建（挂载关系见第六节 nginx 站点配置）：

```bash
docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
curl -sI http://127.0.0.1/ | grep -i content-type   # 应为 text/html; charset=utf-8
```

**conf.d 为空是最隐蔽的故障**：nginx 能正常启动，日志里只有一行 `default.conf is not a file or does not exist`，但没有任何 `server` 块监听 80，所有请求直接 `Connection reset by peer`。看到这个现象先确认：

```bash
ls -l /opt/tempo/nginx/conf.d/
docker logs --tail 20 tempo-nginx
```

## 八、域名与 HTTPS

小程序正式发布要求 HTTPS + 已备案域名，H5 走 IP 可以先跳过。

```bash
# 1. DNS：加 A 记录 tempo.example.com → <公网IP>，安全组放行 443

# 2. 证书：certbot 装在宿主机（验证目录靠 webroot，不占用 80），
#    -w 填宿主机的站点根，容器通过挂载看到的是同一份文件
sudo apt install -y certbot
sudo certbot certonly --webroot -w /opt/tempo/apps/admin \
  -d tempo.example.com --email you@example.com --agree-tos -n
```

`certbot` 只装在宿主机，容器里不装；证书放入容器靠的是下面的目录挂载，不是把 certbot 搬进镜像。

证书落在 `/etc/letsencrypt/live/tempo.example.com/`，nginx 容器看不到宿主机的这个目录，必须在 `/opt/tempo/docker-compose.yml` 的 `nginx.volumes` 里加一行：

```yaml
- /etc/letsencrypt:/etc/letsencrypt:ro
```

::: tip 📌 改完记得同步回仓库
服务器上的 compose 是仓库文件的副本，下次 `scp` 会整个覆盖。这行挂载要同步加进仓库 `deploy/docker-compose.yml`，否则重传后 nginx 立刻起不来（`cannot load certificate`）。
:::

然后整份替换 `deploy/nginx/conf.d/tempo.conf`，80 只留跳转与续期验证，业务全走 443：

```nginx
server {
    listen 80;
    server_name tempo.example.com;

    location /.well-known/acme-challenge/ { root /usr/share/nginx/html; }
    location / { return 301 https://$host$request_uri; }
}

server {
    listen 443 ssl;
    http2 on;
    server_name tempo.example.com;

    ssl_certificate     /etc/letsencrypt/live/tempo.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tempo.example.com/privkey.pem;

    root /usr/share/nginx/html;
    index index.html;
    charset utf-8;
    gzip_static on;

    location / { try_files $uri $uri/ /index.html; }

    location /prod-api/ {
        proxy_pass http://backend:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

同步配置并重建容器（新增证书挂载必须重建，只 reload 不生效）。同样用 Termius：SFTP 面板把 `deploy/nginx/conf.d/tempo.conf` 拖到 `/opt/tempo/nginx/conf.d/` 覆盖，再在终端执行：

```bash
cd /opt/tempo && docker compose up -d nginx && docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
```

续期由 certbot 的 systemd timer 负责，续完通知 nginx 重载，两种写法任选：

:::code-group
```bash [sudoers]
echo 'deploy ALL=(ALL) NOPASSWD: /usr/bin/docker compose -f /opt/tempo/docker-compose.yml exec nginx nginx -s reload' \
  | sudo tee /etc/sudoers.d/certbot-nginx
```

```bash [renewal hook]
sudo tee /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh <<'EOF'
#!/bin/sh
cd /opt/tempo && docker compose exec nginx nginx -s reload
EOF
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
```
:::

`sudo certbot renew --dry-run` 验证一次。

切换阶段有四条别忘：

- 443 和它对应的安全组规则一起开
- 证书目录挂载必须同步进仓库 compose
- **切换后配置有两份，业务只改 443 那份**，80 只管 301 跳转
- 前端产物与后端镜像都不用动，`VITE_APP_BASE_API=/prod-api` 是相对路径，域名和协议换了照样走；只有小程序后台的服务器域名要换成新的 https://

推荐顺序：80 保持可用 → 备案与证书就位 → 加 443 与跳转 → 两条 `curl -I` 都通过 → 最后改小程序域名。中间任何一步失败都能退回 HTTP。

## 九、远程连数据库

MySQL 只监听 `tempo-network` 内网和服务器本机的回环地址，从公网连不上是设计如此。要用 Navicat 就连 SSH 隧道，别对公网放行 3306。

### 1. 服务器侧准备

compose 的 `mysql` 服务里把 3306 绑到本机回环，公网仍然进不来：

```yaml
ports:
  - "127.0.0.1:3306:3306"
```

确认容器起到位、端口映射生效，顺手把库密码取出来：

```bash
cd /opt/tempo
set -a; . ./.env; set +a
docker compose up -d mysql
docker ps --filter name=tempo-mysql --format '{{.Ports}}'
grep -E '^MYSQL_' .env
```

端口那列要出现 `127.0.0.1:3306->3306/tcp`；没有就是 compose 少这段映射，或容器没重建。`MYSQL_PASSWORD` 就是稍后填进 Navicat 的密码。

### 2. Navicat 填写

新建 MySQL 连接，两个页签都要填：

| 页签 | 项            | 值                              |
| ---- | ------------- | ------------------------------- |
| 常规 | 主机          | 127.0.0.1                       |
| 常规 | 端口          | 3306                            |
| 常规 | 用户名        | tempo                           |
| 常规 | 密码          | deploy/.env 里的 MYSQL_PASSWORD |
| 常规 | 数据库        | ry                              |
| SSH  | 使用 SSH 隧道 | 勾选                            |
| SSH  | 主机          | 服务器公网 IP                   |
| SSH  | 端口          | 22                              |
| SSH  | 用户名        | deploy                          |
| SSH  | 认证          | 密码或密钥                      |

::: warning ⚠️ 常规页的主机别填公网 IP
`127.0.0.1` 指服务器自己的回环，隧道建在服务器那侧，Navicat 等于从服务器内部连库。填成公网 IP 会直接报 `2002 - Can't connect to server`，因为 3306 根本没对公网开。
:::

填完点「测试连接」，通过再保存。

密码只在 `data/mysql` 首次初始化时生效，事后改 `.env` 不同步进库里，改密码要进容器执行 `ALTER USER`。

## 十、常见坑

| 现象                                                        | 原因                                            | 处理                                                     |
| ----------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| `exec format error`                                         | 构建漏了 `--platform linux/amd64`               | 重新构建、重新 load                                      |
| 改代码后线上行为没变                                        | 镜像是旧的                                      | 按第七节确认版本，重新 build / load                      |
| backend 反复 `Restarting`                                   | 配置或依赖问题                                  | `docker compose logs --tail=80 backend`                  |
| 日志 `Could not resolve placeholder 'TOKEN_SECRET'`         | `.env` 缺键                                     | 补键后 `docker compose up -d backend`                    |
| 日志 `Access denied for user 'tempo'`                       | 数据目录已存在但账号没建                        | 手动 `CREATE USER` + `GRANT`                             |
| `docker ps` 查不到 `tempo-nginx`                            | 首次没起，或 `depends_on` 的 backend 未 healthy | `cd /opt/tempo && docker compose up -d nginx`            |
| 80 显示 `Welcome to nginx`，或 `curl` 报 `Connection reset` | `conf.d` 为空，nginx 没有 server 块             | 写站点配置，`docker exec tempo-nginx nginx -t` 后 reload |
| 页面中文乱码                                                | 响应头无 charset                                | server 块加 `charset utf-8;`                             |
| 首页 403                                                    | `apps/admin` 空，或传成了 `admin/dist/dist`     | 确认 `/opt/tempo/apps/admin/index.html` 存在             |
| `/prod-api/*` 返回 502                                      | backend 没 healthy                              | 先修 backend                                             |
| 验证码 500，日志 `No fonts`                                 | 用了裸 JRE 镜像跑 jar                           | 换成项目 Dockerfile 构建的镜像                           |
| 服务器内部 `curl` 自己公网 IP 不通                          | 云上 NAT 回环限制，不代表外网不可达             | 用本地浏览器打开公网 IP 验证                             |
| 公网 IP 或 443 完全打不开                                   | 安全组没放行                                    | 入站加 `TCP:80`、`TCP:443`                               |
| 容器内 `nginx -t` 报 `cannot load certificate`              | 证书目录没挂进容器                              | `nginx.volumes` 加 `/etc/letsencrypt:ro`，重建容器       |
| Navicat `2002 - Can't connect`                              | mysql 未映射端口                                | 绑 `127.0.0.1:3306` + SSH 隧道                           |
| 容器被 OOM killed                                           | 没加 swap，或同时跑构建                         | 加 swap；服务器上永远不构建                              |
| `docker pull` 卡住                                          | 国内访问 Docker Hub 受限                        | 配 `registry-mirrors`，或本地 save/load                  |
| 磁盘一周就满                                                | 容器日志无限增长                                | 按第三节配 `log-opts`                                    |
| 域名打不开但 IP 能开                                        | 内地服务器未备案                                | 走备案，或先用 IP                                        |
