/**
 * End-to-End Docker Capstone Projects (Beginner → Production VPS).
 */
'use strict';

module.exports = {
  title: 'Hands-On Capstone Projects',
  subtitle: 'Apply everything you learned by building real, production-ready containerized systems step by step.',
  projects: [
    {
      id: 'static-portfolio-nginx',
      title: 'Containerize a Static Portfolio with Nginx (< 50 MB)',
      level: 'Beginner',
      color: '#0ea5e9',
      duration: '25 min',
      xp: 250,
      summary: 'Build a tiny, hardened Nginx image serving a static React/HTML site with gzip, SPA fallback routing, and non-root execution.',
      stack: ['Node.js 22', 'Nginx 1.27 Alpine', 'Multi-Stage'],
      steps: [
        {
          title: 'Create a custom Nginx config with SPA fallback',
          desc: 'Ensure client-side routes resolve cleanly to index.html and static assets carry long cache headers.',
          codeTitle: 'nginx.conf',
          codeLang: 'text',
          code: `server {
  listen 8080;
  root /usr/share/nginx/html;
  index index.html;

  gzip on;
  gzip_types text/css application/javascript image/svg+xml;

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
        },
        {
          title: 'Write a multi-stage Dockerfile using unprivileged Nginx',
          desc: 'Build assets in Node, then copy strictly dist/ into nginxinc/nginx-unprivileged on port 8080.',
          codeTitle: 'Dockerfile',
          codeLang: 'dockerfile',
          code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]`,
        },
        {
          title: 'Build, verify size, and run hardened',
          desc: 'Confirm the final image stays under 50 MB and launch with an immutable read-only filesystem.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker build -t portfolio:1.0 .
docker images portfolio:1.0
docker run -d --name portfolio -p 8080:8080 \\
  --read-only --tmpfs /tmp --tmpfs /var/cache/nginx \\
  --cap-drop=ALL portfolio:1.0`,
        },
      ],
    },
    {
      id: 'fullstack-compose-stack',
      title: 'Full-Stack Node.js + Postgres + Redis Stack',
      level: 'Intermediate',
      color: '#f59e0b',
      duration: '45 min',
      xp: 350,
      summary: 'Orchestrate a real 3-tier web app with Compose Watch, named persistent volumes, isolated internal DNS networking, and health-gated startup.',
      stack: ['Node.js API', 'PostgreSQL 16', 'Redis 7', 'Docker Compose'],
      steps: [
        {
          title: 'Create a .env file for local secrets',
          desc: 'Keep credentials out of Git and compose.yaml; provide a committed .env.example template for teammates.',
          codeTitle: '.env.example',
          codeLang: 'text',
          code: `POSTGRES_USER=app
POSTGRES_PASSWORD=change-me-locally
POSTGRES_DB=appdb
API_PORT=3000`,
        },
        {
          title: 'Define the 3-tier stack in compose.yaml',
          desc: 'Only the API exposes a host port; Postgres and Redis remain strictly on the internal backend network.',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  api:
    build: .
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      DATABASE_URL: postgres://\${POSTGRES_USER}:\${POSTGRES_PASSWORD}@db:5432/\${POSTGRES_DB}
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_healthy
    develop:
      watch:
        - action: sync
          path: ./src
          target: /app/src
        - action: rebuild
          path: package.json
    networks: [backend]

  db:
    image: postgres:16-alpine
    env_file: .env
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER} -d \${POSTGRES_DB}"]
      interval: 5s
      timeout: 3s
      retries: 5
    networks: [backend]

  cache:
    image: redis:7-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5
    networks: [backend]

volumes:
  pgdata:

networks:
  backend:`,
        },
        {
          title: 'Launch, verify health, and exercise persistence',
          desc: 'Confirm the API survives container restarts without losing database records.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker compose up -d --build
docker compose ps
docker compose logs -f api
docker compose down # pgdata volume stays safe!`,
        },
      ],
    },
    {
      id: 'vps-production-caddy',
      title: 'Zero-Downtime VPS Production Deployment with HTTPS',
      level: 'Advanced',
      color: '#8b5cf6',
      duration: '60 min',
      xp: 450,
      summary: 'Deploy hardened multi-arch images from GHCR behind Caddy automatic TLS with log rotation, resource caps, and automated rollbacks.',
      stack: ['Caddy 2', 'GHCR', 'GitHub Actions', 'BuildKit'],
      steps: [
        {
          title: 'Configure Caddy as an automatic HTTPS reverse proxy',
          desc: 'Caddy provisions and renews Let’s Encrypt TLS certificates automatically with zero cron jobs.',
          codeTitle: 'Caddyfile',
          codeLang: 'text',
          code: `app.example.com {
  encode zstd gzip
  reverse_proxy api:3000 {
    health_uri /api/health
    health_interval 15s
  }
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains"
    X-Content-Type-Options "nosniff"
  }
}`,
        },
        {
          title: 'Create the production Compose manifest pinned by SHA',
          desc: 'Pin immutable commit SHA tags so rolling back to yesterday’s release is a single env var change.',
          codeTitle: 'compose.prod.yaml',
          codeLang: 'yaml',
          code: `services:
  proxy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    networks: [web]

  api:
    image: ghcr.io/your-org/app:\${APP_TAG:?Set immutable sha tag}
    restart: unless-stopped
    init: true
    read_only: true
    tmpfs: [/tmp]
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: "1.0"
    networks: [web]

volumes:
  caddy_data:
  caddy_config:

networks:
  web:`,
        },
        {
          title: 'Roll out & rollback atomically',
          desc: 'Pull the new immutable tag, recreate cleanly, and verify healthchecks pass.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `APP_TAG=sha-9f4c2ab docker compose -f compose.prod.yaml pull
APP_TAG=sha-9f4c2ab docker compose -f compose.prod.yaml up -d --remove-orphans
docker compose -f compose.prod.yaml ps

# Instant rollback if smoke tests fail:
# APP_TAG=sha-previous docker compose -f compose.prod.yaml up -d`,
        },
      ],
    },
  ],
};
