/**
 * Track 2: Intermediate — Real-World Workflows (10 deeply explained, zero-confusion lessons).
 * Every lesson includes Plain English analogy, Key Terms, line-by-line Breakdowns, Pro Tip & Do's/Don'ts.
 */
'use strict';

module.exports = {
  id: 'intermediate',
  title: 'Intermediate',
  subtitle: 'Real-World Workflows',
  description: 'Go beyond single containers. Persist databases safely, design private networks, run full stacks with Compose, serve HTTPS with reverse proxies, and shrink images dramatically.',
  color: '#f59e0b',
  badge: 'Track 02 · Intermediate',
  estimatedHours: '6.5 hrs',
  commonMistakes: [
    { title: 'Using COPY . . before RUN npm ci', fix: 'Copy `package*.json` first and install deps so normal source edits stay cached.' },
    { title: 'Assuming depends_on waits for database readiness', fix: 'Pair `depends_on` with a `healthcheck` and `condition: service_healthy`.' },
    { title: 'Using the default bridge network for multi-container apps', fix: 'Create a user-defined bridge network for built-in DNS resolution by container name.' },
    { title: 'Exposing database ports directly to the public internet', fix: 'Put Postgres/Redis strictly on an internal Docker network behind your API.' },
  ],
  interviewQuestions: [
    { q: 'When should you pick a named volume vs a bind mount?', a: 'Use named volumes for persistent Docker-managed state (databases, uploads). Use bind mounts for local development hot-reload or injecting host config files.' },
    { q: 'How do multi-stage builds improve both security and speed?', a: 'They leave compilers, package caches, and devDependencies behind in the builder stage — shrinking final images drastically and cutting CVE attack surface.' },
    { q: 'How does Caddy or Nginx simplify multi-service hosting on one VPS?', a: 'It acts as a single HTTPS entry point on ports 80/443, terminating TLS and routing traffic by hostname/path over internal Docker DNS to private app containers.' },
  ],
  lessons: [
    {
      slug: 'volumes-and-storage',
      title: 'Volumes, Bind Mounts & Storage',
      summary: 'Stop losing database data when containers restart — understand named volumes, bind mounts, tmpfs, and backups clearly.',
      duration: '13 min',
      difficulty: 'Intermediate',
      xp: 170,
      tags: ['volumes', 'bind-mount', 'tmpfs', 'persistence', 'backup'],
      diagram: 'storage-types',
      plainEnglish: 'Remember: a container is **disposable**. If you run a PostgreSQL database inside a container and delete the container to upgrade from Postgres 15 to 16, **every user account and order disappears with it!** A **Volume** solves this like plugging an external hard drive into your laptop — you can throw away the old laptop (container), plug the drive into a brand-new one, and every single file is still right there.',
      keyTerms: ['volume', 'bind-mount', 'tmpfs', 'ephemeral'],
      objectives: [
        'Know instantly whether to pick a **Named Volume**, **Bind Mount**, or **tmpfs**',
        'Attach a persistent volume to PostgreSQL using the explicit `--mount` flag',
        'Back up any named volume into a `.tar.gz` file in one simple command',
      ],
      sections: [
        {
          heading: 'Which Storage Type Should You Choose?',
          body: 'Docker gives you three ways to attach storage to a container. Use this cheat table whenever you are unsure:',
          table: {
            headers: ['Type', 'Where Files Live', 'Survives `docker rm`?', 'Use It When…'],
            rows: [
              ['Named Volume', 'Managed safely inside Docker’s own folder', 'Yes ✅', 'Running databases (Postgres, Redis, MySQL) or storing uploaded files'],
              ['Bind Mount', 'An exact folder you pick on your computer', 'Yes ✅', 'Editing code live during dev or passing a config file like `nginx.conf`'],
              ['tmpfs Mount', 'Host RAM (memory) only — never hits disk', 'No ❌', 'Storing sensitive short-lived tokens or super-fast temporary caches'],
            ],
          },
        },
        {
          heading: 'Persisting & Backing Up PostgreSQL',
          body: 'In Postgres, database tables live inside `/var/lib/postgresql/data`. Connecting a named volume (`pgdata`) to that exact folder keeps your data safe forever — even when upgrading images.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=secret \\
  --mount type=volume,source=pgdata,target=/var/lib/postgresql/data \\
  postgres:16-alpine
docker run --rm -v pgdata:/data:ro -v "$(pwd)":/backup alpine \\
  tar czf /backup/pgdata-backup.tar.gz -C /data .`,
          tryCmd: 'docker volume create pgdata',
          breakdown: [
            { token: 'docker volume create pgdata', meaning: 'Creates a named volume called `pgdata` managed by Docker.' },
            { token: '--mount type=volume,source=pgdata,target=...', meaning: 'Explicit, readable way to mount `pgdata` into Postgres’s data folder. Safer than `-v` because it fails loudly if you make a typo!' },
            { token: '-v pgdata:/data:ro', meaning: 'Mounts `pgdata` into a temporary Alpine backup container as **read-only (`:ro`)** so the backup can never accidentally alter your database.' },
            { token: 'tar czf /backup/pgdata-backup.tar.gz -C /data .', meaning: 'Compresses (`c` = create, `z` = gzip, `f` = file) every file inside `/data` into `pgdata-backup.tar.gz` in your current laptop folder (`$(pwd)`).' },
          ],
        },
        {
          heading: 'Mounting a Read-Only Config File (Bind Mount)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -d --name web -p 8080:80 \\
  --mount type=bind,source="$(pwd)/nginx.conf",target=/etc/nginx/nginx.conf,readonly \\
  nginx:1.27-alpine`,
          breakdown: [
            { token: 'type=bind', meaning: 'Links a specific file/folder on your host (`nginx.conf`) directly into the container.' },
            { token: 'readonly', meaning: 'Prevents the container from overwriting your config file — great security habit.' },
          ],
        },
      ],
      proTip: 'In real scripts and team docs, prefer **`--mount`** over `-v`: with `-v`, a typo in a host path silently creates an empty folder; with `--mount`, Docker immediately alerts you.',
      dosAndDonts: {
        dos: [
          'Use **named volumes** for every database and persistent upload folder',
          'Mount config files read-only (`readonly` or `:ro`) whenever the app only needs to read them',
          'Actually test restoring a backup once so you trust it before a real emergency',
        ],
        donts: [
          'Do not put Postgres data inside a bind mount on Mac/Windows (slow and prone to file-locking bugs)',
          'Do not bind-mount your laptop folder directly over `/app/node_modules` without excluding it',
          'Do not run `docker volume prune` casually if you have stopped databases you still need',
        ],
      },
      realWorldCheck: [
        'Write a file into a named volume: `docker run --rm -v testvol:/data alpine sh -c "echo saved > /data/note.txt"`.',
        'Start a **brand-new** container reading `-v testvol:/data` (`cat /data/note.txt`), confirm it survived, then run `docker volume rm testvol`.',
      ],
      miniQuiz: {
        question: 'Which mount type is ideal for sensitive short-lived files that must NEVER touch disk?',
        options: ['Named volume', 'Bind mount', 'tmpfs mount'],
        answer: 2,
        explanation: '`tmpfs` lives strictly in host memory and disappears automatically when the container stops.',
      },
    },
    {
      slug: 'docker-networking',
      title: 'Docker Networking Deep Dive',
      summary: 'Learn how containers find and talk to each other cleanly by name (`db:5432`) without exposing databases to the internet.',
      duration: '12 min',
      difficulty: 'Intermediate',
      xp: 170,
      tags: ['network', 'bridge', 'dns', 'isolation'],
      diagram: 'network-dns',
      plainEnglish: 'Imagine two coworkers (`api` and `db`) working in an office. On Docker’s **old default bridge network**, they can only call each other by memorizing changing desk extension numbers (`172.17.0.2`). When you create your own **user-defined bridge network**, Docker installs a smart office phonebook (**Embedded DNS**). Now `api` simply dials **`db:5432`** by name — even if `db` restarts and changes IP!',
      keyTerms: ['bridge-network', 'dns', 'port-mapping'],
      objectives: [
        'Create an isolated user-defined bridge network so containers resolve each other by name',
        'Keep databases and Redis completely hidden from the public internet',
        'Pick correctly between `bridge`, `host`, `none`, and `overlay` network drivers',
      ],
      sections: [
        {
          heading: 'Connecting API + Redis Securely (Zero Public DB Ports)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker network create app-net
docker run -d --name cache --network app-net redis:7-alpine
docker run -d --name api --network app-net -p 3000:3000 \\
  -e REDIS_URL=redis://cache:6379 my-node-app:1.0
docker network inspect app-net`,
          tryCmd: 'docker network create app-net',
          breakdown: [
            { token: 'docker network create app-net', meaning: 'Creates a private virtual network switch named `app-net` with **built-in DNS**.' },
            { token: '--network app-net (on cache)', meaning: 'Plugs Redis into `app-net`. Notice there is **NO `-p` flag** — Redis is unreachable from the outside internet, yet `api` can reach it!' },
            { token: 'REDIS_URL=redis://cache:6379', meaning: 'Because both containers share `app-net`, the container name **`cache`** automatically resolves to Redis’s IP address!' },
            { token: 'docker network inspect app-net', meaning: 'Displays the subnet, gateway IP, and every container currently plugged into `app-net`.' },
          ],
        },
        {
          heading: 'The 4 Network Drivers Explained Simply',
          table: {
            headers: ['Driver', 'How It Works', 'When to Use It'],
            rows: [
              ['bridge', 'Private virtual switch with automatic DNS', '95% of apps — single-server setups & Docker Compose'],
              ['host', 'Container drops its network wall & shares the host’s directly (Linux only)', 'Rare ultra-low-latency monitoring or network tools'],
              ['none', 'No network card at all — totally offline', 'Air-gapped jobs running untrusted code safely'],
              ['overlay', 'Encrypted tunnel spanning multiple physical servers', 'Docker Swarm multi-server clusters'],
            ],
          },
        },
      ],
      proTip: 'In production Compose files, mark your database network **`internal: true`**. That stops `db` and `cache` from even making *outbound* internet requests if they are ever compromised!',
      dosAndDonts: {
        dos: [
          'Put related services (`api`, `db`, `cache`) on their own user-defined bridge network',
          'Refer to sibling containers by **name** (`postgres://db:5432`), never by IP address',
          'Publish `-p` ports **only** on your public front door (API or reverse proxy)',
        ],
        donts: [
          'Do not expose Postgres (`5432`), MySQL (`3306`), or Redis (`6379`) publicly in production',
          'Do not use the ancient `--link` flag — user-defined networks replaced it years ago',
          'Do not turn on `network_mode: host` just to avoid writing `-p` port mappings',
        ],
      },
      realWorldCheck: [
        'Create `app-net`, run `nginx:alpine` named `hello-web` on it, then test DNS from Alpine: `docker run --rm --network app-net alpine wget -qO- http://hello-web`.',
        'Inspect `docker network inspect app-net` to see the private IP Docker assigned, then clean up container + network.',
      ],
      miniQuiz: {
        question: 'How does container `api` reach container `db` on a user-defined bridge network named `app-net`?',
        options: ['Using the hardcoded host public IP', 'Using the hostname `db` via Docker embedded DNS', 'Through manually edited `/etc/hosts`'],
        answer: 1,
        explanation: 'Every user-defined bridge network runs an embedded DNS server translating container/service names into live internal IPs.',
      },
    },
    {
      slug: 'docker-compose',
      title: 'Docker Compose & Multi-Container Apps',
      summary: 'Stop typing 5 long `docker run` commands — define your entire app, DB, cache, volumes, and healthchecks in one clean YAML file.',
      duration: '15 min',
      difficulty: 'Intermediate',
      xp: 200,
      tags: ['compose', 'yaml', 'postgres', 'redis', 'healthcheck'],
      plainEnglish: 'Running a real app (Node API + Postgres + Redis) manually with `docker run` means memorizing 3 giant commands in the right order. **Docker Compose** lets you write that entire setup down once in a simple blueprint file named **`compose.yaml`**. Then **one single command** (`docker compose up -d`) creates the network, creates the volume, builds your API, waits until Postgres is actually healthy, and starts everything together!',
      keyTerms: ['healthcheck', 'volume', 'bridge-network', 'dns', 'env-var'],
      objectives: [
        'Read and write every section of a modern `compose.yaml` file (`services`, `volumes`, `networks`)',
        'Understand why plain `depends_on` is NOT enough for databases (and how `service_healthy` fixes it)',
        'Launch, inspect, exec into, and stop full stacks cleanly',
      ],
      sections: [
        {
          heading: 'Every Line of a Real 3-Tier `compose.yaml` Explained',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${POSTGRES_PASSWORD:?Set password}@db:5432/appdb
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_healthy
    restart: unless-stopped
    networks: [backend]

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?Set password}
      POSTGRES_DB: appdb
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app} -d appdb"]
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
  backend:
    internal: true`,
          breakdown: [
            { token: 'services:', meaning: 'Lists every container in your app (`api`, `db`, `cache`). Each service name automatically becomes its DNS hostname!' },
            { token: 'build: .', meaning: 'Tells Compose to build the `api` image from the `Dockerfile` in this current folder.' },
            { token: '${POSTGRES_USER:-app}', meaning: 'Reads `POSTGRES_USER` from `.env` or falls back to `app` if unset (`:-` means default value).' },
            { token: '${POSTGRES_PASSWORD:?Set password}', meaning: 'Stops immediately with a clear error message if you forgot to set `POSTGRES_PASSWORD` (`:?` means required!).' },
            { token: 'condition: service_healthy', meaning: 'Waits until Postgres actually passes `pg_isready` — NOT just until the container started booting!' },
            { token: 'restart: unless-stopped', meaning: 'Auto-restarts the API if it crashes or if the server reboots, unless you manually stopped it.' },
            { token: 'volumes: pgdata:', meaning: 'Declares a persistent named volume so Postgres records survive `docker compose down`.' },
            { token: 'networks: backend: internal: true', meaning: 'Keeps database & cache completely isolated with zero outbound internet access.' },
          ],
        },
        {
          heading: 'Everyday Compose Commands',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker compose up -d --build
docker compose ps
docker compose exec db psql -U app -d appdb
docker compose config
docker compose down`,
          tryCmd: 'docker compose up -d',
          breakdown: [
            { token: 'up -d --build', meaning: 'Rebuilds local images (`--build`) and launches all services in the background (`-d`).' },
            { token: 'ps', meaning: 'Shows status, health (`healthy` / `starting`), and published ports for this stack.' },
            { token: 'exec db psql ...', meaning: 'Opens Postgres’s SQL prompt inside the running `db` service — notice you use the service name, not the full container ID!' },
            { token: 'config', meaning: 'Validates your YAML and shows the final merged config (with `.env` variables filled in).' },
            { token: 'down', meaning: 'Stops and removes containers + network while keeping your `pgdata` volume **safe**.' },
          ],
        },
      ],
      proTip: 'Note there is **no `version: "3.8"` line** at the top of modern `compose.yaml` files — the Compose Spec made it obsolete and Compose prints a warning if you keep it.',
      dosAndDonts: {
        dos: [
          'Name your file `compose.yaml` (modern standard) and omit the old `version:` line',
          'Always pair `depends_on` with `healthcheck` + `condition: service_healthy` for databases',
          'Use `${VAR:?message}` for required secrets so stacks never boot half-configured',
        ],
        donts: [
          'Do not run `docker compose down -v` in production — `-v` **permanently wipes** named volumes!',
          'Do not use YAML indentation with Tabs — YAML strictly allows **spaces only** (2 spaces per level)',
          'Do not hardcode real passwords inside committed `compose.yaml` files',
        ],
      },
      realWorldCheck: [
        'Save a `compose.yaml` locally and run `docker compose config --quiet` to catch indentation or missing env-var errors instantly.',
        'Run `docker compose up -d && docker compose ps` and confirm `db` transitions from `starting` to **`healthy`**.',
      ],
      miniQuiz: {
        question: 'Does `docker compose down` (without `-v`) delete named volumes like `pgdata`?',
        options: ['Yes, always', 'No — named volumes are preserved unless you pass `-v`', 'Only if the database is empty'],
        answer: 1,
        explanation: 'Docker protects persistent volumes by default. You must explicitly pass `-v` to delete named volumes.',
      },
    },
    {
      slug: 'compose-profiles-watch-env',
      title: 'Compose Profiles, Overrides & Watch Mode',
      summary: 'Organize dev vs. prod cleanly using overrides, optional tool profiles, and automatic live syncing with `compose watch`.',
      duration: '11 min',
      difficulty: 'Intermediate',
      xp: 180,
      tags: ['compose', 'profiles', 'override', 'watch'],
      plainEnglish: 'Your laptop setup wants extras (live code reload, a local database viewer like pgAdmin). Production does **not** want those extras. Instead of copy-pasting two giant drifting YAML files, Compose lets you put **shared basics** in `compose.yaml`, **dev-only extras** in `compose.override.yaml` (loaded automatically on your laptop!), and **optional tools** behind a switch called **`profiles`**.',
      keyTerms: ['bind-mount', 'env-var'],
      objectives: [
        'Use `compose.override.yaml` without polluting your production config',
        'Hide optional services (like `pgAdmin`) behind `profiles: ["tools"]`',
        'Sync source edits live without manual restarts using `docker compose watch`',
      ],
      sections: [
        {
          heading: 'Optional Tools & Live Sync (`profiles` + `watch`)',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  api:
    build: .
    develop:
      watch:
        - action: sync
          path: ./src
          target: /app/src
          ignore: [node_modules/]
        - action: rebuild
          path: package.json

  pgadmin:
    image: dpage/pgadmin4:8
    profiles: ["tools"]
    ports: ["127.0.0.1:5050:80"]
    environment:
      PGADMIN_DEFAULT_EMAIL: dev@local.test
      PGADMIN_DEFAULT_PASSWORD: dev`,
          breakdown: [
            { token: 'action: sync', meaning: 'Copies changed files from `./src` straight into `/app/src` inside the running container instantaneously — no full rebuild!' },
            { token: 'action: rebuild', meaning: 'If `package.json` changes, automatically rebuilds the image and restarts the container cleanly.' },
            { token: 'profiles: ["tools"]', meaning: '`pgadmin` stays turned OFF during normal `docker compose up`. Run `docker compose --profile tools up -d` whenever you want it!' },
          ],
        },
        {
          heading: 'Loading Explicit Prod Files',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker compose -f compose.yaml -f compose.prod.yaml up -d`,
          breakdown: [
            { token: '-f compose.yaml -f compose.prod.yaml', meaning: 'When you explicitly pass `-f`, Compose skips `compose.override.yaml` automatically — guaranteeing dev mounts never leak into production!' },
          ],
        },
      ],
      proTip: 'Use **YAML anchors** (`x-logging: &default-logging`) at the top of `compose.yaml` to share identical log rotation and restart blocks across many services in one line (`<<: *default-logging`).',
      dosAndDonts: {
        dos: [
          'Keep shared architecture in `compose.yaml` and dev convenience ports in `compose.override.yaml`',
          'Pass explicit `-f compose.yaml -f compose.prod.yaml` in every production deploy script',
          'Add `ignore: [node_modules/]` inside `watch` sync rules for speed',
        ],
        donts: [
          'Do not copy-paste 3 separate diverging Compose files for dev, staging, and prod',
          'Do not leave admin UIs like `pgAdmin` enabled by default without a profile or auth',
          'Do not forget `compose.override.yaml` is merged automatically when running plain `docker compose up`',
        ],
      },
      miniQuiz: {
        question: 'When you run plain `docker compose up`, which extra file does Compose automatically merge if present?',
        options: ['compose.prod.yaml', 'compose.override.yaml', 'compose.backup.yaml'],
        answer: 1,
        explanation: 'Compose automatically loads and merges `compose.override.yaml` on top of `compose.yaml` for effortless local development.',
      },
    },
    {
      slug: 'reverse-proxy-nginx-caddy',
      title: 'Reverse Proxies with Nginx & Caddy',
      summary: 'Host multiple apps under one server with automatic HTTPS (TLS) while keeping every app container safely private.',
      duration: '12 min',
      difficulty: 'Intermediate',
      xp: 190,
      tags: ['caddy', 'nginx', 'https', 'tls', 'reverse-proxy'],
      plainEnglish: 'Without a **reverse proxy**, every app wants its own awkward port (`my-site.com:3000`, `my-site.com:8080`) with **no padlock (HTTPS)**. A reverse proxy sits at the front door (ports `80` and `443`) like a smart receptionist: it encrypts traffic with HTTPS, reads which web address the visitor asked for (`api.example.com` vs `app.example.com`), and quietly passes the request to the right private container over Docker DNS.',
      keyTerms: ['reverse-proxy', 'tls', 'dns', 'volume'],
      objectives: [
        'Explain why every production VPS puts Caddy or Nginx in front of app containers',
        'Set up automatic free Let’s Encrypt HTTPS certificates with Caddy in 8 lines',
        'Understand forwarding headers (`X-Forwarded-For`, `X-Forwarded-Proto`) in Nginx',
      ],
      sections: [
        {
          heading: 'Caddy — Easiest Automatic HTTPS',
          codeTitle: 'Caddyfile',
          codeLang: 'text',
          code: `api.example.com {
  encode zstd gzip
  reverse_proxy api:3000 {
    health_uri /api/health
    health_interval 15s
  }
}

app.example.com {
  encode zstd gzip
  reverse_proxy frontend:8080
}`,
          breakdown: [
            { token: 'api.example.com { ... }', meaning: 'Caddy automatically asks Let’s Encrypt for a free valid HTTPS certificate for this domain and renews it forever — zero manual cron jobs!' },
            { token: 'encode zstd gzip', meaning: 'Compresses HTML/JSON/CSS responses before sending them so your site loads dramatically faster.' },
            { token: 'reverse_proxy api:3000', meaning: 'Forwards decrypted traffic over Docker’s private network directly to container `api` on port `3000`.' },
            { token: 'health_uri /api/health', meaning: 'Checks that `api` is healthy before routing real user traffic to it.' },
          ],
        },
        {
          heading: 'Nginx Reverse Proxy (Forwarding Headers Explained)',
          body: 'Because Nginx opens a *new* internal connection to your app, your app would think every visitor came from Nginx’s IP over plain HTTP unless you forward these four headers:',
          codeTitle: 'nginx.conf',
          codeLang: 'text',
          code: `server {
  listen 80;
  server_name api.example.com;

  location / {
    proxy_pass http://api:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}`,
          breakdown: [
            { token: 'Host $host', meaning: 'Tells your app the real domain name (`api.example.com`) the user typed.' },
            { token: 'X-Real-IP / X-Forwarded-For', meaning: 'Passes the visitor’s real IP address so logging and rate limiting work properly.' },
            { token: 'X-Forwarded-Proto $scheme', meaning: 'Tells your app whether the original visitor connected via `https` or `http` (crucial for secure cookies!).' },
          ],
        },
      ],
      proTip: 'In Nginx running inside Docker, add `resolver 127.0.0.11 valid=10s;` so Nginx automatically re-checks Docker DNS if your `api` container restarts with a new internal IP.',
      dosAndDonts: {
        dos: [
          'Persist Caddy’s `/data` and `/config` in named volumes so TLS certificates survive container updates',
          'Publish only ports `80` and `443` publicly — keep app containers strictly internal',
          'Forward `X-Forwarded-Proto` so apps know incoming requests are encrypted HTTPS',
        ],
        donts: [
          'Do not delete Caddy’s `/data` volume repeatedly — Let’s Encrypt enforces weekly certificate rate limits',
          'Do not expose `3000` or `8000` directly to the internet alongside your proxy',
          'Do not forget `Upgrade` / `Connection` headers in Nginx if your app uses WebSockets',
        ],
      },
      realWorldCheck: [
        'Test any Nginx config syntax before restarting with `docker exec <nginx> nginx -t`.',
        'Verify forwarding headers reach your app by checking `curl -I http://localhost` or logging `req.headers` on a test route.',
      ],
      miniQuiz: {
        question: 'Why must you mount a persistent named volume at `/data` for Caddy inside Docker?',
        options: ['To store Node.js dependencies', 'To persist issued TLS certificates and avoid Let’s Encrypt rate limits', 'To cache DNS queries forever'],
        answer: 1,
        explanation: 'Without persisting `/data`, every container recreation asks for new certificates and risks hitting Let’s Encrypt rate limits.',
      },
    },
    {
      slug: 'layer-caching-optimization',
      title: 'Layer Caching & Build Optimization',
      summary: 'Stop waiting 3 minutes on every tiny edit — understand exactly how cache invalidation works and how to pick the smallest base image.',
      duration: '11 min',
      difficulty: 'Intermediate',
      xp: 170,
      tags: ['cache', 'performance', 'alpine', 'slim', 'size'],
      plainEnglish: 'Think of building a Docker image like painting **7 stacked floors of a building**. If you knock down and rebuild Floor 3, you also have to rebuild Floors 4, 5, 6, and 7 above it! So always put **rarely changing steps** (installing Node, installing packages) on the *bottom floors*, and **constantly changing code** on the *top floor* — rebuilds drop from 2 minutes to 1 second!',
      keyTerms: ['layer', 'alpine-glibc', 'build-context'],
      objectives: [
        'Explain why one modified line invalidates every instruction **after** it',
        'Chain package install + cleanup inside a single `RUN` layer',
        'Pick wisely between full, `-slim`, `-alpine`, and `distroless` base images',
      ],
      sections: [
        {
          heading: 'Slow Order vs. Fast Order (Side-by-Side)',
          codeTitle: 'Dockerfile',
          codeLang: 'dockerfile',
          code: `# ❌ SLOW: Any 1-character code edit breaks COPY . ., forcing npm ci to re-run!
COPY . .
RUN npm ci

# ✅ FAST: npm ci stays CACHED unless package*.json actually changes!
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .`,
          breakdown: [
            { token: 'COPY package*.json ./', meaning: 'Only changes when you add or upgrade a dependency (rare!).' },
            { token: 'RUN npm ci --omit=dev', meaning: 'Stays **green / CACHED** 95% of the time, saving 20–90 seconds on every build.' },
            { token: 'COPY . . (placed LAST)', meaning: 'Changes every single time you edit code — and only rebuilds this tiny 1-second top layer!' },
          ],
        },
        {
          heading: 'Choosing the Right Base Image (Node.js Example)',
          body: 'Not all base images are equal. **Alpine** uses a tiny system library called `musl` (~5 MB). **Slim** is trimmed Debian using standard `glibc` (slightly bigger, fewer surprises with native C/C++ packages).',
          table: {
            headers: ['Base Image', 'Approx Size', 'Plain-English Trade-Off'],
            rows: [
              ['node:22', '~1.1 GB', 'Full toolbox (compilers, git, curl). Great **only** inside a builder stage.'],
              ['node:22-slim', '~220 MB', 'Trimmed Debian (`glibc`). Safest choice if native addons fail on Alpine.'],
              ['node:22-alpine', '~135 MB', 'Tiny `musl` Linux. Best everyday default for most web apps!'],
              ['distroless/nodejs22', '~120 MB', 'Zero shell/package manager. Hardest for attackers to exploit.'],
            ],
          },
          callout: {
            type: 'warning',
            title: 'Why apt-get cleanup MUST be in the same RUN step',
            text: 'If you run `RUN apt-get install curl` on line 3 and `RUN rm -rf /var/lib/apt/lists/*` on line 4, those deleted bytes are **still stored inside line 3’s layer**! Always chain them with `&&` on one `RUN` instruction.',
          },
        },
      ],
      proTip: 'Open our **Layer Cache Visualizer** inside Studio (`/builder`) and click any layer to watch downstream layers flip from `CACHED` to `REBUILD` live — seeing it once makes it stick forever!',
      dosAndDonts: {
        dos: [
          'Always pass `--no-install-recommends` with `apt-get` and `--no-cache` with `apk`',
          'Order Dockerfile lines from **rarely changing** (top) to **frequently changing** (bottom)',
          'Check sizes before and after with `docker images`',
        ],
        donts: [
          'Do not delete temporary caches in a **separate** `RUN` line — the old layer still keeps the bytes',
          'Do not force Alpine if a Python ML/C++ library has no `musl` wheels — use `-slim` instead',
          'Do not run `COPY . .` before installing dependencies',
        ],
      },
      miniQuiz: {
        question: 'Why should `rm -rf /var/lib/apt/lists/*` run in the SAME `RUN` step as `apt-get install`?',
        options: ['Otherwise Docker throws a syntax error', 'Files deleted in a later RUN layer still occupy disk space in the earlier layer', 'It runs faster on macOS'],
        answer: 1,
        explanation: 'Image layers are immutable and stacked. Deleting files in a later `RUN` only hides them — the bytes remain in the earlier layer.',
      },
    },
    {
      slug: 'multi-stage-builds',
      title: 'Multi-Stage Builds',
      summary: 'Compile with heavy SDKs in Stage 1, then copy strictly the finished app into a tiny, super-safe Stage 2 image.',
      duration: '12 min',
      difficulty: 'Intermediate',
      xp: 190,
      tags: ['multi-stage', 'typescript', 'go', 'distroless', 'scratch'],
      diagram: 'multistage-build',
      plainEnglish: 'When you build a wooden dining table, you bring out saws, drills, sandpaper, and sawdust — **but you don’t carry the entire workshop into your dining room!** A **multi-stage Dockerfile** uses one `FROM` ("the workshop") to compile TypeScript or Go, then starts a fresh second `FROM` ("your clean dining room") and copies **only** the finished table across. Your final image shrinks by up to **95%**!',
      keyTerms: ['multistage', 'layer', 'non-root', 'cve'],
      objectives: [
        'Write two named stages (`FROM ... AS builder` and `AS runner`)',
        'Copy strictly compiled artifacts across with `COPY --from=builder`',
        'Know why Go static binaries can run on `scratch` (literally 0 OS files!)',
      ],
      sections: [
        {
          heading: 'TypeScript Multi-Stage Dockerfile (Line by Line)',
          codeTitle: 'Dockerfile (TypeScript)',
          codeLang: 'dockerfile',
          code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]`,
          breakdown: [
            { token: 'AS builder', meaning: 'Gives Stage 1 a nickname (`builder`). Everything here — `tsc`, `@types/*`, raw `src/` — gets **thrown away** when the build finishes!' },
            { token: 'RUN npm run build', meaning: 'Compiles TypeScript into plain JavaScript inside `/app/dist`.' },
            { token: 'FROM node:22-alpine AS runner', meaning: 'Starts a completely **fresh, clean** Stage 2 image.' },
            { token: 'npm ci --omit=dev', meaning: 'Installs ONLY production packages — zero compilers, linters, or test frameworks!' },
            { token: 'COPY --from=builder /app/dist ./dist', meaning: 'Reaches back into `builder` and grabs **only** the finished `dist` folder.' },
          ],
        },
        {
          heading: 'Go Static Binary → `scratch` (11 MB Total!)',
          codeTitle: 'Dockerfile (Go → scratch)',
          codeLang: 'dockerfile',
          code: `FROM golang:1.23-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app .

FROM scratch
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=builder /app /app
USER 65532:65532
ENTRYPOINT ["/app"]`,
          breakdown: [
            { token: 'CGO_ENABLED=0', meaning: 'Builds a completely self-contained binary that needs zero external OS libraries.' },
            { token: '-ldflags="-s -w"', meaning: 'Strips debug symbols to shrink the compiled binary by another ~30%.' },
            { token: 'FROM scratch', meaning: 'An **empty** base image (literally 0 bytes!). No shell, no curl, no attackers’ tools.' },
            { token: 'ca-certificates.crt', meaning: 'Copies trusted HTTPS root certificates so your Go app can still call external `https://` APIs.' },
            { token: 'USER 65532:65532', meaning: 'Numeric non-root UID/GID (since `scratch` has no `/etc/passwd` file with named users!).' },
          ],
        },
      ],
      proTip: 'You can pull ready-made static binaries straight from **any** public image using `COPY --from=nginx:alpine` or `COPY --from=mwader/static-ffmpeg /ffmpeg /usr/local/bin/` — zero compiling required!',
      dosAndDonts: {
        dos: [
          'Name every stage clearly (`AS builder`, `AS runner`) so collaborators follow instantly',
          'Copy `ca-certificates.crt` into `scratch` images so outbound HTTPS calls work',
          'Use numeric UIDs (`USER 65532:65532`) when there is no `/etc/passwd` file',
        ],
        donts: [
          'Do not forget `CGO_ENABLED=0` for Go binaries targeting `scratch`',
          'Do not write `COPY --from=builder /app /app` — that drags all dev junk right back in!',
          'Do not expect `docker exec -it app sh` to work on `scratch` (there is no shell by design)',
        ],
      },
      realWorldCheck: [
        'Build a multi-stage Dockerfile and compare `docker images` against a single-stage build — aim for **60–95% smaller**.',
        'Run `docker history <your-image>` and confirm zero compiler/dev tool layers remain in the final stage.',
      ],
      miniQuiz: {
        question: 'How do you copy compiled files from a previous build stage named `builder`?',
        options: ['COPY --from=builder /app/dist ./dist', 'IMPORT builder:/app/dist ./dist', 'RUN mv builder/dist ./dist'],
        answer: 0,
        explanation: '`COPY --from=<stage>` pulls strictly the requested files from an earlier named stage.',
      },
    },
    {
      slug: 'private-registries-tagging',
      title: 'Registries, Tagging & Docker Scout',
      summary: 'Push safely to GHCR/ECR/Docker Hub, name versions cleanly so rollbacks never fail, and scan images for security flaws.',
      duration: '11 min',
      difficulty: 'Intermediate',
      xp: 180,
      tags: ['registry', 'ghcr', 'tagging', 'scout', 'cve'],
      plainEnglish: 'Once your image works locally, you need a safe cloud warehouse (**Registry**) so servers can download it. Two golden habits keep teams out of trouble: **tag every build with its unique Git commit ID** (so you always know *exactly* what code is running), and **scan it for known bugs (`CVE`s)** before shipping — just like running a quick airport security check before takeoff.',
      keyTerms: ['registry', 'tag', 'digest', 'cve'],
      objectives: [
        'Log in to registries securely without exposing tokens in shell history',
        'Use dual tagging (`:sha-9f4c2ab` + `:1.4.2`) for clear versions & instant rollbacks',
        'Scan any image for vulnerabilities with `docker scout`',
      ],
      sections: [
        {
          heading: 'Safe Login, Tagging & Pushing',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `echo "$GHCR_TOKEN" | docker login ghcr.io -u "$USER" --password-stdin
docker tag my-api:local ghcr.io/org/my-api:sha-9f4c2ab
docker tag my-api:local ghcr.io/org/my-api:1.4.2
docker push ghcr.io/org/my-api:sha-9f4c2ab
docker push ghcr.io/org/my-api:1.4.2`,
          breakdown: [
            { token: '--password-stdin', meaning: 'Reads the token securely through a pipe instead of typing it as a visible command argument (which gets saved in terminal history!).' },
            { token: 'docker tag <src> <target>', meaning: 'Does **not** duplicate the image — just attaches a new label pointing to the exact same bytes.' },
            { token: ':sha-9f4c2ab', meaning: 'Points forever to one exact Git commit — your rock-solid rollback handle.' },
            { token: ':1.4.2', meaning: 'Human-friendly semantic version (`MAJOR.MINOR.PATCH`).' },
          ],
        },
        {
          heading: 'Scanning for Security Flaws (Docker Scout)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker scout quickview ghcr.io/org/my-api:1.4.2
docker scout cves --only-severity critical,high ghcr.io/org/my-api:1.4.2
docker scout recommendations ghcr.io/org/my-api:1.4.2`,
          breakdown: [
            { token: 'quickview', meaning: 'Shows a fast count of Critical, High, Medium, and Low vulnerabilities inside the image.' },
            { token: 'cves --only-severity critical,high', meaning: 'Lists serious known flaws (`CVE` IDs) and which package version fixes each one.' },
            { token: 'recommendations', meaning: 'Suggests the exact upgraded base image tag that eliminates the most vulnerabilities!' },
          ],
        },
      ],
      proTip: 'Turn on automatic **registry retention policies** (for example: keep the newest 20 SHA tags and all semver release tags) so CI builds do not quietly rack up huge cloud storage bills.',
      dosAndDonts: {
        dos: [
          'Always authenticate with `--password-stdin` inside scripts and CI pipelines',
          'Tag every build with an immutable Git commit SHA (`:sha-...`)',
          'Rebuild images regularly (e.g. weekly) so OS security patches are pulled in',
        ],
        donts: [
          'Do not run `docker login -p secret123` (visible in shell history and `ps` process list!)',
          'Do not deploy mutable tags like `:main` or `:latest` directly in production',
          'Do not ignore critical CVEs when bumping one base image tag fixes them',
        ],
      },
      miniQuiz: {
        question: 'Why should you pass registry passwords using `--password-stdin` instead of `-p`?',
        options: ['It compresses the password', 'It prevents leaking the token into shell history and process listings', 'Docker Hub rejects `-p` outright'],
        answer: 1,
        explanation: 'Arguments passed via `-p` can be saved in shell history and viewed by other processes on the same machine.',
      },
    },
    {
      slug: 'frontend-buildtime-env',
      title: 'Frontend Apps (React/Vite/Next.js) & Build-Time Env Vars',
      summary: 'Solve the #1 frontend Docker surprise: why `VITE_*` and `NEXT_PUBLIC_*` variables freeze during `docker build`, plus smooth hot-reload dev setup.',
      duration: '12 min',
      difficulty: 'Intermediate',
      xp: 190,
      tags: ['react', 'vite', 'nextjs', 'frontend', 'env', 'build-arg'],
      plainEnglish: 'When you build a Node API, it reads `process.env.API_URL` **every time it starts**. A React or Vite app works totally differently: once `npm run build` finishes, there is **no Node server anymore** — only plain static HTML and JavaScript files served by Nginx! So any variable like `VITE_API_URL` gets **physically pasted into the JavaScript file during `docker build`**. Changing `-e VITE_API_URL=...` on `docker run` does nothing!',
      keyTerms: ['build-arg', 'env-var', 'multistage', 'bind-mount'],
      objectives: [
        'Explain why `VITE_*` / `NEXT_PUBLIC_*` env vars must be passed at **build time** (or injected at startup)',
        'Run a Vite/React dev server cleanly in Docker with `--host 0.0.0.0` hot reload',
        'Serve a static SPA safely behind Nginx with `try_files` client-side routing',
      ],
      sections: [
        {
          heading: 'Passing Build-Time Variables with `ARG`',
          body: 'Because the browser never runs Docker or reads server env vars, declare public frontend URLs with `ARG` right before `npm run build`:',
          codeTitle: 'Dockerfile (Vite + Nginx SPA)',
          codeLang: 'dockerfile',
          code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]`,
          breakdown: [
            { token: 'ARG VITE_API_URL', meaning: 'Declares an input passed only during `docker build --build-arg VITE_API_URL=https://api.example.com .`.' },
            { token: 'ENV VITE_API_URL=$VITE_API_URL', meaning: 'Makes that value visible to `vite build` so Vite bakes it into the compiled JS bundle.' },
            { token: 'nginx-unprivileged:1.27-alpine', meaning: 'Tiny non-root Nginx image listening on port `8080` — zero root permissions needed!' },
          ],
        },
        {
          heading: 'Why SPA Routes Return 404 Without `try_files`',
          body: 'Refreshing `/dashboard/settings` asks Nginx for a real file named `settings`. Adding `try_files $uri $uri/ /index.html;` hands unknown paths back to React Router:',
          codeTitle: 'nginx.conf',
          codeLang: 'text',
          code: `server {
  listen 8080;
  root /usr/share/nginx/html;
  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
          breakdown: [
            { token: 'try_files $uri $uri/ /index.html;', meaning: 'Serves real JS/CSS/images directly, and falls back to `index.html` for client-side SPA routes.' },
          ],
        },
        {
          heading: 'Live Dev Hot Reload (Vite)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -it --rm -p 5173:5173 -v "$(pwd)":/app -w /app \\
  node:22-alpine npm run dev -- --host 0.0.0.0`,
          breakdown: [
            { token: '-- --host 0.0.0.0', meaning: 'Vite listens on `localhost` by default. Passing `--host 0.0.0.0` (after `--`) lets your host browser connect through `-p 5173:5173`!' },
          ],
        },
      ],
      proTip: 'Need **one single frontend image** for dev, staging, and prod? Have an entrypoint script write a tiny `/config.js` (`window.__ENV__ = { API_URL: "..." }`) when the container starts instead of baking values in with `ARG`!',
      dosAndDonts: {
        dos: [
          'Remember **anything** in `VITE_*` or `NEXT_PUBLIC_*` is visible to every visitor — keep it public only',
          'Pass `--host 0.0.0.0` when running Vite/Webpack dev servers inside containers',
          'Always configure `try_files $uri $uri/ /index.html;` for client-side routed SPAs',
        ],
        donts: [
          'Do not put private API keys or database passwords in `ARG VITE_*` or `NEXT_PUBLIC_*`',
          'Do not expect `-e VITE_API_URL=...` on `docker run` to change an already-built static bundle',
          'Do not run `npm run dev` in production — always build static assets and serve with Nginx/Caddy',
        ],
      },
      realWorldCheck: [
        'Run a Vite/React build locally with `--build-arg VITE_API_URL=https://test.local` and verify the URL appears inside `dist/assets/*.js`.',
        'Open `/dashboard` directly after a hard browser refresh (`Ctrl+Shift+R`) to confirm Nginx `try_files` returns `index.html` instead of 404.',
        'Confirm zero secrets exist in your built bundle by running `grep -r "SECRET" dist/`.',
      ],
      miniQuiz: {
        question: 'Why does changing `-e VITE_API_URL=https://new.api` during `docker run` fail to update a built React/Vite container?',
        options: ['Nginx blocks environment variables', 'Vite bakes `VITE_*` values directly into static JS files during `docker build`, not at runtime', 'You must use `--network host`'],
        answer: 1,
        explanation: 'Static frontend bundles contain no live Node runtime reading `process.env` — values must be supplied at build time (`ARG`) or via a runtime `config.js` script.',
      },
    },
    {
      slug: 'databases-migrations-upgrades',
      title: 'Databases, Init Scripts, Migrations & Major Upgrades',
      summary: 'Automate fresh DB setup safely, run Prisma/Alembic/SQL migrations cleanly, and upgrade Postgres majors without corrupting data.',
      duration: '13 min',
      difficulty: 'Intermediate',
      xp: 200,
      tags: ['postgres', 'migrations', 'initdb', 'upgrade', 'prisma', 'alembic'],
      plainEnglish: 'Putting SQL files inside `/docker-entrypoint-initdb.d/` is like writing a **housewarming checklist**: Postgres runs those scripts **only once** when the volume is completely empty! Adding a new file tomorrow will *not* re-run it on an existing database — that’s what proper **database migrations** are for. And jumping major versions (`postgres:15` → `16`) changes the internal file layout on disk, so you export a dump first instead of swapping tags blindly.',
      keyTerms: ['db-migration', 'volume', 'healthcheck'],
      objectives: [
        'Use `/docker-entrypoint-initdb.d/` cleanly for first-boot seed scripts',
        'Run schema migrations safely as a dedicated one-off Compose service/job',
        'Upgrade PostgreSQL major versions safely using `pg_dumpall` → restore',
      ],
      sections: [
        {
          heading: 'First-Boot Init Scripts (`docker-entrypoint-initdb.d`)',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?Set password}
      POSTGRES_DB: appdb
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./db/init.sql:/docker-entrypoint-initdb.d/01-init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d appdb"]
      interval: 5s
      timeout: 3s
      retries: 5

volumes:
  pgdata:`,
          breakdown: [
            { token: '/docker-entrypoint-initdb.d/01-init.sql:ro', meaning: 'Postgres runs `.sql` and `.sh` files here **alphabetically** (`01-`, `02-`) **only** when `pgdata` is brand-new and empty!' },
            { token: ':ro', meaning: 'Read-only mount so the database container can never modify your seed file.' },
          ],
        },
        {
          heading: 'Safe Major-Version Upgrade (`postgres:15` → `16`)',
          body: 'Simply changing `image: postgres:15-alpine` to `postgres:16-alpine` on an existing volume will fail with *"data directory was initialized by PostgreSQL version 15"*. Always dump first:',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `# 1. Export full backup while Postgres 15 is still running
docker compose exec db pg_dumpall -U app > full_backup.sql

# 2. Stop old DB and create a fresh Postgres 16 volume (never delete old until verified!)
docker compose stop db
# Update compose.yaml to postgres:16-alpine with a NEW volume (e.g. pgdata_v16)
docker compose up -d db

# 3. Restore backup into Postgres 16
docker compose exec -T db psql -U app -d postgres < full_backup.sql`,
          breakdown: [
            { token: 'pg_dumpall -U app', meaning: 'Exports every database, role, and table into a plain portable SQL file.' },
            { token: 'exec -T', meaning: 'Disables interactive TTY so redirecting `< full_backup.sql` works cleanly without error!' },
            { token: 'NEW volume (pgdata_v16)', meaning: 'Keeps your untouched Postgres 15 volume as an instant safety net until you verify v16.' },
          ],
        },
      ],
      proTip: 'Run schema migrations (`npx prisma migrate deploy` or `alembic upgrade head`) as a **separate one-off step** *before* booting multiple API replicas — running migrations inside app startup causes race conditions when 2+ replicas boot at the exact same second!',
      dosAndDonts: {
        dos: [
          'Prefix init scripts numerically (`01-schema.sql`, `02-seed.sql`) for predictable order',
          'Always pass `-T` when piping/redirecting SQL files into `docker compose exec -T db psql`',
          'Keep your old DB volume intact until the upgraded major version is verified',
        ],
        donts: [
          'Do not expect editing `01-init.sql` to re-run against an already initialized database volume',
          'Do not blindly bump `postgres:15` → `postgres:16` on top of an existing data volume',
          'Do not run destructive migrations automatically on every API container start',
        ],
      },
      realWorldCheck: [
        'Test `docker compose up -d db` with a sample `01-init.sql`, then verify the table exists with `docker compose exec db psql -U app -d appdb -c "\\dt"`.',
        'Run `docker compose exec -T db pg_dumpall -U app > test_dump.sql` and inspect the file size to confirm it is non-empty.',
      ],
      miniQuiz: {
        question: 'When does PostgreSQL execute scripts placed inside `/docker-entrypoint-initdb.d/`?',
        options: ['Every single time the container restarts', 'Only once when the data directory/volume is completely empty', 'Whenever you edit the SQL file'],
        answer: 1,
        explanation: 'The official Postgres entrypoint skips init scripts if a database already exists in `/var/lib/postgresql/data`.',
      },
    },
  ],
};
