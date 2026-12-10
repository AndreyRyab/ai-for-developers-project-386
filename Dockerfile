# Keep this Node.js version in step with mise.toml.
FROM node:26.13.1-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./

FROM base AS build
RUN npm ci
COPY shared/ shared/
COPY web/ web/
RUN npx vite build web

FROM base
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    CALENDAR_TIME_ZONE=Europe/Belgrade
RUN npm ci --omit=dev && npm cache clean --force
COPY api/ api/
COPY shared/ shared/
COPY --from=build /app/web/dist/ web/dist/
USER node
# Run Node.js directly so it receives SIGTERM. It listens on PORT, or 3000 by default.
EXPOSE 3000
CMD ["node", "api/server.ts"]
