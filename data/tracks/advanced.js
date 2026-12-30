/**
 * Track 3: Advanced — Production Mastery (10 deeply explained, zero-confusion lessons).
 * Every lesson demystifies advanced concepts in Plain English with Key Terms, Breakdowns, Pro Tip & Do's/Don'ts.
 */
'use strict';

module.exports = {
  id: 'advanced',
  title: 'Advanced',
  subtitle: 'Production Mastery',
  description: 'Demystify production engineering: hardening, rootless Docker, BuildKit, cgroups tuning, observability, CI/CD, zero-downtime deploys, and Linux container internals.',
  color: '#8b5cf6',
  badge: 'Track 03 · Advanced',
  estimatedHours: '7 hrs',
  commonMistakes: [
    { title: 'Baking secrets into ARG or ENV', fix: 'Anyone can read them via `docker history` — use BuildKit `--mount=type=secret`.' },
    { title: 'Running shell-form CMD node server.js', fix: 'Use exec form `CMD ["node", "server.js"]` (or `init: true`) so `SIGTERM` triggers graceful shutdown.' },
    { title: 'Skipping log rotation in production', fix: 'Cap `json-file` with `max-size: "10m"` and `max-file: "3"` so disks never fill up.' },
    { title: 'Deploying without matching app heap limits to cgroups', fix: 'Set Node `--max-old-space-size` or Go `GOMEMLIMIT` below the container `--memory` cap.' },
  ],
  interviewQuestions: [
    { q: 'What causes container exit code 137 in production?', a: '`128 + 9 (SIGKILL)`. Usually the Linux OOM killer terminated the process for exceeding its `--memory` limit — verify via `State.OOMKilled`.' },
    { q: 'Walk through what happens internally when you run `docker run nginx`.', a: 'The CLI calls `dockerd` over `/var/run/docker.sock`, which delegates image/snapshot handling to `containerd`, which invokes `runc` (OCI runtime) to configure namespaces, cgroups, and OverlayFS.' },
    { q: 'How do you perform a zero-downtime migration safely?', a: 'Use the Expand-and-Contract pattern: add new nullable columns first, deploy new app code reading/writing both, backfill, then remove old columns in a later deploy.' },
  ],
  lessons: [
    {
      slug: 'security-hardening',
      title: 'Container Security & Hardening',
      summary: 'Lock down containers with defense-in-depth — non-root users, read-only filesystems, dropped capabilities, and safe BuildKit secrets.',
      duration: '14 min',
      difficulty: 'Advanced',
      xp: 230,
      tags: ['security', 'non-root', 'capabilities', 'secrets', 'hardening'],
      plainEnglish: 'Imagine a web app gets hacked through a bug in your code. **Hardening** is about **shrinking what the hacker can touch afterward**: running as an ordinary low-power user (**non-root**), locking the container’s folders so nobody can edit files (**`--read-only`**), removing unnecessary admin powers (**`--cap-drop=ALL`**), and never baking secret keys into image layers.',
      keyTerms: ['non-root', 'buildkit', 'tmpfs', 'cve'],
      objectives: [
        'Explain why running as default `root` (`UID 0`) raises risk inside containers',
        'Pass private build tokens securely using BuildKit `--mount=type=secret`',
        'Understand every single flag in a hardened `docker run` command',
      ],
      sections: [
        {
          heading: 'Safe Build-Time Secrets (BuildKit)',
          body: 'Anything passed via `ARG TOKEN=...` or `ENV TOKEN=...` is **permanently readable** via `docker history` or `docker inspect` by anyone who pulls the image. BuildKit’s `--mount=type=secret` places the file transiently in RAM **only** during that single `RUN` line — then wipes it instantly.',
          codeTitle: 'Dockerfile',
          codeLang: 'dockerfile',
          code: `# syntax=docker/dockerfile:1.7
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci --omit=dev

FROM node:22-alpine
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .
USER node
CMD ["node", "server.js"]`,
          breakdown: [
            { token: '# syntax=docker/dockerfile:1.7', meaning: 'Turns on the modern Dockerfile syntax needed for `--mount=type=secret` and `--mount=type=cache`.' },
            { token: '--mount=type=secret,id=npmrc,target=/root/.npmrc', meaning: 'Temporarily places your private `.npmrc` token file at `/root/.npmrc` only while `npm ci` runs — **zero bytes** are saved into the image layer!' },
            { token: 'USER node', meaning: 'Drops root privileges so your live app runs as low-permission user `node` (UID 1000).' },
          ],
        },
        {
          heading: 'Hardened Runtime Flags Decoded',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -d --name secure-api \\
  --read-only \\
  --tmpfs /tmp \\
  --cap-drop=ALL \\
  --security-opt no-new-privileges:true \\
  --pids-limit=256 \\
  --memory=512m --cpus=1.0 \\
  my-app:secure`,
          breakdown: [
            { token: '--read-only', meaning: 'Locks the entire container filesystem — even if hacked, attackers cannot drop malware files or edit app code!' },
            { token: '--tmpfs /tmp', meaning: 'Gives your app one tiny writable scratch folder **in RAM only** (cleared automatically when stopped).' },
            { token: '--cap-drop=ALL', meaning: 'Linux splits "root power" into ~40 tiny permissions called **capabilities**. This turns **all 40 OFF**.' },
            { token: 'no-new-privileges:true', meaning: 'Stops any program inside the container from escalating its permissions via sneaky setuid binaries.' },
            { token: '--pids-limit=256', meaning: 'Limits the container to 256 processes max — instantly blocks fork-bomb crashes.' },
          ],
        },
      ],
      proTip: 'Try pasting your own real `Dockerfile` into our **Linter** tab inside Studio (`/builder`) — it automatically checks 12 security and caching rules in under a millisecond!',
      dosAndDonts: {
        dos: [
          'Always switch to a non-root `USER` and enable `--read-only` + `--tmpfs /tmp` when feasible',
          'Pass build-time credentials strictly with `--mount=type=secret`',
          'Add `--pids-limit` and `--memory` caps on every public-facing container',
        ],
        donts: [
          'Do not pass `--privileged` in production — it removes nearly ALL isolation walls',
          'Do not mount `/var/run/docker.sock` inside internet-facing containers (it grants host root control!)',
          'Do not pass private API keys via `ARG` or `ENV` during `docker build`',
        ],
      },
      realWorldCheck: [
        'Run `docker exec <container> id` on your app container and verify it prints a **non-zero** UID (like `1000`), not `uid=0(root)`.',
        'Try writing a file inside a `--read-only` container (`touch /test`) and confirm Linux refuses with `Read-only file system`.',
      ],
      miniQuiz: {
        question: 'Why are `ARG` and `ENV` unsafe for private npm or GitHub tokens during image builds?',
        options: ['They slow down container startup', 'They remain embedded in image metadata/history and can be extracted', 'BuildKit deletes them before `RUN` executes'],
        answer: 1,
        explanation: 'Use BuildKit `--mount=type=secret` so sensitive credentials never persist inside any layer or metadata.',
      },
    },
    {
      slug: 'rootless-seccomp-apparmor',
      title: 'Rootless Docker, Seccomp & Supply Chain',
      summary: 'Protect the host daemon itself with Rootless Mode, syscall filtering, SBOM ingredient lists, and Cosign image signing.',
      duration: '13 min',
      difficulty: 'Advanced',
      xp: 240,
      tags: ['rootless', 'seccomp', 'cosign', 'sbom', 'supply-chain'],
      plainEnglish: 'Normally, Docker’s background manager (`dockerd`) runs with full admin (`root`) power on the server. **Rootless Docker** runs even the manager as an ordinary user — adding a giant extra safety net. Meanwhile, **SBOM** is like a **nutrition/ingredient label** listing every library inside your image, and **Cosign signing** is like a **tamper-proof wax seal** proving *your* CI built it.',
      keyTerms: ['daemon', 'non-root', 'digest', 'cve'],
      objectives: [
        'Understand how Rootless Docker protects the host OS even during a container breakout',
        'Know what `seccomp` does (blocking dangerous Linux system calls)',
        'Distinguish **scanning** (finding bugs) from **signing** (proving authenticity with Cosign)',
      ],
      sections: [
        {
          heading: 'Rootless Mode & Seccomp Profiles',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `dockerd-rootless-setuptool.sh install
docker info --format '{{.SecurityOptions}}'
docker run -d --security-opt seccomp=./seccomp-strict.json my-api:1.0`,
          breakdown: [
            { token: 'dockerd-rootless-setuptool.sh install', meaning: 'Configures the Docker daemon to run under your normal unprivileged Linux user account instead of `root`.' },
            { token: '{{.SecurityOptions}}', meaning: 'Prints active host shields such as `rootless`, `seccomp`, and `apparmor`.' },
            { token: 'seccomp', meaning: 'A Linux firewall for **system calls** (like blocking `reboot` or kernel module loading). Docker already enables a great default profile automatically!' },
          ],
        },
        {
          heading: 'Signing & Verifying Exact Image Digests (Cosign)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `cosign sign ghcr.io/org/api@sha256:abc123...
cosign verify ghcr.io/org/api@sha256:abc123... \\
  --certificate-identity-regexp="https://github.com/org/repo/.*" \\
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com"`,
          breakdown: [
            { token: '@sha256:abc123...', meaning: 'The image’s tamper-proof **digest** (fingerprint). Signing a digest ensures nobody swapped the image after signing!' },
            { token: 'cosign sign / verify', meaning: 'Attaches and checks a cryptographic proof that *your specific GitHub repo* built this exact image.' },
          ],
        },
      ],
      proTip: 'Think of **two different checks**: **Scout/Trivy** asks *"Are there known bugs inside this image?"* **Cosign** asks *"Did our real team actually build this image?"* Production security benefits from both.',
      dosAndDonts: {
        dos: [
          'Leave Docker’s default `seccomp` and `AppArmor`/`SELinux` profiles switched ON',
          'Sign and verify immutable `@sha256:` **digests**, never movable tags',
          'Generate SBOM + provenance metadata on CI builds',
        ],
        donts: [
          'Do not pass `--security-opt seccomp=unconfined` as a lazy workaround',
          'Do not assume an image with 0 CVEs is automatically authentic',
          'Do not skip verifying checksums when downloading third-party tools',
        ],
      },
      miniQuiz: {
        question: 'What does running Docker in Rootless Mode primarily protect against?',
        options: ['Slow npm downloads', 'A container or daemon exploit gaining root privileges on the host OS', 'Missing `.dockerignore` files'],
        answer: 1,
        explanation: 'Rootless mode runs `dockerd` and containers inside an unprivileged user namespace without host root access.',
      },
    },
    {
      slug: 'buildkit-multi-platform',
      title: 'BuildKit, Bake & Multi-Platform Images',
      summary: 'Speed up builds with persistent cache mounts and publish one single image tag supporting both Intel/AMD and ARM64 (Apple Silicon / Graviton).',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 220,
      tags: ['buildkit', 'buildx', 'arm64', 'multi-arch', 'bake'],
      plainEnglish: 'Modern computers use two different CPU chips: **Intel/AMD (`amd64`)** on most cloud servers & Windows PCs, and **ARM (`arm64`)** on Apple Silicon Macs, Raspberry Pis, and AWS Graviton servers. **Buildx + BuildKit** lets you build *both* versions at once and publish them behind **one single tag** — Docker automatically hands each machine the matching version!',
      keyTerms: ['buildkit', 'layer', 'registry'],
      objectives: [
        'Use `--mount=type=cache` to cache downloaded packages **outside** the shipped image',
        'Build and push unified `linux/amd64,linux/arm64` images with `docker buildx`',
        'Manage multi-service builds cleanly with `docker-bake.hcl`',
      ],
      sections: [
        {
          heading: 'Persistent Cache Mounts (Fastest Possible Installs)',
          codeTitle: 'Dockerfile',
          codeLang: 'dockerfile',
          code: `# syntax=docker/dockerfile:1.7
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci`,
          breakdown: [
            { token: '--mount=type=cache,target=/root/.npm', meaning: 'Keeps downloaded npm tarballs cached on the builder **across builds** even when `package.json` changes — yet **zero bytes** end up inside the finished production image!' },
          ],
        },
        {
          heading: 'Building One Tag for Intel & ARM64',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker buildx create --name multi --use
docker buildx build --platform linux/amd64,linux/arm64 \\
  -t ghcr.io/org/app:1.2.0 --push .`,
          breakdown: [
            { token: 'buildx create --name multi --use', meaning: 'Creates a dedicated containerized BuildKit builder that supports multi-architecture manifest lists.' },
            { token: '--platform linux/amd64,linux/arm64', meaning: 'Compiles both CPU architectures and wraps them under one smart manifest index.' },
            { token: '--push', meaning: 'Uploads both images + the manifest list directly to your registry (required for multi-arch builds!).' },
          ],
        },
        {
          heading: 'Declarative Monorepo Builds with `docker-bake.hcl`',
          codeTitle: 'docker-bake.hcl',
          codeLang: 'hcl',
          code: `group "default" {
  targets = ["api", "worker"]
}

target "api" {
  context    = "./apps/api"
  platforms  = ["linux/amd64", "linux/arm64"]
  tags       = ["ghcr.io/org/api:1.2.0"]
  cache-from = ["type=registry,ref=ghcr.io/org/api:buildcache"]
  cache-to   = ["type=registry,ref=ghcr.io/org/api:buildcache,mode=max"]
}`,
          breakdown: [
            { token: 'group "default"', meaning: 'Running `docker buildx bake` builds `api` and `worker` **in parallel**.' },
            { token: 'cache-from / cache-to mode=max', meaning: 'Stores intermediate builder layers in the registry so every teammate and CI runner reuses cached work!' },
          ],
        },
      ],
      proTip: 'For Go/Rust multi-arch builds, run the compiler natively using `FROM --platform=$BUILDPLATFORM golang:1.23-alpine` and cross-compile with `GOARCH=$TARGETARCH` — **10× faster** than QEMU emulation!',
      dosAndDonts: {
        dos: [
          'Add `# syntax=docker/dockerfile:1.7` at line 1 to enable BuildKit cache & secret mounts',
          'Use `--mount=type=cache` for npm, pip, Cargo, and Go package downloads',
          'Use `docker buildx bake` once a repo grows past 2–3 Dockerfiles',
        ],
        donts: [
          'Do not expect `docker buildx build --platform amd64,arm64` to work without `--push`',
          'Do not emulate heavy C++/Node builds with QEMU when native ARM CI runners are available',
          'Do not share writable cache mounts between untrusted pull requests',
        ],
      },
      realWorldCheck: [
        'Run `docker buildx ls` to inspect which architectures (`linux/amd64`, `linux/arm64`) your builder supports locally.',
        'Inspect a public official image manifest: `docker buildx imagetools inspect nginx:1.27-alpine`.',
      ],
      miniQuiz: {
        question: 'What is the main advantage of `--mount=type=cache` during `RUN npm ci`?',
        options: ['It embeds the npm cache into production for debugging', 'It reuses downloaded packages across builds without bloating the final image', 'It skips reading package-lock.json'],
        answer: 1,
        explanation: 'Cache mounts live on the builder outside the final image, speeding up rebuilds with zero size penalty.',
      },
    },
    {
      slug: 'performance-tuning-cgroups',
      title: 'Performance Tuning, Memory & CPU Limits',
      summary: 'Stop noisy neighbors and mysterious Exit 137 crashes by understanding cgroups limits and runtime heap settings simply.',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 230,
      tags: ['performance', 'cgroups', 'memory', 'cpu', 'oom'],
      plainEnglish: 'Putting a **`512M` memory cap** on a container is like telling a roommate "your closet holds 512 MB." If Node.js or Java thinks the **whole 16 GB house** belongs to it, it happily keeps grabbing memory until the Linux kernel slams the door shut (**Exit 137 / OOMKilled**). Telling your runtime to stay around **75%** of the container limit (~384 MB) prevents surprise crashes!',
      keyTerms: ['cgroups', 'oom'],
      objectives: [
        'Understand the difference between hard `limits` and soft `reservations`',
        'Match Node.js, Go, and Java memory settings safely to container caps',
        'Spot CPU throttling and memory pressure quickly',
      ],
      sections: [
        {
          heading: 'Runtime Memory Settings for a 512 MB Container',
          table: {
            headers: ['Language / Runtime', 'Recommended Flag', 'Why (~75% Rule)'],
            rows: [
              ['Node.js', '`NODE_OPTIONS="--max-old-space-size=384"`', 'Leaves ~128 MB for V8 stack, buffers & native modules.'],
              ['Go (1.19+)', '`GOMEMLIMIT=400MiB`', 'Guides Go’s garbage collector to clean up before hitting 512 MB.'],
              ['Java (17+)', '`-XX:MaxRAMPercentage=75.0`', 'Automatically reads cgroups v2 container limits cleanly.'],
            ],
          },
        },
        {
          heading: 'Setting Fair Limits in Compose',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  api:
    image: ghcr.io/org/api:1.2.0
    environment:
      NODE_OPTIONS: "--max-old-space-size=384"
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: "1.0"
        reservations:
          memory: 256M
          cpus: "0.25"`,
          breakdown: [
            { token: 'limits.memory: 512M', meaning: 'Hard ceiling. Exceeding it triggers `SIGKILL` (Exit Code `137` / `OOMKilled`).' },
            { token: 'limits.cpus: "1.0"', meaning: 'Allows using up to 1 full CPU core worth of time per second (prevents one busy loop starving other apps).' },
            { token: 'reservations', meaning: 'Minimum resources expected during normal operation (soft target).' },
          ],
        },
      ],
      proTip: 'If an API shows low *average* CPU yet feels weirdly laggy on bursts, check **CPU throttling** — bumping `cpus: "0.5"` up to `"1.0"` often slices p99 response spikes dramatically.',
      dosAndDonts: {
        dos: [
          'Load-test apps under the exact `--memory` and `--cpus` caps you plan for production',
          'Set runtime GC soft limits to ~75% of the hard container memory limit',
          'Cap CPU and memory on background job workers so they never starve your web API',
        ],
        donts: [
          'Do not pick tiny limits like `128M` blindly without measuring real peak RSS first',
          'Do not assume Node.js or Java automatically stay inside tight caps without flags',
          'Do not ignore repeated Exit `137` restarts — find the real memory growth',
        ],
      },
      miniQuiz: {
        question: 'In a `512M` Node.js container, why is setting `--max-old-space-size=384` recommended?',
        options: ['Node refuses to start above 384 MB', 'It leaves headroom for non-heap memory (buffers, stack, native addons) to prevent Exit 137 OOM kills', 'It doubles CPU speed'],
        answer: 1,
        explanation: 'V8’s old-space limit excludes buffers and native allocations; ~25% headroom keeps total RSS under the container cap.',
      },
    },
    {
      slug: 'healthchecks-logging-observability',
      title: 'Healthchecks, Logging & Observability',
      summary: 'Make containers production-resilient with clean SIGTERM draining, bounded log rotation, and fast health probes.',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 220,
      tags: ['healthcheck', 'logging', 'sigterm', 'oom', 'observability'],
      plainEnglish: 'When you update a live server, users might be mid-checkout! **Graceful shutdown (`SIGTERM`)** lets your app finish active requests cleanly instead of slamming the door mid-payment. Meanwhile, **log rotation** puts a cap on log files (so your server’s hard drive never quietly fills to 100% and crashes the database), and **Healthchecks** confirm the app is truly *answering* — not just sitting frozen.',
      keyTerms: ['sigterm', 'pid1', 'healthcheck', 'stdin-stdout', 'oom'],
      objectives: [
        'Handle `SIGTERM` in Node.js to finish in-flight requests cleanly',
        'Cap `json-file` logs using `max-size` and `max-file`',
        'Write fast, accurate healthcheck probes that avoid restart storms',
      ],
      sections: [
        {
          heading: 'Graceful Shutdown in Node.js',
          codeTitle: 'server.js',
          codeLang: 'javascript',
          code: `function shutdown(signal) {
  console.log(\`Received \${signal}, draining connections...\`);
  server.close(() => {
    console.log('Clean shutdown complete.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));`,
          breakdown: [
            { token: 'server.close(...)', meaning: 'Stops accepting *new* requests while politely finishing ones already in flight.' },
            { token: 'setTimeout(..., 8000).unref()', meaning: 'Safety timer: if a stuck request hangs longer than 8s, exit forcefully before Docker’s 10s kill timer.' },
            { token: 'SIGTERM / SIGINT', meaning: '`SIGTERM` comes from `docker stop` / redeploys; `SIGINT` comes from pressing `Ctrl+C` in your terminal.' },
          ],
        },
        {
          heading: 'Healthchecks + Bounded Log Rotation',
          codeTitle: 'compose.yaml',
          codeLang: 'yaml',
          code: `services:
  api:
    image: ghcr.io/org/api:1.2.0
    init: true
    stop_grace_period: 15s
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 3s
      retries: 3
      start_period: 10s
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"`,
          breakdown: [
            { token: 'init: true', meaning: 'Injects tiny `tini` as PID 1 to forward signals properly and clean up zombie child processes.' },
            { token: 'start_period: 10s', meaning: 'Gives your app 10 seconds to finish booting before failed probes count against it.' },
            { token: 'max-size: "10m" / max-file: "3"', meaning: 'Caps disk usage at **30 MB total** per container (`3 × 10 MB`), rotating old logs automatically!' },
          ],
        },
      ],
      proTip: 'Split **liveness** (`/livez` — is the server process alive?) from **readiness** (`/readyz` — can it reach Postgres right now?) so a 5-second database hiccup does not reboot every API container at once.',
      dosAndDonts: {
        dos: [
          'Always configure `max-size` and `max-file` on `json-file` logging in production',
          'Use `init: true` and `stop_grace_period` for clean, zero-dropped-request shutdowns',
          'Keep healthcheck routes super fast (< 50 ms)',
        ],
        donts: [
          'Do not leave Docker’s default **unlimited** JSON log driver running on busy prod servers',
          'Do not make `/health` call external services like Stripe or SendGrid',
          'Do not skip `start_period` on slow-booting frameworks',
        ],
      },
      realWorldCheck: [
        'Run `time docker stop <your-app>` — a graceful `SIGTERM` handler stops in **< 1 second** instead of hanging for 10 seconds!',
        'Verify your live health probe output with `docker inspect --format "{{json .State.Health}}" <your-app>`.',
      ],
      miniQuiz: {
        question: 'A container repeatedly restarts with Exit Code `137`. What should you check first?',
        options: ['Whether `.dockerignore` is missing', 'Whether it was OOMKilled for exceeding its memory limit', 'Whether `EXPOSE` matches the host port'],
        answer: 1,
        explanation: 'Exit code `137` equals `128 + 9 (SIGKILL)`, most commonly caused by the kernel OOM killer.',
      },
    },
    {
      slug: 'cicd-registry-strategy',
      title: 'CI/CD Pipelines & Registry Strategy',
      summary: 'Automate tests, multi-arch builds, BuildKit caching, SBOMs, and safe GHCR pushes inside GitHub Actions.',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 230,
      tags: ['cicd', 'github-actions', 'tagging', 'sbom', 'ghcr'],
      plainEnglish: 'Manually building and uploading Docker images from your laptop is slow and error-prone ("oops, I pushed my uncommitted local file!"). **CI/CD** puts a robot on GitHub that automatically **runs your tests, builds the clean image for both Intel & ARM, attaches an SBOM ingredient label, tags it with the Git commit ID, and uploads it** every single time you merge to `main`.',
      keyTerms: ['buildkit', 'registry', 'tag', 'digest'],
      objectives: [
        'Understand every single step in a production GitHub Actions Docker workflow',
        'Speed up CI dramatically using `cache-from: type=gha`',
        'Use built-in short-lived `GITHUB_TOKEN` permissions instead of static secrets',
      ],
      sections: [
        {
          heading: 'Every Step of a Real GitHub Actions Workflow',
          codeTitle: '.github/workflows/docker.yml',
          codeLang: 'yaml',
          code: `name: Build & Push Docker Image
on:
  push:
    branches: [main]
    tags: ["v*"]

permissions:
  contents: read
  packages: write

jobs:
  docker:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-qemu-action@v3
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}
      - uses: docker/metadata-action@v5
        id: meta
        with:
          images: ghcr.io/\${{ github.repository }}
          tags: |
            type=semver,pattern={{version}}
            type=sha,prefix=sha-
      - uses: docker/build-push-action@v6
        with:
          context: .
          platforms: linux/amd64,linux/arm64
          push: true
          tags: \${{ steps.meta.outputs.tags }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          sbom: true
          provenance: true`,
          breakdown: [
            { token: 'permissions: packages: write', meaning: 'Grants GitHub’s temporary automatic token just enough power to push images to GHCR — no manually created passwords!' },
            { token: 'setup-qemu + setup-buildx', meaning: 'Enables multi-platform builds (`amd64` + `arm64`) on standard GitHub runners.' },
            { token: 'metadata-action', meaning: 'Automatically computes clean tags (`:sha-abc1234` and semver `:1.2.0` on Git tags).' },
            { token: 'cache-from / cache-to: type=gha', meaning: 'Saves BuildKit layers inside GitHub Actions cache so subsequent builds run in seconds!' },
            { token: 'sbom: true / provenance: true', meaning: 'Attaches a full library inventory (SBOM) and build receipt directly to the published image.' },
          ],
        },
      ],
      proTip: 'Always put **`needs: test`** on the Docker publish job so failing tests stop broken commits *before* they ever build or upload an image.',
      dosAndDonts: {
        dos: [
          'Use temporary `GITHUB_TOKEN` / OIDC credentials instead of long-lived personal access tokens',
          'Set `push: false` on Pull Requests so PRs verify the build without overwriting published tags',
          'Enable `mode=max` caching so multi-stage builder layers stay warm too',
        ],
        donts: [
          'Do not build and push production images from a developer’s laptop',
          'Do not overwrite `:latest` from unreviewed feature branches',
          'Do not ignore CVE scan results inside CI pipelines',
        ],
      },
      miniQuiz: {
        question: 'Which tagging strategy guarantees deterministic rollbacks to the exact image deployed last week?',
        options: ['Overwriting `:latest` on every commit', 'Pinning immutable Git SHA or digest tags', 'Using `:dev` for all environments'],
        answer: 1,
        explanation: 'Immutable tags (`:sha-...`) and SHA256 digests (`@sha256:...`) guarantee zero drift and instant rollbacks.',
      },
    },
    {
      slug: 'zero-downtime-blue-green',
      title: 'Zero-Downtime Deploys, Rollbacks & DR',
      summary: 'Update live apps without dropping users — learn Expand-and-Contract DB migrations, `--wait` checks, and 5-second rollbacks.',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 250,
      tags: ['blue-green', 'zero-downtime', 'rollback', 'migrations', 'dr'],
      plainEnglish: 'Imagine repainting a bridge **while cars are driving across it**. If you close the bridge first (`docker compose down`), users hit an error page (**downtime**). Instead, build the new healthy lane first, verify cars drive smoothly across it (**smoke test**), switch traffic over, and always keep the old lane’s exact SHA tag written down so you can flip back in 5 seconds if anything smells funny!',
      keyTerms: ['healthcheck', 'digest', 'volume'],
      objectives: [
        'Run database changes safely while old and new containers overlap (**Expand & Contract**)',
        'Use `docker compose up -d --wait` so broken releases abort cleanly',
        'Automate smoke tests and instant 1-command rollbacks',
      ],
      sections: [
        {
          heading: 'Expand-and-Contract Database Migrations',
          body: 'During a smooth deploy, old and new versions of your code briefly share the **exact same database**. If you delete or rename a column immediately, the old running container crashes! Follow 3 calm steps instead:\n\n1. **Expand**: Add the new column (`full_name`) as *nullable* — old code ignores it safely.\n2. **Transition**: Deploy new code writing to both old and new columns; backfill existing rows.\n3. **Contract**: Only *after* every container uses `full_name`, drop the old column in a later release.',
        },
        {
          heading: 'Atomic Deploy & Auto-Rollback Script',
          codeTitle: 'deploy.sh',
          codeLang: 'bash',
          code: `PREV_TAG=$(cat .current_tag 2>/dev/null || echo "")
NEW_TAG="sha-9f4c2ab"

APP_TAG="$NEW_TAG" docker compose -f compose.prod.yaml pull
APP_TAG="$NEW_TAG" docker compose -f compose.prod.yaml up -d --wait

if curl -fsS https://app.example.com/api/health > /dev/null; then
  echo "$NEW_TAG" > .current_tag
  echo "✅ Deployed $NEW_TAG cleanly!"
else
  echo "❌ Smoke test failed — rolling back to $PREV_TAG!"
  APP_TAG="$PREV_TAG" docker compose -f compose.prod.yaml up -d --wait
  exit 1
fi`,
          breakdown: [
            { token: 'PREV_TAG=...', meaning: 'Remembers the last known healthy commit SHA tag before touching anything.' },
            { token: 'pull (before up)', meaning: 'Downloads the full image first so the switch itself takes only ~1 second instead of waiting on a slow download.' },
            { token: '--wait', meaning: 'Blocks until every service passes its `HEALTHCHECK` — fails immediately if the new container crashes on startup!' },
            { token: 'curl -fsS .../api/health', meaning: 'Real end-to-end smoke check through HTTPS. `-f` fails on 4xx/5xx, `-sS` stays quiet unless there is an error.' },
          ],
        },
      ],
      proTip: 'Schedule a **quarterly restore drill**: download last night’s database backup into a throwaway Postgres container and run a quick `SELECT count(*)`. An untested backup is just a wish!',
      dosAndDonts: {
        dos: [
          'Pull the new image **before** recreating containers to minimize swap time',
          'Store the last healthy immutable SHA tag so rollback takes seconds',
          'Automate encrypted off-site backups (S3 / R2 / Backblaze B2)',
        ],
        donts: [
          'Do not run `docker compose down` before `up` during a live deploy — that forces downtime!',
          'Do not drop or rename live database columns in the same release as app code changes',
          'Do not deploy without a working healthcheck and smoke check',
        ],
      },
      miniQuiz: {
        question: 'In an Expand-and-Contract zero-downtime migration, when is it safe to drop an obsolete database column?',
        options: ['Before deploying the new application code', 'In a follow-up release after ALL running containers stop reading/writing it', 'During peak traffic'],
        answer: 1,
        explanation: 'Wait until no old or rolling containers reference the column before dropping it.',
      },
    },
    {
      slug: 'orchestration-and-internals',
      title: 'Orchestration & Container Internals',
      summary: 'See the entire stack under `docker run` (`dockerd` → `containerd` → `runc` → OverlayFS) and pick the simplest orchestrator for your team.',
      duration: '14 min',
      difficulty: 'Advanced',
      xp: 260,
      tags: ['internals', 'containerd', 'runc', 'overlayfs', 'kubernetes'],
      diagram: 'docker-internals',
      plainEnglish: 'When you type `docker run nginx`, a relay team passes the baton behind the scenes: **You (`docker` CLI)** hand the order to the **Manager (`dockerd`)** → who passes it to the **Warehouse Supervisor (`containerd`)** → who hands it to the **Builder (`runc`)** → who asks the **Linux Kernel** to lock off a private room (namespaces + cgroups) and launch `nginx`. Because everyone speaks the same open **OCI** language, your images run anywhere — Docker, AWS, Google Cloud Run, or Kubernetes!',
      keyTerms: ['oci-internals', 'daemon', 'namespaces', 'cgroups', 'layer'],
      objectives: [
        'Trace `docker run nginx` step by step from CLI down to the Linux kernel',
        'Understand OverlayFS (`lowerdir`, `upperdir`, `merged`) in plain words',
        'Choose Compose, Cloud Run/ECS, Swarm, or Kubernetes pragmatically',
      ],
      sections: [
        {
          heading: 'OverlayFS Copy-on-Write (No More Mystery!)',
          body: 'Ever wondered how Docker starts a container in 100 ms without copying a 500 MB image? Linux **OverlayFS** stacks three views:\n• **`lowerdir`**: All read-only image layers stacked neatly underneath (never modified!).\n• **`upperdir`**: One tiny empty writable layer created for this specific container.\n• **`merged`**: The single combined folder your app sees.\n\nWhen your app reads a file, it reads straight from `lowerdir`. When your app *edits* a file, Linux copies **just that one file** up into `upperdir` ("Copy-on-Write"). Fast, space-saving, and completely isolated!',
          callout: {
            type: 'info',
            title: 'Why Docker Skills Transfer Everywhere',
            text: 'Because Docker images follow the open **OCI** standard, every single Dockerfile and optimization you learned works seamlessly on **Podman, Kubernetes, AWS ECS/Fargate, Google Cloud Run, Fly.io, and Railway**!',
          },
        },
        {
          heading: 'See the Real Internals on Your Own Machine',
          body: 'You can actually inspect which OCI runtime, storage driver (`overlay2`), and cgroups version your Docker Engine uses right now:',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker info --format 'Storage={{.Driver}}  Cgroup={{.CgroupVersion}}  Runtime={{.DefaultRuntime}}'
docker inspect web --format '{{.GraphDriver.Data.MergedDir}}'`,
          breakdown: [
            { token: 'Storage={{.Driver}}', meaning: 'Shows your Copy-on-Write filesystem driver (almost always `overlay2` on modern Linux).' },
            { token: 'Cgroup={{.CgroupVersion}}', meaning: 'Shows whether your kernel enforces limits using modern `cgroups v2` (standard) or legacy `v1`.' },
            { token: 'Runtime={{.DefaultRuntime}}', meaning: 'Typically prints `runc` — the OCI tool actually creating namespaces & launching your app!' },
            { token: 'MergedDir', meaning: 'Prints the exact OverlayFS unified folder combining read-only `lowerdir` layers with the container’s writable `upperdir`.' },
          ],
        },
        {
          heading: 'Pick the Simplest Orchestrator That Fits',
          table: {
            headers: ['Tool', 'Best Fit', 'Ops Complexity'],
            rows: [
              ['Docker Compose', 'Single-server apps, side projects, staging, SaaS MVPs', 'Low — 1 clean YAML file'],
              ['Managed Containers (Cloud Run / ECS)', 'Hands-off autoscaling straight from your image', 'Very Low'],
              ['Docker Swarm', 'Small multi-server teams wanting built-in clustering', 'Low–Medium'],
              ['Kubernetes (K8s)', 'Large distributed systems, strict multi-team RBAC & CRDs', 'High — dedicated platform team'],
            ],
          },
        },
      ],
      proTip: 'You do **not** need Kubernetes to look professional! Shipping a rock-solid, hardened Compose stack or Cloud Run service that costs $10/month and sleeps peacefully at 3 AM beats an over-engineered cluster every single day.',
      dosAndDonts: {
        dos: [
          'Keep containers stateless (store DB, uploads, and sessions externally) so scaling is effortless',
          'Start with Docker Compose or managed containers until you genuinely hit single-host limits',
          'Revisit the security & caching checklists before every major production launch',
        ],
        donts: [
          'Do not adopt self-hosted Kubernetes for a tiny 2-person app just because it is trendy',
          'Do not store user sessions in container RAM if you plan to run multiple replicas',
          'Do not forget your container images are portable OCI artifacts — avoid unnecessary lock-in',
        ],
      },
      miniQuiz: {
        question: 'Which OCI component directly invokes Linux syscalls to create namespaces and launch the container process?',
        options: ['docker CLI', 'runc', 'Docker Hub'],
        answer: 1,
        explanation: '`runc` is the low-level OCI container runtime responsible for spawning isolated Linux processes using namespaces and cgroups.',
      },
    },
    {
      slug: 'ai-llm-gpu-containers',
      title: 'AI / LLM & GPU Containers (Ollama & PyTorch)',
      summary: 'Run local LLMs and ML models at full GPU speed with `--gpus all`, NVIDIA Container Toolkit, and persistent model weight volumes.',
      duration: '12 min',
      difficulty: 'Advanced',
      xp: 240,
      tags: ['ai', 'llm', 'gpu', 'ollama', 'pytorch', 'nvidia'],
      plainEnglish: 'Out of the box, a Docker container only sees your **CPU** — it cannot see your expensive NVIDIA graphics card (**GPU**). Installing the **NVIDIA Container Toolkit** and adding **`--gpus all`** hands the GPU straight to the container so AI models like Llama/Qwen/Mistral or PyTorch run **20–50× faster**! And mounting a **named volume** keeps 5–20 GB model weights safe so you never re-download them.',
      keyTerms: ['gpu-passthrough', 'volume', 'cgroups'],
      objectives: [
        'Pass NVIDIA GPUs into containers safely with `--gpus all` or Compose `reservations.devices`',
        'Persist multi-gigabyte LLM/HuggingFace model caches in named volumes',
        'Expose local Ollama behind an internal Compose network safely',
      ],
      sections: [
        {
          heading: 'Verify GPU Access & Run Local Ollama',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `# 1. Sanity-check GPU visibility inside Docker
docker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi

# 2. Run Ollama with GPU + persistent model volume
docker run -d --name ollama --gpus all \\
  -v ollama_models:/root/.ollama \\
  -p 127.0.0.1:11434:11434 \\
  ollama/ollama:latest`,
          breakdown: [
            { token: '--gpus all', meaning: 'Exposes host NVIDIA GPUs (CUDA drivers & device files) into the container via NVIDIA Container Toolkit.' },
            { token: 'nvidia-smi', meaning: 'Prints GPU model, VRAM usage, and CUDA version — instant proof GPU passthrough works!' },
            { token: '-v ollama_models:/root/.ollama', meaning: 'Saves downloaded LLM weights (often 4–20 GB!) outside the container so upgrading Ollama never wipes your models.' },
            { token: '127.0.0.1:11434:11434', meaning: 'Keeps your local AI API strictly private on your own computer instead of open to the whole network.' },
          ],
        },
        {
          heading: 'GPU Reservation in Docker Compose',
          codeTitle: 'compose.yaml (AI Stack)',
          codeLang: 'yaml',
          code: `services:
  ollama:
    image: ollama/ollama:latest
    volumes:
      - ollama_models:/root/.ollama
    ports:
      - "127.0.0.1:11434:11434"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]

volumes:
  ollama_models:`,
          breakdown: [
            { token: 'driver: nvidia', meaning: 'Tells Compose to wire up the NVIDIA Container Toolkit device runtime.' },
            { token: 'capabilities: [gpu]', meaning: 'Explicitly grants GPU compute access without needing unsafe `--privileged` mode!' },
          ],
        },
      ],
      proTip: 'On **PyTorch / DataLoader** containers, pass `--shm-size=2g` (`shm_size: "2gb"` in Compose) — Docker’s tiny default 64 MB `/dev/shm` crashes multi-worker training runs!',
      dosAndDonts: {
        dos: [
          'Always mount `/root/.ollama` or `/root/.cache/huggingface` in a named volume',
          'Use `--gpus all` (or Compose `devices`) instead of `--privileged`',
          'Bump `shm_size` for multi-worker PyTorch training jobs',
        ],
        donts: [
          'Do not bake 10 GB model weights directly inside a `Dockerfile` `COPY` layer',
          'Do not expose port `11434` publicly without authentication in front',
          'Do not assume macOS Apple Silicon (Metal) GPUs pass into Linux Docker VMs — run Ollama natively on macOS and reach it via `host.docker.internal:11434`',
        ],
      },
      realWorldCheck: [
        'On Linux/WSL2 with an NVIDIA GPU, run `nvidia-smi` inside a throwaway CUDA container to confirm drivers match.',
        'Pull a small test model (`docker exec -it ollama ollama run llama3.2:1b`) and confirm it stays cached after `docker restart ollama`.',
      ],
      miniQuiz: {
        question: 'Why should you mount `/root/.ollama` as a named volume when running Ollama in Docker?',
        options: ['It doubles GPU VRAM', 'It preserves multi-GB downloaded model weights across container upgrades and restarts', 'NVIDIA requires it to start'],
        answer: 1,
        explanation: 'Without a named volume, deleting the container to upgrade Ollama wipes every downloaded model weight.',
      },
    },
    {
      slug: 'compose-to-kubernetes-bridge',
      title: 'From Docker Compose to Kubernetes: Practical Bridge',
      summary: 'Stop being intimidated by Kubernetes — translate every single `compose.yaml` concept straight into its K8s equivalent side by side.',
      duration: '13 min',
      difficulty: 'Advanced',
      xp: 250,
      tags: ['kubernetes', 'k8s', 'compose', 'deployment', 'ingress', 'pvc'],
      plainEnglish: 'Everything you learned in **Docker Compose** transfers almost **1-to-1** to **Kubernetes (K8s)** — Kubernetes just splits that single `compose.yaml` file into separate building blocks so multiple servers can scale and heal each app independently. Once you see the side-by-side translation table, Kubernetes stops feeling alien immediately!',
      keyTerms: ['kubernetes', 'oci-internals', 'volume', 'env-var', 'healthcheck'],
      objectives: [
        'Translate every major `compose.yaml` block directly into its Kubernetes object',
        'Read a simple Kubernetes `Deployment` + `Service` YAML without confusion',
        'Know when staying on Compose is smarter than migrating to K8s',
      ],
      sections: [
        {
          heading: 'Compose → Kubernetes Cheat Map',
          table: {
            headers: ['Docker Compose Concept', 'Kubernetes Equivalent', 'Plain-English Job'],
            rows: [
              ['`services.api`', '`Deployment` + `Pod`', 'Keeps `N` healthy copies of your container running across servers'],
              ['Compose DNS (`http://api:3000`)', '`Service` (`ClusterIP`)', 'Stable internal name & load-balancer pointing at healthy Pods'],
              ['Caddy / Nginx front door', '`Ingress` (or Gateway API)', 'Public HTTPS routing from domain names to internal Services'],
              ['`environment:` (non-secret)', '`ConfigMap`', 'Shareable plain-text runtime settings'],
              ['`.env` passwords / tokens', '`Secret`', 'Sensitive runtime credentials injected separately from images'],
              ['`volumes: pgdata:`', '`PersistentVolumeClaim` (`PVC`)', 'Persistent storage surviving Pod restarts/reschedules'],
              ['`healthcheck:`', '`livenessProbe` + `readinessProbe`', 'Decides when to restart stuck Pods vs pause traffic'],
            ],
          },
        },
        {
          heading: 'Minimal Side-by-Side Example (`Deployment` + `Service`)',
          codeTitle: 'api.k8s.yaml',
          codeLang: 'yaml',
          code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: ghcr.io/org/api:sha-9f4c2ab
          ports: [{ containerPort: 3000 }]
          resources:
            limits: { memory: "512Mi", cpu: "1000m" }
---
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector: { app: api }
  ports: [{ port: 3000, targetPort: 3000 }]`,
          breakdown: [
            { token: 'replicas: 3', meaning: 'Runs **3 identical copies** of your container simultaneously — if one crashes or a server dies, K8s immediately starts a replacement!' },
            { token: 'image: ghcr.io/org/api:sha-...', meaning: 'The **exact same OCI image** you built with Docker — zero Dockerfile changes needed!' },
            { token: 'cpu: "1000m"', meaning: '1000 millicores = 1 full CPU core (identical to `cpus: "1.0"` in Compose).' },
            { token: 'kind: Service', meaning: 'Gives all 3 `api` Pods one stable DNS name (`http://api:3000`) and balances traffic across them.' },
          ],
        },
      ],
      proTip: 'You can inspect a rough starter conversion of any Compose file using **`kompose convert`**, and practice K8s locally right inside **Docker Desktop → Settings → Kubernetes** (or `kind` / `k3d`) with zero cloud cost!',
      dosAndDonts: {
        dos: [
          'Reuse the **exact same hardened OCI images** built in Docker — K8s runs them directly',
          'Always separate `readinessProbe` (can handle traffic?) from `livenessProbe` (needs restart?)',
          'Test locally with `kind`, `k3d`, or Docker Desktop Kubernetes before paying for managed clusters',
        ],
        donts: [
          'Do not migrate off Compose unless you genuinely need multi-server failover or high replica autoscaling',
          'Do not deploy `:latest` tags in Kubernetes `Deployment` manifests — always pin immutable SHA tags',
          'Do not treat `kompose convert` output as production-ready without reviewing security & probes',
        ],
      },
      realWorldCheck: [
        'Enable Kubernetes in Docker Desktop (or install `kind`), run `kubectl apply -f api.k8s.yaml`, and watch 3 Pods come online with `kubectl get pods`.',
        'Delete one Pod manually (`kubectl delete pod <name>`) and watch K8s instantly replace it to keep `replicas: 3`!',
      ],
      miniQuiz: {
        question: 'Which Kubernetes object provides a stable internal DNS name and load-balances traffic across multiple replicas of a `Deployment`?',
        options: ['ConfigMap', 'Service', 'PersistentVolumeClaim'],
        answer: 1,
        explanation: 'A Kubernetes `Service` creates a stable DNS name and virtual IP forwarding traffic to all healthy matching Pods.',
      },
    },
  ],
};
