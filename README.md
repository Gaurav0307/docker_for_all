<div align="center">

<img src="assets/banner.svg" alt="Docker for All — Learn Docker from Zero to Production" width="100%" />

<br />

<p>
  <a href="#-quick-start"><img src="https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 18" /></a>
  <a href="#-security--pwa-craft"><img src="https://img.shields.io/badge/Runtime_Deps-ZERO-0ea5e9?style=for-the-badge&logo=npm&logoColor=white" alt="Zero Dependencies" /></a>
  <a href="#-security--pwa-craft"><img src="https://img.shields.io/badge/PWA-Offline_First-8b5cf6?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Offline Ready" /></a>
  <a href="#-option-2--run-in-docker-self-containerized"><img src="https://img.shields.io/badge/Docker-Self_Containerized-2496ed?style=for-the-badge&logo=docker&logoColor=white" alt="Dockerized" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Lessons-28-0284c7?style=flat-square" alt="28 Lessons" />
  <img src="https://img.shields.io/badge/Glossary-44_Terms-10b981?style=flat-square" alt="44 Glossary Terms" />
  <img src="https://img.shields.io/badge/Quizzes-27_Questions-f59e0b?style=flat-square" alt="27 Quiz Questions" />
  <img src="https://img.shields.io/badge/Cheat_Sheet-52_Commands-06b6d4?style=flat-square" alt="52 Commands" />
  <img src="https://img.shields.io/badge/Capstones-3_Projects-ec4899?style=flat-square" alt="3 Capstone Projects" />
  <img src="https://img.shields.io/badge/Tests-16%2F16_Passing-22c55e?style=flat-square" alt="16/16 Tests Passing" />
  <img src="https://img.shields.io/badge/License-MIT-64748b?style=flat-square" alt="MIT License" />
</p>

<p>
  <strong>
    <a href="#-highlights">✨ Highlights</a> &nbsp;·&nbsp;
    <a href="#-learning-roadmap">🗺️ Roadmap</a> &nbsp;·&nbsp;
    <a href="#️-interactive-power-tools">🛠️ Power Tools</a> &nbsp;·&nbsp;
    <a href="#-quick-start">🚀 Quick Start</a> &nbsp;·&nbsp;
    <a href="#-architecture--api">🧩 Architecture</a> &nbsp;·&nbsp;
    <a href="#-project-structure">📂 Structure</a>
  </strong>
</p>

</div>

<br />

## ✨ Highlights

Most Docker guides assume you already speak Linux fluently. **Docker for All** explains *every single term, flag, colon, and instruction* so anyone can go from zero to production without getting stuck.

<table>
  <tr>
    <td width="33%" align="center" valign="top">
      <br />
      <img src="public/icons/icon.svg" width="42" height="42" alt="" />
      <h4>💬 In Plain English</h4>
      <p>Every lesson starts with a warm, zero-jargon everyday analogy before showing a single command.</p>
    </td>
    <td width="33%" align="center" valign="top">
      <br />
      <span style="font-size:28px">🔎</span>
      <h4>Flag-by-Flag Breakdowns</h4>
      <p>Every code block explains flags &amp; syntax right underneath (<code>-d</code>, <code>-it</code>, <code>-p HOST:CONTAINER</code>, <code>${VAR:?...}</code>).</p>
    </td>
    <td width="33%" align="center" valign="top">
      <br />
      <span style="font-size:28px">📖</span>
      <h4>44-Term Glossary</h4>
      <p>Tappable Key Terms inside every lesson plus a searchable, printable <code>/glossary</code> dictionary.</p>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center" valign="top">
      <br />
      <span style="font-size:28px">⚡</span>
      <h4>Pro Tips + Do’s &amp; Don’ts</h4>
      <p>Senior-engineer insights, side-by-side green/red best-practice cards on all 28 lessons &amp; interactive real-laptop checklists on 18 hands-on lessons.</p>
    </td>
    <td width="33%" align="center" valign="top">
      <br />
      <span style="font-size:28px">🧪</span>
      <h4>Safe Browser Sandbox</h4>
      <p>Practice real CLI commands with <code>&amp;&amp;</code> chaining, <code>Tab</code> autocomplete &amp; debug labs — zero install needed.</p>
    </td>
    <td width="33%" align="center" valign="top">
      <br />
      <span style="font-size:28px">📱</span>
      <h4>Mobile-First Offline PWA</h4>
      <p>Installable app, bottom phone nav, swipe navigation, light/dark/HC-code modes &amp; 100% offline study.</p>
    </td>
  </tr>
</table>

<br />

## 🗺️ Learning Roadmap

<div align="center">
  <img src="assets/roadmap.svg" alt="3-Track Docker Learning Roadmap leading to 3 Capstones, Mock Exam, and PNG Certificate" width="100%" />
