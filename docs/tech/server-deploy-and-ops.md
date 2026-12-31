# 服务器部署与运维

## 概要

一台刚买回来、只有 root 密码的服务器，怎么一步步变成能跑 Tempo 的机器？从控制台选镜像，到浏览器打开首页，每步都是可直接复制粘贴的命令。

顺序原则：**先准备、再构建、一次传、最后启动**——服务器只装系统、Docker 和基础镜像，应用产物全部在本地构建，七个位置一次传到位，之后才第一次起容器。

## 一、示例配置

本文所有命令都以这台机器为准（腾讯云，内地地域）：

| 项     | 配置             | 对部署的影响                                    |
| ------ | ---------------- | ----------------------------------------------- |
| CPU    | 2 核             | 构建在本地做，服务器只跑 Java 与 MySQL          |
| 内存   | 2GB              | 下限，必须配 2G swap，否则启动峰值被 OOM killed |
| 系统盘 | SSD 云硬盘 50GB  | 镜像 1.5G + 数据日志 3–5G，余量充足             |
| 带宽   | 4Mbps            | 200MB 镜像上传约 7 分钟，慢属正常               |
| 流量包 | 300GB/月         | 静态站 + 上传图片够用，超量按量计费             |
| 系统   | Debian 13 x86_64 | 与本地构建产物架构一致                          |
| 域名   | 内地（腾讯云）   | 域名指向必须 ICP 备案                           |

两条硬约束：

- **服务器保持 x86**，本地构建一律钉 `--platform linux/amd64`。
- **2GB 必须配 swap**。容器日志在第三节锁死在 150MB，50GB 盘头一年用不完。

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

Termius 里再新建一台主机，将 Username 设置为 `deploy`，使用创建账号时设置的密码登录。

```bash
# 连接成功后，执行：
whoami # 预期：deploy
sudo whoami # 预期：root
```

确认 `deploy` 可以正常登录并通过 sudo 提权后，日常服务器操作统一使用 `deploy` 账户，root 账户仅用于必要的系统救援操作。

:::tip 安全建议
为 root 设置强密码，不使用 root 进行日常 SSH 登录。暂时保留 SSH 密码认证，避免因密钥配置错误导致无法远程登录。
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

三个基础镜像版本都写在 docker-compose.yml 里，`docker compose up` 时自动拉，不用提前 pull：

| 镜像              | 用途          | 为什么选它                                                 |
| ----------------- | ------------- | ---------------------------------------------------------- |
| mysql:8.0         | 业务库        | 8.0 是仍在维护的 LTS，跟项目用的驱动、语法都匹配，别追 8.4 |
| redis:7-alpine    | 缓存          | alpine 体积小，7.x 够用，2G 机器吃得住                     |
| nginx:1.28-alpine | 静态站 + 反代 | 官方 stable 分支，alpine 版几十 MB                         |

服务器直拉慢就先在本地拉好、导出、用 Termius 的 SFTP 传到 `/tmp/`，再在终端 load：

:::code-group
```bash [服务器直拉慢的情况使用-可省略]
docker pull --platform linux/amd64 mysql:8.0 redis:7-alpine nginx:1.28-alpine
docker save mysql:8.0 redis:7-alpine nginx:1.28-alpine -o tempo-base.tar
# 传到 /tmp 后执行：docker load -i /tmp/tempo-base.tar
```
:::

## 四、本地构建应用

这一步只在本地做，服务器不构建，只负责跑容器。产物两样，都要等第五节一次性传上去：

- 后端镜像包：`deploy/dist/tempo-backend-<日期>.tar`，`docker save` 出的，约 190–200MB
- 前端静态文件：`admin/dist/`，里面是 `index.html` 等

前提：本地装好 Docker（Linux containers 模式）和 Node 18+，磁盘留 1GB。日期 tag 三处要对上：镜像 tag、tar 文件名、服务器 `.env` 的 `IMAGE_TAG`，第七节的 `up.sh` 会自动改成 tar 上的日期。

### 1. 一条命令出包

`deploy/scripts/` 下的脚本把 build、架构校验、save 串好了，在仓库根目录执行：

:::code-group
```bash [Linux / macOS]
./deploy/scripts/build.sh            # 不带参数：弹菜单选 1/2/3
./deploy/scripts/build.sh all        # 后端 + 前端
./deploy/scripts/build.sh backend    # 只出后端
./deploy/scripts/build.sh admin      # 只出前端
```

