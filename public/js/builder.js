/**
 * Interactive Dockerfile Studio / Builder v2.
 * Generates Dockerfile + .dockerignore + compose.yaml with layer size breakdown & custom app/port.
 */
(function () {
  'use strict';

  const STACKS = {
    node: { label: 'Node.js API', baseFull: 'node:22', baseSmall: 'node:22-alpine', port: 3000, sizeFull: 1120, sizeSmall: 142 },
    python: { label: 'Python FastAPI', baseFull: 'python:3.12', baseSmall: 'python:3.12-slim', port: 8000, sizeFull: 1020, sizeSmall: 165 },
    go: { label: 'Go Binary', baseFull: 'golang:1.23', baseSmall: 'alpine:3.20', port: 8080, sizeFull: 860, sizeSmall: 18 },
    react: { label: 'React + Nginx', baseFull: 'node:22', baseSmall: 'nginx:1.27-alpine', port: 80, sizeFull: 1180, sizeSmall: 46 },
  };

  function generate(opts) {
    const s = STACKS[opts.stack] || STACKS.node;
    const port = Number(opts.port) > 0 && Number(opts.port) < 65536 ? Number(opts.port) : s.port;
    const appName = (opts.appName || 'my-app').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 32) || 'my-app';
    const lines = [];
    let score = 40;
    let size = opts.minimal ? s.sizeSmall : s.sizeFull;

    if (opts.cacheMount) {
      lines.push('# syntax=docker/dockerfile:1.7');
      score += 8;
    }

    if (opts.multiStage) {
      score += 20;
      if (!opts.minimal) size = Math.round(size * 0.62);
      if (opts.stack === 'node') {
        lines.push(
          `# Stage 1: Build`,
          `FROM ${opts.minimal ? 'node:22-alpine' : 'node:22'} AS builder`,
          `WORKDIR /app`,
          `COPY package*.json ./`,
          opts.cacheMount ? `RUN --mount=type=cache,target=/root/.npm npm ci` : `RUN npm ci`,
          `COPY . .`,
          `RUN npm run build`,
          ``,
          `# Stage 2: Lean production runtime`,
          `FROM ${opts.minimal ? s.baseSmall : s.baseFull} AS runner`,
          `WORKDIR /app`,
          `ENV NODE_ENV=production PORT=${port}`,
          `COPY package*.json ./`,
          opts.cacheMount
            ? `RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev`
            : `RUN npm ci --omit=dev && npm cache clean --force`,
          `COPY --from=builder /app/dist ./dist`
        );
      } else if (opts.stack === 'python') {
        lines.push(
          `# Stage 1: Install wheels`,
          `FROM python:3.12-slim AS builder`,
          `WORKDIR /app`,
          `COPY requirements.txt ./`,
          opts.cacheMount
            ? `RUN --mount=type=cache,target=/root/.cache/pip pip install --prefix=/install -r requirements.txt`
            : `RUN pip install --no-cache-dir --prefix=/install -r requirements.txt`,
          ``,
          `# Stage 2: Lean runtime`,
          `FROM ${opts.minimal ? s.baseSmall : s.baseFull}`,
          `WORKDIR /app`,
          `COPY --from=builder /install /usr/local`,
          `COPY . .`
        );
      } else if (opts.stack === 'go') {
        lines.push(
          `# Stage 1: Compile static binary`,
          `FROM golang:1.23-alpine AS builder`,
          `WORKDIR /src`,
          `COPY go.mod go.sum ./`,
          opts.cacheMount ? `RUN --mount=type=cache,target=/go/pkg/mod go mod download` : `RUN go mod download`,
          `COPY . .`,
          `RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app .`,
          ``,
          `# Stage 2: Minimal runtime`,
          `FROM ${opts.minimal ? 'scratch' : 'alpine:3.20'}`,
          `COPY --from=builder /app /app`
        );
        if (opts.minimal) size = 11;
      } else {
        lines.push(
          `# Stage 1: Build static bundle`,
          `FROM node:22-alpine AS builder`,
          `WORKDIR /app`,
          `COPY package*.json ./`,
          opts.cacheMount ? `RUN --mount=type=cache,target=/root/.npm npm ci` : `RUN npm ci`,
          `COPY . .`,
          `RUN npm run build`,
          ``,
          `# Stage 2: Serve via Nginx`,
          `FROM ${opts.minimal ? s.baseSmall : 'nginx:1.27'}`,
          `COPY --from=builder /app/dist /usr/share/nginx/html`
        );
      }
    } else {
      lines.push(`FROM ${opts.minimal ? s.baseSmall : s.baseFull}`);
      if (opts.stack === 'node') {
        lines.push(`WORKDIR /app`, `COPY package*.json ./`, opts.cacheMount ? `RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev` : `RUN npm ci --omit=dev`, `COPY . .`);
      } else if (opts.stack === 'python') {
        lines.push(`WORKDIR /app`, `COPY requirements.txt ./`, opts.cacheMount ? `RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt` : `RUN pip install --no-cache-dir -r requirements.txt`, `COPY . .`);
      } else if (opts.stack === 'go') {
        lines.push(`WORKDIR /src`, `COPY . .`, `RUN go build -o /app .`);
      } else {
        lines.push(`COPY dist/ /usr/share/nginx/html/`);
      }
    }

    if (opts.minimal) score += 12;

    if (opts.nonRoot) {
      score += 14;
      if (opts.stack === 'node') lines.push(`USER node`);
      else if (opts.stack === 'go' && opts.minimal && opts.multiStage) lines.push(`USER 65532:65532`);
      else lines.push(`RUN addgroup -S app && adduser -S app -G app`, `USER app`);
    }

    lines.push(`EXPOSE ${port}`);

    if (opts.healthcheck && !(opts.stack === 'go' && opts.minimal && opts.multiStage)) {
      score += 6;
      const probe = opts.stack === 'node'
        ? `node -e "fetch('http://127.0.0.1:${port}/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"`
        : `wget -qO- http://127.0.0.1:${port}/ || exit 1`;
      lines.push(`HEALTHCHECK --interval=30s --timeout=3s --retries=3 \\\n  CMD ${probe}`);
    }

    if (opts.stack === 'node') lines.push(`CMD ["node", "${opts.multiStage ? 'dist/' : ''}server.js"]`);
    else if (opts.stack === 'python') lines.push(`CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "${port}"]`);
    else if (opts.stack === 'go') lines.push(`ENTRYPOINT ["/app"]`);
    else lines.push(`CMD ["nginx", "-g", "daemon off;"]`);

    const dockerignore = [
      '.git',
      '.github',
      'node_modules',
      '__pycache__',
      '*.pyc',
      '.env',
      '.env.*',
      '*.log',
      'coverage',
      'dist',
      'Dockerfile',
      'compose.yaml',
      '.dockerignore',
      'README.md',
    ].join('\n');

    const compose = [
      `services:`,
      `  ${appName}:`,
      `    build: .`,
      `    image: ${appName}:1.0.0`,
      `    container_name: ${appName}`,
      `    restart: unless-stopped`,
      `    init: true`,
      ...(opts.nonRoot ? [`    read_only: true`, `    tmpfs: [/tmp]`, `    cap_drop: [ALL]`, `    security_opt: ["no-new-privileges:true"]`] : []),
      `    ports:`,
      `      - "${port}:${port}"`,
      `    environment:`,
      `      PORT: "${port}"`,
      `    logging:`,
      `      driver: json-file`,
      `      options:`,
      `        max-size: "10m"`,
      `        max-file: "3"`,
      `    deploy:`,
      `      resources:`,
      `        limits:`,
      `          memory: 256M`,
      `          cpus: "1.0"`,
    ].join('\n');

    const savingsPct = Math.max(0, Math.round(((s.sizeFull - size) / s.sizeFull) * 100));
    const clampedScore = Math.min(100, score);

    return {
      code: lines.join('\n'),
      dockerignore,
      compose,
      appName,
      port,
      sizeMB: size,
      baselineMB: s.sizeFull,
      savingsPct,
      score: clampedScore,
      grade: clampedScore >= 92 ? 'A+' : clampedScore >= 80 ? 'A' : clampedScore >= 65 ? 'B' : 'C',
    };
  }

  window.DFABuilder = { STACKS, generate };
})();