</div>

<br />

<details open>
<summary><b>🟦 Track 01 · Beginner — Container Foundations</b> &nbsp;<code>8 lessons · 4.5 hrs</code></summary>

<br />

> *Zero prior Docker experience required — every word and flag is explained clearly.*

| # | Lesson | Key Concepts |
| :-: | :--- | :--- |
| 1 | **What is Docker & Containers?** | VMs vs containers, `namespaces`, `cgroups`, running `hello-world` |
| 2 | **Docker Desktop, Engine & First Setup** | Linux, macOS, Windows WSL2 speed tips, `docker context` |
| 3 | **Images, Containers & Registries** | Read-only layers, reading image names & tags, `docker history` |
| 4 | **Essential Docker CLI Commands** | `-d`, `-it`, `--name`, `--rm`, `logs -f`, `exec`, `stats`, `prune` |
| 5 | **Writing Your First Dockerfile** | Annotated Node.js & Python FastAPI recipes + `.dockerignore` |
| 6 | **CMD vs ENTRYPOINT & COPY vs ADD** | Exec vs shell form, PID 1 signals, CLI tool pattern |
| 7 | **Port Mapping & Environment Variables** | `HOST:CONTAINER`, `127.0.0.1` vs `0.0.0.0`, `-e` & `--env-file` |
| 8 | **Debugging & Inspecting Containers Like a Pro** | 5-step triage flow, exit codes `0`–`143`, `docker diff`, `events` |

</details>

<details>
<summary><b>🟨 Track 02 · Intermediate — Real-World Workflows</b> &nbsp;<code>10 lessons · 6.5 hrs</code></summary>

<br />

> *Build persistent, networked, multi-container applications ready for real users.*

| # | Lesson | Key Concepts |
| :-: | :--- | :--- |
| 1 | **Volumes, Bind Mounts & Storage** | Named volumes vs bind mounts vs `tmpfs`, `tar` backup/restore |
| 2 | **Docker Networking Deep Dive** | User-defined bridge DNS, internal networks, `bridge` / `host` / `none` / `overlay` |
| 3 | **Docker Compose & Multi-Container Apps** | Modern `compose.yaml`, `healthcheck` + `service_healthy`, `${VAR:?...}` |
| 4 | **Compose Profiles, Overrides & Watch Mode** | `compose.override.yaml`, `profiles: ["tools"]`, live `compose watch` |
| 5 | **Reverse Proxies with Nginx & Caddy** | Automatic Let’s Encrypt HTTPS, forwarding headers, zero exposed backend ports |
| 6 | **Layer Caching & Build Optimization** | Ordering layers, Alpine (`musl`) vs Slim (`glibc`), single-layer cleanup |
| 7 | **Multi-Stage Builds** | TypeScript lean runtime + **11 MB** static Go `scratch` binary |
| 8 | **Registries, Tagging & Docker Scout** | `--password-stdin`, dual semver + SHA tagging, CVE scanning |
| 9 | **Frontend Apps (React/Vite/Next.js) & Build-Time Env Vars** | `ARG VITE_*` build-time baking, `--host 0.0.0.0` hot reload, SPA `try_files` |
| 10 | **Databases, Init Scripts, Migrations & Major Upgrades** | `docker-entrypoint-initdb.d/`, Prisma/Alembic jobs, `pg_dumpall` upgrades |

</details>

<details>
<summary><b>🟪 Track 03 · Advanced — Production Mastery</b> &nbsp;<code>10 lessons · 7 hrs</code></summary>

<br />

> *Harden, tune, automate, and operate resilient production deployments.*

| # | Lesson | Key Concepts |
| :-: | :--- | :--- |
| 1 | **Container Security & Hardening** | Non-root `USER`, `--read-only`, `--cap-drop=ALL`, BuildKit secrets, `--pids-limit` |
| 2 | **Rootless Docker, Seccomp & Supply Chain** | Rootless daemon, syscall filtering, SBOMs, Cosign digest signing |
| 3 | **BuildKit, Bake & Multi-Platform Images** | `--mount=type=cache`, `amd64` + `arm64` manifests, `docker-bake.hcl` |
| 4 | **Performance Tuning, Memory & CPU Limits** | cgroups v2 quotas, Node `--max-old-space-size`, Go `GOMEMLIMIT`, JVM flags |
| 5 | **Healthchecks, Logging & Observability** | Graceful `SIGTERM` draining, `init: true`, bounded `json-file` rotation |
| 6 | **CI/CD Pipelines & Registry Strategy** | GitHub Actions workflow, `type=gha` cache, SBOM & provenance |
| 7 | **Zero-Downtime Deploys, Rollbacks & DR** | Expand-and-Contract DB migrations, `--wait` atomic deploy/rollback |
| 8 | **Orchestration & Container Internals** | `dockerd` → `containerd` → `runc`, OverlayFS, Compose vs Swarm vs K8s |
| 9 | **AI / LLM & GPU Containers (Ollama & PyTorch)** | `--gpus all`, NVIDIA Container Toolkit, persistent model volumes, `shm_size` |
| 10 | **From Docker Compose to Kubernetes: Practical Bridge** | Side-by-side Compose → K8s map, minimal `Deployment` + `Service`, `kompose` |