```bat [Windows]
deploy\scripts\build.bat            rem 双击也行，弹菜单选 1/2/3
deploy\scripts\build.bat backend    rem 带参数跳过菜单
```
:::

脚本做三件事：按当天日期打 tag → 校验架构必须是 `amd64/linux`（不符直接退出，免得传到服务器 exec format error）→ `docker save` 到 `deploy/dist/`。跑完打印上传清单。

Windows 上两个已知点：

- 没装 Node.js 时只跳过前端，后端照出；装好后重开窗口再跑
- `build.bat` 是 **GBK 编码**（开头 `chcp 936`），改它必须另存为 GB2312/GBK；存成 UTF-8 会让中文把命令行拆断，报一堆 `'xx' is not recognized`

### 2. 手工等价命令

只跑 `docker build` 只是把镜像存进本地 Docker，`deploy/dist` 仍然是空的；必须接着执行 `docker save` 那句，才会生成上传用的 tar 包。

:::code-group
```bash [后端镜像]
cd <仓库根目录>
TAG=$(date +%Y%m%d)

docker build --platform linux/amd64 -t tempo-backend:$TAG ./service
docker image inspect tempo-backend:$TAG --format '{{.Architecture}}/{{.Os}}'   # 必须是 amd64/linux

mkdir -p deploy/dist
docker save -o deploy/dist/tempo-backend-$TAG.tar tempo-backend:$TAG
```

```bash [前端产物]
cd <仓库根目录>/admin
npm install           # 已有 node_modules 可跳过
npm run build:prod    # 产物在 admin/dist
```
:::

首次构建后端要下 Maven 依赖，5–10 分钟正常。镜像里已装 `fontconfig + fonts-dejavu-core`，验证码（kaptcha）靠它渲染，**不要换成裸 `eclipse-temurin:17-jre` 跑 jar**，否则 `/captchaImage` 直接 500。

### 3. 核对产物

```bash
ls -lh deploy/dist/tempo-backend-*.tar    # 约 190–200MB，文件名日期是今天
docker images | grep tempo-backend        # tag 是当天日期
ls admin/dist/index.html                  # 存在即前端构建成功
```

三样缺一样都别往下走：后端包缺了服务器没镜像可 load，前端缺了首页 403。

## 五、目录树与部署文件

### 1. 服务器目录

服务器上的 `/opt/tempo` 是目标态，compose 的挂载路径与它严格对应，少一层容器就起不来。树右侧只标两类来源：**传** 是你要传上去的文件，**生成** 是容器自己写的，不用管。首次部署要传的位置下一节逐行列出；SSL 证书在第九节 HTTPS 就位后再传。后端镜像包按日期命名，服务器上留最近两版，出事能退回上一版。

```
/opt/tempo/
├── docker-compose.yml    ← 传    仓库 deploy/docker-compose.yml
├── .env                  ← 传    仓库 deploy/.env，权限 600
├── up.sh                 ← 传    仓库 deploy/up.sh，一键发版
├── apps/
│   ├── admin/            ← 传    admin/dist 里的内容
│   ├── backend/
│   │   ├── tempo-backend-20261226.tar  ← 传    本地 deploy/dist 里的镜像包，文件名带日期
│   │   └── uploads/                    ← 生成  容器写入的用户上传
│   └── sql/              ← 传    service/sql/*.sql，仅首次初始化读一次
├── nginx/
│   └── conf.d/tempo.conf ← 传    完整主配置，挂成容器 /etc/nginx/nginx.conf
├── ssl/                 ← 传    腾讯云证书（bundle.crt + .key），不进仓库
│   ├── temmpo.cloud_bundle.crt
│   └── temmpo.cloud.key
├── data/                 ← 生成  容器自己管，绝不手动改
│   ├── mysql/
│   └── redis/
└── logs/                 ← 生成  容器写日志
    ├── backend/
    └── nginx/
```

先建目录、给 deploy 用户权限：

