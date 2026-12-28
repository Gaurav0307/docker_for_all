# syntax=docker/dockerfile:1.7
# Docker for All — Hardened production image (zero runtime dependencies)

FROM node:22-alpine AS base
WORKDIR /app

# Create predictable runtime stage with minimal footprint
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0

# Copy only runtime source files (no tests, scripts, or dotfiles)
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node data ./data
COPY --chown=node:node public ./public

# Drop root privileges — built-in non-root user (uid 1000)
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

# Exec form ensures SIGTERM triggers graceful Node.js shutdown
CMD ["node", "server.js"]
