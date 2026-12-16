# DigiNest: one image that serves the built site and the API on $PORT.
#   docker build -t diginest .
#   docker run -p 8080:8080 -e MONGODB_URI=... -e ENCRYPTION_KEY=... -e CLIENT_ORIGIN=http://localhost:8080 diginest
# Debian slim (not Alpine) because sharp ships prebuilt libvips for glibc.

# 1. Build the frontend
FROM node:22-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js postcss.config.js tailwind.config.js .env.production ./
COPY public ./public
COPY src ./src
RUN npm run build

# 2. Backend production packages only
FROM node:22-slim AS api-deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

# 3. Runtime
FROM node:22-slim
ENV NODE_ENV=production \
    SERVE_FRONTEND=true \
    PORT=8080 \
    TRUST_PROXY=1
WORKDIR /app
COPY --from=api-deps --chown=node:node /app/backend/node_modules ./backend/node_modules
COPY --chown=node:node backend ./backend
COPY --from=web --chown=node:node /app/dist ./dist
# The built-in "node" user; OCR language data is cached in /tmp
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# node directly (not npm) so SIGTERM reaches the server and it shuts down cleanly
CMD ["node", "backend/server.js"]