:::code-group
```bash [创建目录]
# 执行：创建目录
sudo mkdir -p /opt/tempo/{apps/admin,apps/backend/uploads,apps/sql,nginx/conf.d,ssl,data/mysql,data/redis,logs/backend,logs/nginx}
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

### 2. 一次性上传

七个位置一次传完，之后才启动容器。Termius 连上主机点 **SFTP**，左边选中本地文件，拖到右边对应路径：

| 从哪来（仓库 / 本地）                | 传到哪里（服务器）                 | 说明                        |
| ------------------------------------ | ---------------------------------- | --------------------------- |
| deploy/docker-compose.yml            | /opt/tempo/docker-compose.yml      | 文件名不能改                |
| deploy/.env                          | /opt/tempo/.env                    | 须与 compose 同目录         |
| deploy/up.sh                         | /opt/tempo/up.sh                   | 发版脚本，`bash up.sh` 用   |
| deploy/nginx/conf.d/tempo.conf       | /opt/tempo/nginx/conf.d/tempo.conf | 完整主配置，下一节讲内容    |
| 腾讯云下载的 `bundle.crt`、`.key`    | /opt/tempo/ssl/                    | HTTPS 就位后再传，私钥不进仓库 |
| service/sql/*.sql                    | /opt/tempo/apps/sql/               | 首次启动前必须到位          |
| deploy/dist/tempo-backend-<日期>.tar | /opt/tempo/apps/backend/           | 约 190–200MB，上传 6–7 分钟  |
| admin/dist 里的内容                  | /opt/tempo/apps/admin/             | 传内容不是目录              |

`deploy/scripts/`（build.sh、build.bat）和 `deploy/dist/` 只在本地用，对应不到服务器；这两处已写进 `.gitignore`。

传完在终端核对，compose 能把变量解析出来才算齐：

```bash
cd /opt/tempo
ls -l /opt/tempo/
docker compose config --quiet && echo "变量校验通过"
```

`.env` 是明文密钥，传完收紧权限：

```bash
chmod 600 /opt/tempo/.env
```

### 3. .env 有哪些键

compose 里用 `${VAR:?}` 校验，缺任何一个必需键，`docker compose config` 直接报错，不会带半截配置启动。

| 键                                | 含义                | 说明                                |
| --------------------------------- | ------------------- | ----------------------------------- |
| `IMAGE_TAG`                       | 后端镜像版本        | 等于 build 时打的日期 tag，缺了直接报错 |
| `MYSQL_ROOT_PASSWORD`             | MySQL 超管密码      | 备份与排障用                        |
| `MYSQL_DATABASE`                  | 业务库名，当前 `ry` | 仅首次初始化生效                    |
| `MYSQL_USER` / `MYSQL_PASSWORD`   | 应用连接账号        | 仅首次初始化生效                    |
| `WECHAT_APPID` / `WECHAT_SECRET`  | 小程序凭据          | 映射到 `wechat.*`                   |
| `TOKEN_SECRET`                    | JWT 签名密钥        | 不填启动失败，别用 yml 里的弱默认值 |
| `MAIL_HOST` / `MAIL_PORT`         | SMTP 服务           | 默认 `smtp.qq.com:465`              |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | 发件账号 + 授权码   | 授权码不是登录密码                  |

`IMAGE_TAG` 换成镜像包上的日期就是切版本，回滚只改这一行。副本模板在同目录 `deploy/.env.example`，只有键名和注释、没有值，换机时照着填。

这份 `.env` 不进仓库（`.gitignore` 里忽略了 `/.env` 与 `/deploy/.env`），丢了只能重填，密码类值另外存一份到自己的运维笔记里。

## 六、nginx 站点配置

nginx 跑在 `nginx:1.28-alpine` 容器里，宿主机不装 nginx，也没有 systemd 服务。容器读什么由挂载决定：

| 容器内路径              | 宿主机路径                  | 内容                          |
| ----------------------- | --------------------------- | ----------------------------- |
| `/usr/share/nginx/html` | `/opt/tempo/apps/admin`     | admin/dist 产物               |
| `/usr/share/nginx/uploads` | `/opt/tempo/apps/backend/uploads` | 用户上传图片              |
| `/etc/nginx/nginx.conf` | `/opt/tempo/nginx/conf.d/tempo.conf` | 完整主配置（含 `events`/`http`） |
| `/etc/nginx/ssl`       | `/opt/tempo/ssl`           | 腾讯云证书（HTTPS 就位后挂载） |
| `/var/log/nginx`        | `/opt/tempo/logs/nginx`     | 访问与错误日志                |

配置文件以仓库 `deploy/nginx/conf.d/tempo.conf` 为准，随上传那一步一起传，容器启动时自动加载；以后改配置再覆盖同名文件，回终端校验并重载：

```bash
docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
```

首次未上 HTTPS 时，主配置里只保留 80 这一个 `server`；第九节证书就位后扩成 80 跳转 + 443 两段：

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

## 七、启动与验收

### 1. 一条命令启动

镜像包已在上一节传到 `apps/backend`，服务器上不构建，只跑容器。在 `/opt/tempo` 下两条：

```bash
cd /opt/tempo
bash up.sh              # 取最新 tar → load → 改 IMAGE_TAG → 起全部服务 → 等健康检查
docker compose up -d    # 补齐 nginx
```

`up.sh` 里没有构建，也不是只重启 backend：它取 `apps/backend` 里最新的 tar、`docker load`、把 `.env` 的 `IMAGE_TAG` 改成该 tar 上的日期，再 `docker compose up -d` 把四个服务按 `depends_on` 顺序拉起，最后轮询 backend 健康状态（18×5s）。nginx 是纯静态挂载，已在跑就只是被检查一遍，不会中断。

首次部署和日常发版都是这一条 `bash up.sh`，区别只在 `apps/backend` 里换了新 tar。启动顺序由 `depends_on` 的 healthy 条件控制：mysql、redis 先健康 → backend → nginx。

### 2. 手工等价命令

不用脚本就三条，包名和日期换成自己 tar 上的：

```bash
cd /opt/tempo
docker load -i apps/backend/tempo-backend-20261226.tar   # 导入镜像
sed -i 's|^IMAGE_TAG=.*|IMAGE_TAG=20261226|' .env         # 切版本号
docker compose up -d                                      # 起四个容器
```

`docker compose up -d` 本身就是幂等的：镜像换了的容器重建，没动的保持运行，所以这四个容器一条命令全起来。之后 `docker compose ps` 看状态、`docker ps` 看端口都行。`sed` 只在 `.env` 已有 `IMAGE_TAG=` 这行时生效，从第五节原样传上去的就有。

### 3. 核对库初始化

首次启动时 mysql 会按 `.env` 建库建账号并导入 `apps/sql/` 下的 `.sql`，四个容器起来后核对三样：

| 检查     | 命令                                                                                        | 期望   |
| -------- | ------------------------------------------------------------------------------------------- | ------ |
| 建表成功 | `docker exec tempo-mysql mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e 'use ry; show tables;'` | 一堆表 |
| 应用账号 | `docker exec tempo-mysql mysql -utempo -p"$MYSQL_PASSWORD" -e 'select 1' ry` | 返回 1 |
| Redis    | `docker exec tempo-redis redis-cli ping`                                                     | PONG   |

`$MYSQL_ROOT_PASSWORD`、`$MYSQL_PASSWORD` 只在同一个终端有效，换了终端先 `set -a; . ./.env; set +a`。

::: warning ⚠️ 建库只在第一次
`/opt/tempo/data/mysql` 为空时，mysql 容器首次启动才会按 `.env` 建库建账号，并按文件名字母序导入 `/opt/tempo/apps/sql/` 下的 `.sql`。**目录一旦初始化过，再补 SQL 也不会执行**，只能手动导入：

```bash
docker exec -i tempo-mysql mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ry < /opt/tempo/apps/sql/新文件.sql
```
:::

### 4. 验收

| 检查项   | 命令                                                                              | 期望                                           |
| -------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| 四个容器 | `docker compose ps`                                                               | mysql/redis/backend 都是 `healthy`，nginx `Up` |
| 后端存活 | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/`                 | 2xx/3xx/4xx 任一                               |
| 首页     | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/`                      | 200，且不是 `Welcome to nginx`                 |
| 接口反代 | `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1/prod-api/captchaImage` | 200，且是真 PNG 不是 500                       |

浏览器打开 `http://<公网IP>/` 能看到登录页、验证码能显示，首次部署就算完成。**服务器内部 `curl` 自己的公网 IP 不通是正常的**（云上 NAT 回环限制），不能用它判断外网访问。