</details>

> 💼 **Bonus on Every Track:** Collapsible **⚠️ Common Mistakes** & **Interview Prep Q&A** sections right underneath each track!

<br />

## 🛠️ Interactive Power Tools

| Route | Tool | What It Does |
| :--- | :--- | :--- |
| `/sandbox` | **Terminal Playground** | Safe in-browser Docker engine with `&&` chaining, `Tab` autocomplete, **Live State Inspector**, **6 Guided XP Labs**, **3 Debugging Scenarios** (`Exit 137 / OOMKilled`, `127.0.0.1` reset, DNS), and `localStorage` persistence |
| `/builder?tab=dockerfile` | **Dockerfile Studio** | Generates `Dockerfile`, `.dockerignore` & `compose.yaml` for Node.js, Python FastAPI, Go, or React + Nginx with custom app name/port, size-savings bar, Copy, Download & Share |
| `/builder?tab=linter` | **Dockerfile Linter** | Paste any Dockerfile (`Ctrl+Enter`) for instant 12-rule security, caching, and size diagnostics |
| `/builder?tab=cacheviz` | **Cache Visualizer** | Click any layer to simulate edits and watch downstream layers flip from `CACHED` to `REBUILD` |
| `/builder?tab=composer` | **`docker run` Composer** | Visual flag builder (ports, volumes, network, memory/CPUs, hardening) → Copy or launch in Sandbox |
| `/projects` | **3 Capstone Projects** | Static Nginx (`< 50 MB`), 3-tier Compose stack, and zero-downtime VPS with Caddy HTTPS |
| `/glossary` | **Plain-English Glossary** | 44 searchable, categorized, printable definitions with everyday analogies |
| `/cheatsheet` | **Command Cheat Sheet** | 52 copy-ready commands across 8 categories with printable `@media print` layout |
| `/quiz` | **Smart Quiz Engine** | 27 randomized questions + **Timed Mock Certification Exam** (15 Qs / 10 min) + **Review Missed** |
| `/profile` | **Progress & Certificate** | XP & rank badge, 7-day streak, bookmarks, offline cache size, JSON backup & **Canvas PNG Certificate** |

```diff
- BEFORE  FROM node:latest  ·  COPY . .  ·  root user  ·  ~1.12 GB  ·  Grade D
+ AFTER   Multi-stage node:22-alpine  ·  USER node  ·  HEALTHCHECK  ·  ~142 MB  ·  Grade A+ (87% smaller!)
```

> ⌨️ Press **`Ctrl+K`** (or **`⌘K`**) anywhere for instant full-text search across **28 lessons, code blocks, 44 glossary terms, 3 projects & 52 commands** — completely offline!

<br />

## 🚀 Quick Start

### Option 1 · Run Locally with Node.js (No `npm install`!)

```bash
npm start
```

Open **`http://localhost:3000`** in your browser.

```bash
npm run dev              # Auto-reload while editing (node --watch)
npm test                 # Run built-in node:test suite (16 passing checks)
npm run generate-icons   # Regenerate crisp PWA PNG icons (pure Node + zlib)
```

### Option 2 · Run in Docker (Self-Containerized!)

```bash
docker compose up -d --build
```

Built with our own hardened [`Dockerfile`](Dockerfile) & [`compose.yaml`](compose.yaml):
`node:22-alpine` · non-root `USER node` · `init: true` · `read_only: true` · `tmpfs: [/tmp]` · `cap_drop: [ALL]` · `no-new-privileges:true` · `/api/health` probe · `10m × 3` log rotation · `256M` / `1.0` CPU limits.

<br />

## 🧩 Architecture & API

```mermaid
flowchart LR
    U["📱 Browser / Installed PWA"] <-->|"Offline-first Cache\n(dfa-static-v17 · dfa-api-v5)"| SW["⚙️ Service Worker\n(public/sw.js)"]
    SW <-->|"Brotli / Gzip\nETag + CSP Headers"| S["🟢 Node.js Server\n(server.js)"]
    S --> D1["data/tracks/*\n(28 Lessons)"]
    S --> D2["data/glossary.js\n(44 Terms)"]
    S --> D3["data/cheatsheet.js\n(52 Commands)"]
    S --> D4["data/quizzes.js\n(27 Questions)"]
    S --> D5["data/projects.js\n(3 Capstones)"]
```

