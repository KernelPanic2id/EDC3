# syntax=docker/dockerfile:1

# ---- Stage 1: build ----------------------------------------------------
# Installs all dependencies (incl. devDependencies) and compiles TypeScript
# into JavaScript (dist/), matching the same "npm run build" used locally.
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- Stage 2: production -------------------------------------------------
# Minimal runtime image: only production dependencies + compiled output.
FROM node:20-alpine AS production

LABEL Name="jaydee-kanban-api" \
      Version="1.0.0" \
      maintainer="Raphael Taibi <raphael.taibi@epitech.eu>" \
      description="Jaydee Kanban - API Node.js/Express/MongoDB (image de production)"

ENV NODE_ENV=production
WORKDIR /app

# Run as a non-root user for defense in depth.
RUN addgroup -S nodejs && adduser -S nodejs -G nodejs

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist

USER nodejs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:'+(process.env.PORT||3000)+'/health', r => process.exit(r.statusCode===200?0:1)).on('error', () => process.exit(1))"

# Launch the compiled server (npm start -> node dist/main.js)
CMD ["npm", "start"]