### 5. 收尾
```bash
# 镜像包只留最近两版，更早的删掉，省空间也留回滚余地
ls -1t /opt/tempo/apps/backend/tempo-backend-*.tar | tail -n +3 | xargs -r rm -f

# 旧镜像也要清，否则 docker images 越堆越长：留当前加上一版，其余按需删
docker images | grep tempo-backend

# 立刻做一次基线备份
docker exec tempo-mysql mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --databases ry \
  --single-transaction --routines | gzip > ~/tempo-baseline-$(date +%F).sql.gz
```

之后每月看三样：控制台流量（300GB）、`docker system df`（镜像与卷）、`du -sh /opt/tempo/*`（数据增长）。机器信息（IP、域名、备案号、`.env` 位置、`deploy` 公钥指纹）记进自己的运维笔记，重装或换机全靠它。

## 八、日常发版

### 1. 确认线上版本

改完代码直接发版最容易踩坑：镜像还是旧的，却在代码里找 bug。发之前在服务器上看两行：

```bash
docker ps --filter name=tempo-backend --format '{{.Image}}  {{.RunningFor}}'
grep IMAGE_TAG /opt/tempo/.env
```

记下镜像 tag 和容器已运行多久，再回本地看最后一次提交时间：

```bash
git log -1 --format='%cd'
```