| Endpoint | Description |
| :--- | :--- |
| `GET /api/health` | Status, version, and resource counts |
| `GET /api/curriculum` | Tracks, lesson summaries, Common Mistakes & Interview Prep Q&A |
| `GET /api/lessons` | All 28 full lessons with prev/next links (precached for offline study) |
| `GET /api/lessons/:slug` | Single full lesson with Plain English, Key Terms, breakdowns, Pro Tip, Do’s/Don’ts & laptop checks |
| `GET /api/glossary` | 44 plain-English Docker & Linux definitions with everyday analogies |
| `GET /api/cheatsheet` | 8 categories of copy-ready Docker & Compose commands |
| `GET /api/quizzes` | 3 track quizzes (27 questions total) |
| `GET /api/projects` | 3 step-by-step Capstone Projects |
| `GET /api/search?q=...` | Full-text search across lessons and commands |

<br />

## 📂 Project Structure

```text
docker_for_all/
├── assets/                      # README SVG banner, roadmap & wave footer
├── Dockerfile                   # Hardened non-root node:22-alpine image
├── .dockerignore                # Excludes .git, tests, scripts, assets, .env
├── compose.yaml                 # Read-only, cap_drop ALL, healthcheck & logs
├── .github/workflows/ci.yml     # Syntax check, node:test & multi-arch Docker build
├── package.json                 # Zero runtime dependencies (Node >= 18)
├── server.js                    # HTTP server, Brotli/gzip, ETags, CSP, API & SPA
├── scripts/generate-icons.js    # Pure Node.js PNG icon generator (zlib + CRC32)
├── tests/app.test.js            # 16 automated checks via built-in node:test
├── data/
│   ├── curriculum.js            # Track assembler
│   ├── tracks/                  # beginner.js (8) · intermediate.js (10) · advanced.js (10)
│   ├── glossary.js              # 44-term plain-English dictionary
│   ├── cheatsheet.js            # 52 categorized CLI & Compose commands
│   ├── quizzes.js               # 27 track & mock-exam questions
│   └── projects.js              # 3 end-to-end capstone projects
└── public/
    ├── index.html               # Mobile-first app shell & modals
    ├── manifest.json            # Installable PWA manifest + shortcuts
    ├── sw.js                    # Offline-first service worker
    ├── offline.html             # Standalone offline fallback
    ├── icons/                   # icon.svg, 192/512, maskable & apple-touch PNGs
    ├── css/styles.css           # Light/dark/HC-code design system + @media print
    └── js/
        ├── app.js               # SPA router, views, search, streaks, deep-links, PWA
        ├── diagrams.js          # 8 theme-aware inline SVG architecture diagrams
        ├── terminal.js          # Virtual Docker engine + labs + debug scenarios
        ├── builder.js           # Dockerfile / .dockerignore / compose.yaml generator
        ├── linter.js            # 12-rule Dockerfile best-practice analyzer
        ├── cacheviz.js          # Interactive layer cache invalidation visualizer
        ├── runcomposer.js       # Visual `docker run` CLI command builder
        └── certificate.js       # Offline HTML5 Canvas PNG certificate generator
```

<br />

## 🔒 Security & PWA Craft

- **Hardened HTTP Server**: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and strict path-traversal blocking.
- **Fast Compression & Caching**: Automatic **Brotli (`br`)** with **gzip** fallback, SHA-1 ETags (`304 Not Modified`), `no-cache` + `Service-Worker-Allowed: /` on `sw.js`, and versioned cache-busting (`?v=2.2.10`).
- **Privacy & Offline First**: Progress, bookmarks, streak days, quiz scores, and sandbox state stay 100% inside your browser (`localStorage`). Zero tracking, zero third-party analytics, zero CDNs.

<br />

## 🧪 Verification

```bash
npm test
```

Runs **16 automated checks** via Node’s built-in `node:test` runner — validating APIs, Brotli/gzip compression, `HEALTHCHECK` regression checks, all 28 lessons (`plainEnglish`, `keyTerms` cross-referenced to `/api/glossary`, `breakdown`, `proTip`, `>= 3` Do’s & Don’ts, `miniQuiz`, and `realWorldCheck` laptop checklists), PWA headers, all 9 SPA routes, path-traversal protection, terminal labs/debug scenarios, Linter, Cache Visualizer, and Run Composer.

---

<div align="center">

### Made with 💙 for curious learners everywhere

**If Docker finally *clicked* for you, give this project a ⭐ and share it with a friend!**

<sub>Licensed under the <a href="package.json">MIT License</a> · Built with pure Node.js &amp; Vanilla Web Standards.</sub>

<br /><br />

<img src="assets/wave-footer.svg" alt="" width="100%" />

</div>
