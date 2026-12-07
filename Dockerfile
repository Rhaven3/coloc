# Le build (npm ci + vite build) tourne sur l'architecture de la machine de build ($BUILDPLATFORM) : dist/ est le
# même pour toutes les architectures, seule l'image d'exécution est déclinée (amd64, arm64). Évite de lancer Vite
# sous émulation QEMU, où il plante par intermittence (« Illegal instruction »).
FROM --platform=$BUILDPLATFORM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN npm run build

FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=5174 \
    API_BASE_URL=http://host.docker.internal:3000

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node server.mjs ./

USER node

EXPOSE 5174

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5174) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.mjs"]