容器运行时长比最后一次提交早，说明这次改动没发上去，先发版。要精确到镜像构建时间：

```bash
docker image inspect tempo-backend:20261226 --format '{{.Created}}'   # 日期换成上面查到的 tag
```
### 2. 后端发版

:::code-group
```bash [本地 Linux / macOS]
cd <仓库根目录>
./deploy/scripts/build.sh backend     # 当天日期 build + 架构检查 + save 成 deploy/dist/tempo-backend-<日期>.tar
```

```bat [本地 Windows]
deploy\scripts\build.bat backend
rem 或者双击 build.bat，菜单选 2（只打包后端）
```

```bash [服务器]
# Termius 的 SFTP 把 deploy/dist/tempo-backend-<日期>.tar 拖到 /opt/tempo/apps/backend/，然后：
bash /opt/tempo/up.sh
```
:::

`up.sh` 里已经包含 load、改 `IMAGE_TAG`、重启、健康检查、冒烟和失败回滚提示，不用再手敲那串命令。

镜像 tag 和 `.env` 的 `IMAGE_TAG` 对不上时，`docker compose up -d` 会报 `image tempo-backend:xxx not found`，改 `.env` 或重新 `docker load` 即可。

验收看三样，缺一样都不算发完：

```bash
docker ps --filter name=tempo-backend
docker inspect tempo-backend --format '{{.State.Health.Status}}'
docker logs --tail 50 tempo-backend
```

期望 `Up (healthy)`，日志看到 8080 起监听。`Restarting` 或 `unhealthy` 先看日志，不要继续发前端。

### 3. 回滚

新版本确认修不动才回滚，只动后端，前端产物不用碰：

```bash
cd /opt/tempo/apps/backend
ls -1t tempo-backend-*.tar          # 找上一版的日期

# 上一版镜像可能还在（没删过就不用 load），不在就 load 回来
docker load -i tempo-backend-<上一版日期>.tar

# .env 的 IMAGE_TAG 改回上一版日期（把日期换成上面查到的上一版）
sed -i 's|^IMAGE_TAG=.*|IMAGE_TAG=<上一版日期>|' /opt/tempo/.env
cd /opt/tempo && docker compose up -d

docker inspect tempo-backend --format '{{.State.Health.Status}}'   # 回到 healthy 即回滚完成
```

数据库不跟着回滚：如果新版本跑过改表脚本，退回旧代码可能对不上字段，回滚后立刻验一次登录和列表页。

### 4. 前端发版

admin 是纯静态产物，不进镜像，直接替换 nginx 挂载目录里的文件。

本地先出包：

:::code-group
```bash [装了 Node 的机器]
cd <仓库根目录>
./deploy/scripts/build.sh admin     # 等价于 cd admin && npm run build:prod
```

```bat [没装 Node 的 Windows]
rem build.bat 出不了前端，会提示找不到 npm
rem 在别的机器出好 admin/dist，把整个 dist 目录拷过来再传
```
:::

前端只依赖 Node，不依赖 Docker，所以谁装了 Node 18+ 就在谁那儿出包，产物是同一个。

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

