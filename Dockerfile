FROM node:18-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

FROM node:18-alpine AS runtime
RUN addgroup -g 1001 -S alertbot && adduser -S alertbot -u 1001 -G alertbot
WORKDIR /app
COPY --from=deps --chown=alertbot:alertbot /app/node_modules ./node_modules
COPY --chown=alertbot:alertbot src/ ./src/
COPY --chown=alertbot:alertbot package.json ./
USER alertbot
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "process.exit(0)"
CMD ["node", "src/index.js"]
