#!/usr/bin/env bash
# 本地出包：后端镜像 + 前端产物，只在本地跑（服务器不构建）
# 用法：
#   ./deploy/scripts/build.sh              # 不带参数：弹菜单选「全部 / 只后端 / 只前端」
#   ./deploy/scripts/build.sh all          # 后端 + 前端
#   ./deploy/scripts/build.sh backend      # 只出后端镜像
#   ./deploy/scripts/build.sh admin        # 只出前端产物
set -euo pipefail

cd "$(dirname "$0")/../.."

TARGET="${1:-}"
INTERACTIVE=""

TAG="$(date +%Y%m%d)"
IMG="tempo-backend:${TAG}"
DIST="deploy/dist"
TARBALL="${DIST}/tempo-backend-${TAG}.tar"

# ---------------- 子过程 ----------------

build_backend() {
  if ! docker info >/dev/null 2>&1; then
    echo "!! Docker 没跑起来，先启动 Docker 再重试" >&2
    return 1
  fi

  echo
  echo "==> 构建 ${IMG}"
  if ! docker build --platform linux/amd64 -t "${IMG}" ./service; then
    return 1
  fi

  arch="$(docker image inspect "${IMG}" --format '{{.Architecture}}/{{.Os}}' || true)"
  echo "    架构: ${arch}"
  if [ "${arch}" != "amd64/linux" ]; then
    echo "!! 架构 ${arch} 不对，传到服务器会 exec format error" >&2
    return 1
  fi

  mkdir -p "${DIST}"
  echo "==> 导出 ${TARBALL}"
  if ! docker save -o "${TARBALL}" "${IMG}"; then
    return 1
  fi
  echo "    已生成，$(wc -c < "${TARBALL}" | tr -d ' ') 字节"
  return 0
}

build_admin() {
  if ! command -v npm >/dev/null 2>&1; then
    echo "!! 没找到 npm，本机没装 Node.js，前端打不了包" >&2
    return 1
  fi

  echo
  echo "==> 构建前端产物"
  cd admin
  if [ ! -d node_modules ]; then
    if ! npm install; then
      cd .. || true
      return 1
    fi
  fi
  if ! npm run build:prod; then
    cd .. || true
    return 1
  fi
  cd ..
  echo "    产物在 admin/dist"
  return 0
}

# 交互模式结尾停一下，免得窗口一闪就关（对应 bat 的 pause）
pause_if_interactive() {
  if [ -n "${INTERACTIVE}" ]; then
    read -r -p "按回车退出..." _ || true
  fi
}

finish_ok() {
  echo
  echo "----------------------------------------"
  echo "打包完成，上传清单（SFTP）:"
  if [ -f "${TARBALL}" ]; then
    echo "   ${TARBALL}  ->  /opt/tempo/apps/backend/"
  fi
  if [ -f admin/dist/index.html ]; then
    echo "   admin/dist 里的内容  ->  /opt/tempo/apps/admin/"
  fi
  echo
  echo "传完在服务器上执行: bash /opt/tempo/up.sh"
  echo "----------------------------------------"
  pause_if_interactive
  exit 0
}

finish_fail() {
  echo
  echo "打包失败，按上面的报错处理后重跑" >&2
  pause_if_interactive
  exit 1
}

menu() {
  while :; do
    cat <<'EOF'

========================================
  Tempo 打包
========================================
   1  全部：后端镜像 + 前端产物
   2  只打包后端镜像
   3  只打包前端产物
   0  退出
EOF
    printf '\n请输入序号后回车: '
    # 直接回车或读不到输入（比如被管道调用）都当退出，和 bat 的空输入一致
    if ! read -r pick; then
      echo
      exit 0
    fi
    case "${pick}" in
      1) TARGET="all"; return 0 ;;
      2) TARGET="backend"; return 0 ;;
      3) TARGET="admin"; return 0 ;;
      0 | "") exit 0 ;;
      *) echo "  只能输 0 1 2 3" ;;
    esac
  done
}

# ---------------- 主流程 ----------------

if [ -z "${TARGET}" ]; then
  INTERACTIVE=1
  menu
fi

case "${TARGET}" in
  all)
    build_backend || finish_fail
    build_admin || finish_fail
    ;;
  backend) build_backend || finish_fail ;;
  admin) build_admin || finish_fail ;;
  *)
    echo "未知参数: ${TARGET}" >&2
    echo "用法: $0 [all|backend|admin]" >&2
    finish_fail
    ;;
esac

finish_ok