浏览器看页面记得硬刷新（Windows `Ctrl+F5`、Mac `Cmd+Shift+R`），`index.html` 有缓存。

### 5. 改站点配置

容器只是壳，改的是仓库 `deploy/nginx/conf.d/` 里的文件，Termius 的 SFTP 面板拖上去，再回终端重载，不用重建（挂载关系见第六节）：

```bash
docker exec tempo-nginx nginx -t && docker exec tempo-nginx nginx -s reload
curl -sI http://127.0.0.1/ | grep -i content-type   # 应为 text/html; charset=utf-8
```

**conf.d 为空是最隐蔽的故障**：nginx 能正常启动，日志里只有一行 `default.conf is not a file or does not exist`，但没有任何 `server` 块监听 80，所有请求直接 `Connection reset by peer`。看到这个现象先确认：

```bash
ls -l /opt/tempo/nginx/conf.d/
docker logs --tail 20 tempo-nginx
```

## 九、域名与 HTTPS

小程序正式发布要求 HTTPS + 已备案域名。本项目用**腾讯云申请的 SSL 证书（Nginx 格式）**：证书放宿主机 `/opt/tempo/ssl`，挂载进 nginx 容器；nginx 配置是一份**完整主配置**（含 `events`/`http` 块），单文件挂成容器 `/etc/nginx/nginx.conf`，不用 `certbot` / Let's Encrypt。

### 1. 前置条件

- 域名已完成 ICP 备案；DNS 加 A 记录 `temmpo.cloud`（及 `www.temmpo.cloud`）→ 服务器公网 IP。
- 安全组与机器防火墙放行 `TCP:443`（80 之前已放行）。

### 2. 下载证书

腾讯云 SSL 证书控制台选中已签发证书 → 下载，服务器类型选 **Nginx**，解压后取两个文件（`.pem`、`.csr` 忽略）：

| 文件 | 用途 |
| ---- | ---- |
| `temmpo.cloud_bundle.crt` | 证书链，`ssl_certificate` 用这个 |
| `temmpo.cloud.key` | 私钥，`ssl_certificate_key` 用这个 |

### 3. 上传证书到服务器

```bash
mkdir -p /opt/tempo/ssl
# SFTP 把 bundle.crt、.key 传到 /opt/tempo/ssl/
ls -l /opt/tempo/ssl/
```

`.key` 是私钥，只放服务器、不进仓库；文件名要和配置里的路径一致，不一致就重命名或改配置。

### 4. compose 补 443 端口与证书卷

`docker-compose.yml` 的 `nginx` 服务补上 443 端口、主配置挂载和证书卷：

```yaml
ports:
  - "80:80"
  - "443:443"
volumes:
  - /opt/tempo/apps/admin:/usr/share/nginx/html:ro
  - /opt/tempo/apps/backend/uploads:/usr/share/nginx/uploads:ro
  # 完整主配置（含 events/http）→ 容器主配置文件
  - /opt/tempo/nginx/conf.d/tempo.conf:/etc/nginx/nginx.conf:ro
  # 腾讯云 SSL 证书（bundle.crt + .key），仅放服务器，不进仓库
  - /opt/tempo/ssl:/etc/nginx/ssl:ro
  - /opt/tempo/logs/nginx:/var/log/nginx
```

::: warning ⚠️ 主配置不能放进 conf.d 片段目录
`user`、`events`、`http` 这些主配置指令只能出现在 `/etc/nginx/nginx.conf`。若把这份文件丢进 `conf.d` 当片段被 include，nginx 启动报 `user directive is not allowed here`。整份文件挂成主配置文件即可。
:::

### 5. nginx 配置

完整主配置 `deploy/nginx/conf.d/tempo.conf`：80 全部 301 跳 HTTPS，业务走 443：

