#!/bin/sh
# Bağlanan veri klasörünün sahibi root olabilir (Easypanel volume/bind): yazılabilir yapıp yetkisiz "node" kullanıcısına geç.
set -e
mkdir -p /app/data
if [ "$(id -u)" = "0" ]; then
  chown -R node:node /app/data /app/.next
  exec setpriv --reuid=node --regid=node --init-groups "$@"
fi
exec "$@"
