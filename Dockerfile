# sublue.com.tr — Easypanel (Docker) için yayın görüntüsü
# Derleme: bağımlılıklar → next build → yalnızca çalışma için gerekenler. Uygulama yetkisiz "node" kullanıcısıyla çalışır.
# Kalıcı veri (talepler, fiyat/görsel önbelleği, giden posta kaydı): /app/data → Easypanel'de "Volume" olarak bağlayın.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev --no-audit --no-fund; else npm install --omit=dev --no-audit --no-fund; fi

FROM node:22-bookworm-slim AS build
WORKDIR /app
# Bellek: derleme toplamda 1024 MB'ı aşmasın (Node yığını 768 MB + kod/arabellekler). next.config.mjs → experimental.cpus=1
ENV NEXT_TELEMETRY_DISABLED=1 NO_PRICE_TIMER=1 NODE_OPTIONS=--max-old-space-size=768
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Google Analytics kimliği derlemede de okunur (Easypanel ortam değişkeni GA_ID)
ARG GA_ID=""
ENV GA_ID=${GA_ID}
# Search Console HTML etiketi kodu (isteğe bağlı)
ARG GOOGLE_SITE_VERIFICATION=""
ENV GOOGLE_SITE_VERIFICATION=${GOOGLE_SITE_VERIFICATION}
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
# Çalışırken de 1024 MB içinde kalır (Easypanel → Kaynaklar'da bellek sınırı 1024 MB verilebilir)
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 DATA_DIR=/app/data NODE_OPTIONS=--max-old-space-size=768
COPY --from=deps  --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/content ./content
COPY --from=build --chown=node:node /app/package.json /app/next.config.mjs ./
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh && mkdir -p /app/data && chown node:node /app/data && command -v setpriv
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/saglik').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000", "-H", "0.0.0.0"]
