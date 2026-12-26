#!/usr/bin/env bash
# 本地出包：后端镜像 + 前端产物，只在本地跑（服务器不构建）
# 用法：
#   ./deploy/scripts/build.sh            # 后端 + 前端
#   ./deploy/scripts/build.sh backend    # 只出后端镜像
#   ./deploy/scripts/build.sh admin      # 只出前端产物
set -euo pipefail

cd "$(dirname "$0")/../.."

TARGET="${1:-all}"
TAG="$(date +%Y%m%d)"
DIST="deploy/dist"
TARBALL="${DIST}/tempo-backend-${TAG}.tar"

build_backend() {
  echo "==> 构建 tempo-backend:${TAG}"
  docker build --platform linux/amd64 -t "tempo-backend:${TAG}" ./service

  arch="$(docker image inspect "tempo-backend:${TAG}" --format '{{.Architecture}}/{{.Os}}')"
  if [ "$arch" != "amd64/linux" ]; then
    echo "!! 架构是 ${arch}，不是 amd64/linux，服务器会 exec format error" >&2
    exit 1
  fi

  mkdir -p "${DIST}"
  docker save -o "${TARBALL}" "tempo-backend:${TAG}"
  ls -lh "${TARBALL}"
}

build_admin() {
  echo "==> 构建前端产物"
  cd admin
  [ -d node_modules ] || npm install
  npm run build:prod
  cd ..
  du -sh admin/dist
}

case "$TARGET" in
  backend) build_backend ;;
  admin)   build_admin ;;
  all)     build_backend; build_admin ;;
  *)       echo "用法: $0 [all|backend|admin]" >&2; exit 1 ;;
esac

cat <<EOF

上传清单（Termius 的 SFTP）：
  ${TARBALL}   ->  /opt/tempo/apps/backend/
  admin/dist 里的内容  ->  /opt/tempo/apps/admin/

服务器上再执行：bash /opt/tempo/up.sh
EOF