```nginx
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log notice;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';
    access_log /var/log/nginx/access.log main;

    sendfile        on;
    tcp_nopush      on;
    keepalive_timeout 65;
    client_max_body_size 20m;
    gzip on;
    gzip_static on;

    # 80：HTTP 全部 301 跳转 HTTPS
    server {
        listen 80;
        server_name temmpo.cloud www.temmpo.cloud;
        location / {
            return 301 https://$host$request_uri;
        }
    }

    # 443：业务站点
    server {
        listen 443 ssl;
        http2 on;
        server_name temmpo.cloud www.temmpo.cloud;

        ssl_certificate     /etc/nginx/ssl/temmpo.cloud_bundle.crt;
        ssl_certificate_key /etc/nginx/ssl/temmpo.cloud.key;
        ssl_session_timeout 5m;
        ssl_session_cache shared:SSL:10m;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE:ECDH:AES:HIGH:!NULL:!aNULL:!MD5:!ADH:!RC4;
        ssl_prefer_server_ciphers on;

        root /usr/share/nginx/html;
        index index.html;
        charset utf-8;

        location / {
            try_files $uri $uri/ /index.html;
        }

        location /profile/ {
            alias /usr/share/nginx/uploads/;
            expires 7d;
        }

        location = /prod-api {
            return 301 /prod-api/;
        }

        location /prod-api/ {
            proxy_pass http://backend:8080/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

`server_name` 必须与证书绑定域名一致；证书不含 `www.temmpo.cloud` 就把两处 `www.temmpo.cloud` 删掉。

### 6. 重建并校验

改了端口和挂载必须**重建容器**（普通 reload 不会重新挂载）：

```bash
cd /opt/tempo && docker compose up -d --force-recreate nginx
docker exec tempo-nginx nginx -t
docker exec tempo-nginx nginx -s reload
```

### 7. 验证

```bash
curl -I http://temmpo.cloud     # 301，Location: https://temmpo.cloud/
curl -I https://temmpo.cloud    # 200，证书受信任、地址栏有安全锁
```

### 8. 证书到期更换

腾讯免费证书到期前，在控制台重新下载，覆盖 `/opt/tempo/ssl/` 里两个文件后执行 `docker exec tempo-nginx nginx -s reload`。这套**不自动续期**，需要人工提前更换。

补充说明：

- 前端产物与后端镜像都不用动，`VITE_APP_BASE_API=/prod-api` 是相对路径，域名和协议换了照样走。
- 小程序后台「服务器域名」`request 合法域名` 改成 `https://temmpo.cloud`。
- 推荐顺序：80 保持可用 → 备案与证书就位 → 加 443 与跳转 → 两条 `curl -I` 都通过 → 最后改小程序域名。中间任何一步失败都能退回 HTTP。

## 十、远程连数据库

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

## 十一、常见坑

| 现象                                                        | 原因                                            | 处理                                                     |
| ----------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| `exec format error`                                         | 构建漏了 `--platform linux/amd64`               | 重新构建、重新 load                                      |
| 改代码后线上行为没变                                        | 镜像是旧的，或 `IMAGE_TAG` 没切                 | 按第八节确认版本，重新 build / load / 改 tag             |
| `IMAGE_TAG is required`                                     | `.env` 缺这个键                                 | 补一行 `IMAGE_TAG=<日期>`                                |
| `image tempo-backend:xxx not found`                         | `IMAGE_TAG` 与已 load 的镜像名不一致            | 改 `IMAGE_TAG` 到已有 tag，或按该 tag 重新 load          |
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
| 容器内 `nginx -t` 报 `cannot load certificate` | 证书卷没挂进容器，或文件名与配置不一致 | 核对 `nginx.volumes` 的 `/opt/tempo/ssl:/etc/nginx/ssl:ro`，并对齐 `ssl_certificate` 路径，重建容器 |
| 容器内 `nginx -t` 报 `user directive is not allowed here` | 完整主配置块被放进 `conf.d` 当片段加载 | 把整份文件挂成 `/etc/nginx/nginx.conf`，不要丢进 `conf.d` 目录 include |
| Navicat `2002 - Can't connect`                              | mysql 未映射端口                                | 绑 `127.0.0.1:3306` + SSH 隧道                           |
| 容器被 OOM killed                                           | 没加 swap，或同时跑构建                         | 加 swap；服务器上永远不构建                              |
| `docker pull` 卡住                                          | 国内访问 Docker Hub 受限                        | 配 `registry-mirrors`，或本地 save/load                  |
| 磁盘一周就满                                                | 容器日志无限增长                                | 按第三节配 `log-opts`                                    |
| 域名打不开但 IP 能开                                        | 内地服务器未备案                                | 走备案，或先用 IP                                        |
