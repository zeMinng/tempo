#!/usr/bin/env bash
# 服务器侧发版：把最新上传的镜像包装上、切 IMAGE_TAG、重启 backend、等健康检查
# 用法（服务器上）：bash /opt/tempo/up.sh [日期tag]
#   不传参数时取 apps/backend 里最新的 tempo-backend-<日期>.tar
set -euo pipefail

cd /opt/tempo

if [ ! -f .env ]; then
  echo "!! /opt/tempo/.env 不存在，先按文档第四节传上去" >&2
  exit 1
fi

if [ $# -ge 1 ]; then
  TAG="$1"
  TARBALL="apps/backend/tempo-backend-${TAG}.tar"
  [ -f "$TARBALL" ] || { echo "!! 找不到 ${TARBALL}" >&2; exit 1; }
else
  TARBALL="$(ls -1t apps/backend/tempo-backend-*.tar 2>/dev/null | head -1 || true)"
  [ -n "$TARBALL" ] || { echo "!! apps/backend 下没有 tempo-backend-*.tar，先用 SFTP 传上来" >&2; exit 1; }
  TAG="$(basename "$TARBALL" | sed -E 's/^tempo-backend-(.+)\.tar$/\1/')"
fi

echo "==> 导入镜像 tempo-backend:${TAG}"
docker load -i "$TARBALL"

echo "==> 切 IMAGE_TAG=${TAG}"
if grep -q '^IMAGE_TAG=' .env; then
  sed -i "s|^IMAGE_TAG=.*|IMAGE_TAG=${TAG}|" .env
else
  echo "IMAGE_TAG=${TAG}" >> .env
fi

echo "==> 重启 backend"
docker compose up -d backend

echo "==> 等健康检查（最多 90s）"
for _ in $(seq 1 18); do
  status="$(docker inspect tempo-backend --format '{{.State.Health.Status}}' 2>/dev/null || echo unknown)"
  if [ "$status" = "healthy" ]; then
    break
  fi
  sleep 5
done

echo "==> 当前状态：${status}"
docker ps --filter name=tempo-backend --format '{{.Names}}  {{.Status}}'

if [ "${status}" != "healthy" ]; then
  echo
  echo "!! backend 没起来，日志末尾：" >&2
  docker logs --tail 50 tempo-backend >&2 || true
  echo >&2
  echo "回滚：把 .env 的 IMAGE_TAG 改回上一版日期，再 docker compose up -d backend" >&2
  echo "上一版包（apps/backend 里留最近两版）：" >&2
  ls -1t apps/backend/tempo-backend-*.tar | head -2 >&2
  exit 1
fi

echo
echo "==> 冒烟"
curl -s -o /dev/null -w '后端   %{http_code}\n' http://127.0.0.1:8080/ || true
curl -s -o /dev/null -w '首页   %{http_code}\n' http://127.0.0.1/ || true
curl -s -o /dev/null -w '接口   %{http_code}\n' http://127.0.0.1/prod-api/captchaImage || true

echo
echo "发完。镜像包清理：ls -1t apps/backend/tempo-backend-*.tar | tail -n +3 | xargs -r rm -f"
