# One image for every environment. Settings come from outside when it starts, never from the build.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV BUILD_STANDALONE=true NEXT_TELEMETRY_DISABLED=1
RUN npm run build
# The database commands need this one package
RUN mkdir /tools && cd /tools && npm init -y >/dev/null && npm install --omit=dev --no-audit --no-fund "mysql2@$(node -p "require('/app/node_modules/mysql2/package.json').version")"

FROM node:22-alpine
WORKDIR /app
ARG RELEASE=local
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 UPLOAD_DIR=/data/uploads BACKUP_DIR=/data/backups NEXT_TELEMETRY_DISABLED=1 APP_RELEASE=$RELEASE
LABEL org.opencontainers.image.revision=$RELEASE
# mariadb-client is for db:backup and db:restore
RUN apk add --no-cache mariadb-client && addgroup -S portal && adduser -S portal -G portal && mkdir -p /data/uploads /data/backups && chown -R portal /data
COPY --from=build /tools/node_modules ./node_modules
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/db ./db
COPY --from=build /app/scripts ./scripts
USER portal
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD wget -qO- http://127.0.0.1:3000/api/v1/health || exit 1
CMD ["node", "server.js"]
