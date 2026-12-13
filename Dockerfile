FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
RUN ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci && mkdir -p apps/backend/node_modules
COPY apps/frontend apps/frontend
COPY desktop/build.cjs desktop/build.cjs
RUN npm run desktop:prepare && npm prune --omit=dev

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/backend/node_modules ./apps/backend/node_modules
COPY --from=build /app/apps/frontend/dist ./apps/frontend/dist
COPY package.json package-lock.json ./
COPY apps/backend apps/backend
ENV PORT=3000 RESULTS_DIR=/data/resultados TRUST_PROXY=1
EXPOSE 3000
CMD ["npm", "run", "start:cloud"]
