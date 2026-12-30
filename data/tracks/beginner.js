/**
 * Track 1: Beginner — Container Foundations (8 deeply explained, zero-confusion lessons).
 * Every lesson includes Plain English analogy, Key Terms, flag/line Breakdowns, Pro Tip & Do's/Don'ts.
 */
'use strict';

module.exports = {
  id: 'beginner',
  title: 'Beginner',
  subtitle: 'Container Foundations',
  description: 'Zero prior Docker experience needed. Every term, flag, and line of code is explained in plain English with everyday analogies.',
  color: '#0ea5e9',
  badge: 'Track 01 · Beginner',
  estimatedHours: '4.5 hrs',
  commonMistakes: [
    { title: 'Expecting EXPOSE 3000 to open the port', fix: '`EXPOSE` is documentation only — always pass `-p 3000:3000` on `docker run` so your browser can reach it.' },
    { title: 'App binds to 127.0.0.1 inside the container', fix: 'Listen on `0.0.0.0` so Docker port forwarding can deliver traffic from your laptop into the container.' },
    { title: 'Forgetting .dockerignore', fix: 'Exclude `node_modules`, `.git`, and `.env` before running `docker build` so builds stay fast and never leak secrets.' },
    { title: 'Using bare :latest tags in Dockerfiles', fix: 'Pin a specific version like `node:22-alpine` so everyone gets the exact same software today and next year.' },
  ],
  interviewQuestions: [
    { q: 'How is a Docker container different from a Virtual Machine?', a: 'Containers share the host Linux kernel using namespaces (isolation) and cgroups (limits), starting in milliseconds with far less disk and RAM overhead than a VM booting its own guest OS.' },
    { q: 'What is the difference between COPY and ADD in a Dockerfile?', a: '`COPY` simply copies local files and is predictable. `ADD` also auto-extracts local tarballs and fetches URLs; prefer `COPY` unless you explicitly need tarball extraction.' },
    { q: 'How do CMD and ENTRYPOINT work together?', a: '`ENTRYPOINT` defines the fixed executable, while `CMD` supplies default arguments that users can easily override at `docker run` time.' },
  ],
  lessons: [
    {
      slug: 'what-is-docker',
      title: 'What is Docker & Containers?',
      summary: 'Learn what Docker actually is in plain English, why developers love it, and run your very first container.',
      duration: '10 min',
      difficulty: 'Beginner',
      xp: 100,
      tags: ['intro', 'containers', 'vm', 'namespaces'],
      diagram: 'vm-vs-container',
      plainEnglish: 'Imagine you bake a cake at home and it comes out perfect, then you try baking the same recipe in a friend’s kitchen — different oven, slightly different flour, and it collapses. **Docker solves this for software.** Instead of sending just your code ("the recipe") and hoping your friend’s computer has the exact right Python/Node version and system files, Docker packs your code **plus the exact mini-kitchen it needs** into one sealed box called a **container**. It runs the exact same way on your laptop, your teammate’s Mac, and a cloud server.',
      keyTerms: ['container', 'image', 'kernel', 'namespaces', 'cgroups', 'cli', 'daemon'],
      objectives: [
        'Explain in simple words why software breaks across different computers and how Docker fixes it',
        'Understand the difference between a Virtual Machine and a Docker container',
        'Run your very first command (`docker run --rm hello-world`) and know what every word means',
      ],
      sections: [
        {
          heading: 'Why Software Breaks ("It Works on My Machine")',
          body: 'An app never runs completely alone. A Node.js website needs a specific Node version, installed packages (`node_modules`), system libraries, and environment settings. Even one small mismatch between your laptop and a production server causes cryptic crashes.\n\n**Docker fixes this by packaging everything together:** your code, its exact runtime version, and its libraries travel inside one standardized box called a **container**. If it works inside the box on your laptop, it works identically everywhere.',
          callout: {
            type: 'tip',
            title: 'The Shipping Container Analogy',
            text: 'Before 1956, loading a cargo ship meant carrying loose sacks, barrels, and crates by hand. Standard metal shipping containers let cranes lift *anything* identically. Docker does the exact same thing for software.',
          },
        },
        {
          heading: 'Containers vs. Virtual Machines (Simple Comparison)',
          body: 'You might have heard of Virtual Machines (VMs) like VirtualBox or VMware. A VM pretends to be a whole separate computer — it boots an entire second operating system (called a **guest OS**), which eats gigabytes of disk and takes 30–90 seconds to start.\n\nA **Docker container** is much smarter: it borrows the main operating system engine (the **kernel**) from your computer instead of booting a second one. Two built-in Linux features keep containers safe and separate:\n• **Namespaces**: give each container its own private view of files, programs, and network (like frosted-glass cubicles in one office).\n• **cgroups** (control groups): cap how much CPU and RAM a container may use (like an electricity meter so one app cannot drain the whole machine).',
          table: {
            headers: ['Feature', 'Virtual Machine (VM)', 'Docker Container'],
            rows: [
              ['Startup time', '30–90 seconds', 'Under 1 second (50–500 ms)'],
              ['Disk size', 'Several GBs each', 'Usually 10–150 MB'],
              ['Operating system', 'Full separate guest OS inside every VM', 'Shares the host OS kernel'],
              ['Memory overhead', 'High (each OS needs its own RAM)', 'Very low (just your app)'],
              ['Best for', 'Running completely different OSes', 'Shipping & scaling apps fast'],
            ],
          },
        },
        {
          heading: 'Run Your Very First Container',
          body: 'Open your terminal (Command Prompt / PowerShell on Windows, Terminal on Mac/Linux) and run these two commands. Don’t worry — `hello-world` is tiny (about 13 KB) and changes nothing on your computer.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker version
docker run --rm hello-world`,
          tryCmd: 'docker run --rm hello-world',
          breakdown: [
            { token: 'docker version', meaning: 'Checks that both the CLI (what you type) and the Docker daemon (the background engine) are installed and talking.' },
            { token: 'docker run', meaning: 'Tells Docker: "Create and start a container from the image I name next."' },
            { token: '--rm', meaning: 'Short for "remove when done." Automatically deletes the container once it finishes printing so it does not leave junk behind.' },
            { token: 'hello-world', meaning: 'The name of a tiny official test image stored on Docker Hub. If it is not on your laptop yet, Docker downloads it automatically.' },
          ],
        },
      ],
      proTip: 'On **macOS and Windows**, Linux containers cannot talk directly to a Mac/Windows kernel — so Docker Desktop quietly runs a tiny hidden Linux VM in the background for you. You never have to manage it yourself!',
      dosAndDonts: {
        dos: [
          'Keep one main job per container (for example: one for your API, one for your database)',
          'Use `--rm` for quick experiments so stopped test containers clean themselves up',
          'Think of containers as disposable — replace them instead of hand-editing them',
        ],
        donts: [
          'Do not install an SSH server inside containers just to peek in — use `docker exec` instead',
          'Do not save important user uploads strictly inside a container without a volume',
          'Do not panic if a command downloads layers the first time — Docker caches them afterward',
        ],
      },
      realWorldCheck: [
        'Run `docker version` in your real terminal and confirm both **Client** and **Server** versions appear.',
        'Run `docker run --rm hello-world` and spot the line confirming your container exited cleanly and was auto-removed.',
      ],
      miniQuiz: {
        question: 'Which two Linux kernel primitives power container isolation and resource limits?',
        options: ['Hypervisors and snapshots', 'Namespaces and cgroups', 'BIOS and swap files'],
        answer: 1,
        explanation: 'Namespaces isolate visibility (files, processes, network), while cgroups enforce CPU, memory, and I/O limits.',
      },
    },
    {
      slug: 'docker-desktop-vs-engine',
      title: 'Docker Desktop, Engine & First Setup',
      summary: 'Know exactly what to install on Linux, macOS, or Windows — and understand what the daemon, CLI, and contexts do.',
      duration: '10 min',
      difficulty: 'Beginner',
      xp: 110,
      tags: ['setup', 'install', 'wsl2', 'linux', 'context'],
      plainEnglish: 'Docker actually has **two halves**: the **CLI** (the `docker` command you type) and the **Engine/Daemon** (the invisible worker program running in the background that does the heavy lifting). On Mac and Windows, **Docker Desktop** installs both halves plus a friendly control panel app. On Linux, you just install **Docker Engine** directly because Linux already has the right kernel.',
      keyTerms: ['cli', 'daemon', 'kernel'],
      objectives: [
        'Know the exact right Docker setup for Linux, macOS, and Windows (WSL2)',
        'Understand why Linux sometimes asks for `sudo` and how the `docker` group works',
        'Read the output of `docker info` and `docker context ls` without confusion',
      ],
      sections: [
        {
          heading: 'What Should You Install on Your Computer?',
          body: 'Pick your operating system below. All three give you the exact same `docker` commands taught in this course.',
          table: {
            headers: ['OS', 'What to Install', 'Why & Key Tip'],
            rows: [
              ['Linux (Ubuntu, Debian, Fedora)', 'Docker Engine (`docker-ce`) + Compose plugin', 'Runs natively on the Linux kernel — fastest speed and lowest memory usage.'],
              ['macOS (Intel or Apple Silicon)', 'Docker Desktop (or Colima / OrbStack)', 'Includes a friendly GUI and hidden Linux VM. Give it 4–6 GB RAM in Settings.'],
              ['Windows 10 / 11', 'Docker Desktop with **WSL2** enabled', 'WSL2 puts a real fast Linux kernel inside Windows. Keep your code inside the WSL2 home folder (`~/code`)!'],
            ],
          },
        },
        {
          heading: 'Checking Your Installation & Docker Contexts',
          body: 'A **context** simply tells the `docker` CLI *which* Docker daemon to talk to — usually the one on your own laptop (`default` or `desktop-linux`), though later you can even point it at a remote server over SSH.',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker info
docker context ls
sudo usermod -aG docker $USER
docker system df`,
          tryCmd: 'docker info',
          breakdown: [
            { token: 'docker info', meaning: 'Prints a health summary: how many containers/images exist, available CPUs and RAM, storage driver, and engine version.' },
            { token: 'docker context ls', meaning: 'Lists every Docker engine your CLI knows about. The one marked with `*` is currently active.' },
            { token: 'sudo usermod -aG docker $USER', meaning: '**Linux only.** Adds your user account (`$USER`) to the `docker` group so you stop typing `sudo` before every command. Log out and back in afterward to activate it.' },
            { token: 'docker system df', meaning: '"Disk Free" — shows exactly how much hard-drive space your Docker images, containers, and volumes use.' },
          ],
        },
        {
          heading: 'Why WSL2 Path Location Matters on Windows',
          body: 'On Windows, `C:\\Users\\You\\project` is a Windows NTFS folder. When a Linux container reads thousands of tiny files (`node_modules`) from `/mnt/c/...`, Windows and Linux have to translate every file read — making builds 5–10× slower! Putting your code inside WSL2’s own Linux folder (`/home/you/projects`) removes that bottleneck completely.',
        },
      ],
      proTip: 'Ever run `docker ps` and wonder "where did my containers go?!" Run `docker context ls` first — you may be accidentally pointing at a different context (like `default` instead of `desktop-linux`).',
      dosAndDonts: {
        dos: [
          'Use modern Compose syntax: `docker compose` (with a **space**, not a hyphen)',
          'Store code inside WSL2’s Linux filesystem (`~/projects`) when working on Windows',
          'Check `docker system df` occasionally so you know when to clean unused images',
        ],
        donts: [
          'Do not install old `docker-compose` v1 (with a hyphen) — it is deprecated',
          'Do not add untrusted users to the Linux `docker` group (it effectively gives full admin/root power)',
          'Do not set Docker Desktop memory too high on an 8 GB laptop — 3–4 GB leaves room for your browser & editor',
        ],
      },
      realWorldCheck: [
        'Run `docker context ls` and verify which context has the `*` active marker.',
        'Run `docker compose version` (with a space!) and `docker system df` to confirm Compose v2 works and see disk usage.',
      ],
      miniQuiz: {
        question: 'On Windows with WSL2, where should you store your project code for the fastest Docker bind-mount performance?',
        options: ['Inside `C:\\Users\\Desktop`', 'Inside the WSL2 Linux filesystem (e.g. `~/projects`)', 'On a USB flash drive'],
        answer: 1,
        explanation: 'Avoiding cross-OS NTFS-to-Linux translation dramatically speeds up file watching, `npm install`, and hot reloading.',
      },
    },
    {
      slug: 'images-containers-registries',
      title: 'Images, Containers & Registries',
      summary: 'Finally understand the difference between an image, a container, a layer, a registry, and a tag — zero guesswork.',
      duration: '11 min',
      difficulty: 'Beginner',
      xp: 120,
      tags: ['images', 'layers', 'registry', 'docker-hub'],
      diagram: 'image-layers',
      plainEnglish: 'Think of a **cookie cutter** and **cookies**. The **Image** is the metal cookie cutter — it never changes (it is *immutable*). A **Container** is one cookie you stamped out — you can bite it, ice it, or throw it away, and the cutter stays untouched. A **Registry** (like Docker Hub) is simply the online store where you download ready-made cookie cutters.',
      keyTerms: ['image', 'container', 'layer', 'registry', 'repository', 'tag', 'immutable', 'ephemeral'],
      objectives: [
        'Explain the difference between an **image** (blueprint) and a **container** (running instance)',
        'Understand how stacked **layers** save gigabytes of disk space',
        'Read any image name like `docker.io/library/nginx:1.27-alpine` effortlessly',
      ],
      sections: [
        {
          heading: 'How Image Layers Save Disk Space',
          body: 'An image is not one giant blob — it is built like a stack of clear plastic sheets called **layers**. Bottom layers hold tiny OS files, middle layers hold Node or Python, and the top layer holds your app code.\n\nWhen you start a container, Docker puts one thin **writable scratchpad layer** on top. If you launch 10 containers from `nginx:alpine`, all 10 share the exact same read-only base layers underneath — using almost no extra disk space!',
        },
        {
          heading: 'How to Read Any Image Name',
          body: 'Take the full name `docker.io/library/nginx:1.27-alpine` and split it into 3 pieces:\n• **Registry** (`docker.io`): the website hosting the image (Docker Hub is the default if you omit it).\n• **Repository** (`library/nginx`): the specific app (`library/` means an official Docker image).\n• **Tag** (`:1.27-alpine`): the version label after the colon. Here `1.27` is the Nginx version and `alpine` means built on tiny Alpine Linux (~5 MB).',
          callout: {
            type: 'warning',
            title: 'What happens if you leave off the :tag?',
            text: 'Docker silently adds `:latest`. Today `:latest` might be Node 22; next year it could silently become Node 24 and break your app without warning. Always write a specific version tag!',
          },
        },
        {
          heading: 'Pulling & Inspecting Images',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker pull nginx:1.27-alpine
docker images
docker history nginx:1.27-alpine`,
          tryCmd: 'docker pull nginx:alpine',
          breakdown: [
            { token: 'docker pull nginx:1.27-alpine', meaning: 'Downloads the image layers from Docker Hub onto your computer so you can start containers instantly (even offline later).' },
            { token: 'docker images', meaning: 'Lists every image currently saved on your computer, showing its name (REPOSITORY), version (TAG), short ID, and total size.' },
            { token: 'docker history nginx:1.27-alpine', meaning: 'Shows every stacked layer inside that image and how many MB each layer added — super handy when shrinking bloated images!' },
          ],
        },
      ],
      proTip: 'Before using any unfamiliar image from Docker Hub, look for the **Official Image** badge or **Verified Publisher** badge — they are maintained directly by the project authors and scanned for known security bugs.',
      dosAndDonts: {
        dos: [
          'Always specify an explicit tag like `postgres:16-alpine` or `nginx:1.27-alpine`',
          'Check `docker history <image>` whenever an image looks unexpectedly huge',
          'Remember deleting a container leaves its image cached for instant reuse next time',
        ],
        donts: [
          'Do not rely on bare `:latest` in team projects or production',
          'Do not expect edits inside one running container to update the original image',
          'Do not pull abandoned images from unknown personal Docker Hub accounts',
        ],
      },
      miniQuiz: {
        question: 'What happens to files written inside a container’s writable layer when the container is removed?',
        options: ['They are pushed back to Docker Hub', 'They are permanently deleted with the container', 'They remain inside the base image'],
        answer: 1,
        explanation: 'A container’s thin writable layer dies with the container (it is ephemeral). Use volumes or bind mounts to keep data permanently.',
      },
    },
    {
      slug: 'essential-cli-commands',
      title: 'Essential Docker CLI Commands',
      summary: 'Learn the 10 everyday Docker commands with every single flag (`-d`, `-it`, `-p`, `--name`, `--rm`, `-f`) clearly decoded.',
      duration: '13 min',
      difficulty: 'Beginner',
      xp: 140,
      tags: ['cli', 'run', 'logs', 'exec', 'ps', 'stats'],
      plainEnglish: 'Most Docker commands follow one simple English sentence: **`docker <action> [options] <target>`**. Think of options (flags starting with `-` or `--`) like checkboxes you tick before launching — "run in background? (`-d`)", "give it a nickname? (`--name web`)", "delete when finished? (`--rm`)".',
      keyTerms: ['cli', 'tty', 'stdin-stdout', 'ephemeral', 'port-mapping'],
      objectives: [
        'Know what `-d`, `-i`, `-t`, `-p`, `--name`, and `--rm` actually stand for',
        'Know the exact difference between `docker run` and `docker exec`',
        'View logs, inspect live CPU/RAM, copy files, and safely stop/remove containers',
      ],
      sections: [
        {
          heading: 'Starting Containers: Background (`-d`) vs. Interactive (`-it`)',
          body: 'When starting a **web server or database**, you want it running quietly in the background while you keep using your terminal — that is `-d` (detached). When starting a **quick shell** to look around inside Linux, you want your keyboard plugged in — that is `-it` (interactive + terminal screen).',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -d --name web -p 8080:80 nginx:alpine
docker ps -a
docker run -it --rm alpine sh`,
          tryCmd: 'docker run -d --name web -p 8080:80 nginx:alpine',
          breakdown: [
            { token: '-d', meaning: '**Detached mode** — runs the container in the background and gives your terminal prompt back immediately.' },
            { token: '--name web', meaning: 'Gives the container the easy nickname `web` instead of a random name like `sleepy_tesla`.' },
            { token: '-p 8080:80', meaning: '**Port mapping** — connects `localhost:8080` on your computer (left) to port `80` inside Nginx (right).' },
            { token: 'docker ps -a', meaning: '`ps` = "process status" (lists running containers). Adding `-a` ("all") also shows stopped/crashed ones!' },
            { token: '-it', meaning: '`-i` keeps your keyboard input connected (`stdin`); `-t` draws a neat terminal screen (`TTY`). Use both together to type commands inside a container.' },
            { token: '--rm', meaning: 'Auto-deletes the container the moment you type `exit`.' },
            { token: 'alpine sh', meaning: 'Runs the lightweight `sh` shell inside a tiny Alpine Linux container.' },
          ],
        },
        {
          heading: 'Observing, Talking To & Cleaning Up Containers',
          body: 'A huge beginner win is learning the difference between `docker run` and `docker exec`:\n• **`docker run`** always creates a **brand-new** container.\n• **`docker exec`** steps **inside an already running** container (like knocking on the door of a house that is already built).',
          table: {
            headers: ['Command', 'Plain-English Meaning'],
            rows: [
              ['docker logs -f --tail 50 web', 'Show the last 50 log lines of `web` and `-f` **follow** new ones live (Ctrl+C stops watching).'],
              ['docker exec -it web sh', 'Open a shell inside the **already running** container `web`.'],
              ['docker inspect web', 'Print every technical detail (IP address, mounted folders, env vars, crash reason) as JSON.'],
              ['docker stats --no-stream', 'Show a quick snapshot of CPU and RAM usage for every running container.'],
              ['docker cp web:/etc/nginx/nginx.conf .', 'Copy a file out of `web` into your current folder (`.`).'],
              ['docker stop web', 'Politely ask `web` to shut down cleanly.'],
              ['docker rm web', 'Delete the stopped container `web` (add `-f` to force-delete while still running).'],
              ['docker system prune', 'Safely sweep away stopped containers and unused leftover layers to free disk space.'],
            ],
          },
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker logs -f --tail 50 web
docker stats --no-stream`,
          tryCmd: 'docker logs web',
          breakdown: [
            { token: '-f', meaning: '**Follow** — keeps streaming new log lines as they arrive, just like watching a live news ticker.' },
            { token: '--tail 50', meaning: 'Skips old history and shows only the most recent 50 lines so your terminal stays fast.' },
            { token: '--no-stream', meaning: 'Prints one snapshot of CPU/RAM usage and exits immediately instead of looping forever.' },
          ],
        },
      ],
      proTip: 'You can press **Ctrl+C** while watching `docker logs -f` — it only stops *watching* the logs on your screen; the container itself keeps running safely in the background!',
      dosAndDonts: {
        dos: [
          'Always give long-running containers a clear `--name` so logs and stop commands stay readable',
          'Run `docker stop web` before `docker rm web` so apps/databases save their work cleanly',
          'Use `--tail 100` on busy services so old log history does not flood your screen',
        ],
        donts: [
          'Do not run `docker system prune -a --volumes` unless you are 100% sure you want to delete ALL unused volumes!',
          'Do not use `docker run` when you meant `docker exec` on an existing container',
          'Do not forget `-p HOST:CONTAINER` order — your computer’s port ALWAYS goes on the **left**',
        ],
      },
      realWorldCheck: [
        'Start `docker run -d --name demo-web -p 8080:80 nginx:alpine` and open `http://localhost:8080` in your browser.',
        'Run `docker logs --tail 20 demo-web` and watch your browser visit appear in the access logs.',
        'Clean up with `docker stop demo-web && docker rm demo-web` and verify `docker ps -a` is clear.',
      ],
      miniQuiz: {
        question: 'Which command lets you open a shell inside an ALREADY running container named `web`?',
        options: ['docker run -it web sh', 'docker exec -it web sh', 'docker start -it web sh'],
        answer: 1,
        explanation: '`docker exec` runs a new command inside an existing running container, whereas `docker run` always creates a brand-new container.',
      },
    },
    {
      slug: 'first-dockerfile',
      title: 'Writing Your First Dockerfile',
      summary: 'Build your own Docker image from scratch — every single Dockerfile keyword and .dockerignore rule explained clearly.',
      duration: '14 min',
      difficulty: 'Beginner',
      xp: 150,
      tags: ['dockerfile', 'build', 'dockerignore', 'nodejs', 'python'],
      diagram: 'build-pipeline',
      plainEnglish: 'A **Dockerfile** is just a plain-text checklist with **no file extension** (literally named `Dockerfile`, capital D) that starts with a ready-made base (like "start with Node.js 22 installed"), copies in your files, installs dependencies, and writes down the command that starts your app. Running `docker build` executes that checklist once and freezes the result into a reusable **image**.',
      keyTerms: ['dockerfile', 'build-context', 'dockerignore', 'layer', 'tag', 'non-root'],
      objectives: [
        'Understand every single keyword: `FROM`, `WORKDIR`, `COPY`, `RUN`, `ENV`, `EXPOSE`, `USER`, `CMD`',
        'Know why we copy `package*.json` **before** copying the rest of the project',
        'Keep secrets and bulky folders out of builds with `.dockerignore`',
      ],
      sections: [
        {
          heading: 'Line-by-Line Node.js Dockerfile',
          body: 'Read this like a recipe from top to bottom. Every line becomes one cached layer inside your finished image.',
          codeTitle: 'Dockerfile (Node.js)',
          codeLang: 'dockerfile',
          code: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node . .
EXPOSE 3000
USER node
CMD ["node", "server.js"]`,
          breakdown: [
            { token: 'FROM node:22-alpine', meaning: 'Starting line (always required). Downloads Node.js 22 pre-installed on tiny Alpine Linux (~5 MB OS) so you do not install Node manually.' },
            { token: 'WORKDIR /app', meaning: 'Creates a folder called `/app` inside the image and moves into it (just like `mkdir -p /app && cd /app`). All next steps happen inside `/app`.' },
            { token: 'COPY package*.json ./', meaning: 'Copies only `package.json` and `package-lock.json` first. Why? Because if you edit only `server.js`, Docker remembers these two files did **not** change and **skips** reinstalling packages!' },
            { token: 'RUN npm ci --omit=dev && npm cache clean --force', meaning: '`RUN` executes a command *while building the image*. `npm ci` does a strict clean install using the lockfile; `--omit=dev` skips test/lint tools not needed in production; `&&` means "only if the first part succeeded, also clear npm’s download cache to shrink image size."' },
            { token: 'COPY --chown=node:node . .', meaning: 'Copies the rest of your project folder (first dot = your computer, second dot = `/app` inside the image) and gives ownership to the non-root `node` user.' },
            { token: 'EXPOSE 3000', meaning: 'A sticky note documenting that your server listens on port `3000`. (You still pass `-p 3000:3000` on `docker run` to open it!)' },
            { token: 'USER node', meaning: 'Switches from all-powerful `root` to the safer low-permission `node` user built into the official image.' },
            { token: 'CMD ["node", "server.js"]', meaning: 'The command Docker runs when a **container starts** (NOT during build). Notice the square brackets & double quotes ("exec form").' },
          ],
        },
        {
          heading: 'Same Pattern in Python (FastAPI)',
          codeTitle: 'Dockerfile (Python)',
          codeLang: 'dockerfile',
          code: `FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --create-home appuser && chown -R appuser:appuser /app
USER appuser
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`,
          breakdown: [
            { token: 'python:3.12-slim', meaning: 'Slimmed-down Debian Linux with Python 3.12 — much smaller than full `python:3.12` while still supporting compiled Python packages easily.' },
            { token: 'PYTHONDONTWRITEBYTECODE=1', meaning: 'Stops Python from creating unnecessary `.pyc` cache files inside your immutable image.' },
            { token: 'PYTHONUNBUFFERED=1', meaning: 'Forces `print()` logs to appear instantly in `docker logs` instead of getting stuck in a buffer.' },
            { token: '--no-cache-dir', meaning: 'Tells `pip` not to keep downloaded installer wheels inside the image layer.' },
            { token: '--host 0.0.0.0', meaning: 'Lets FastAPI accept traffic arriving through Docker’s port forwarding.' },
          ],
        },
        {
          heading: 'Never Skip `.dockerignore`',
          body: 'When you run `docker build`, Docker uploads your current folder (the **build context**) to the builder. Without `.dockerignore`, it uploads your giant local `node_modules`, `.git` history, and **secret `.env` passwords**!',
          codeTitle: '.dockerignore',
          codeLang: 'text',
          code: `.git
.github
node_modules
__pycache__
*.pyc
.env
.env.*
*.log
coverage
dist`,
          breakdown: [
            { token: 'node_modules / __pycache__', meaning: 'Docker installs fresh Linux-compatible packages during `RUN npm ci` / `pip install` — copying your laptop’s folder wastes time and can break native binaries.' },
            { token: '.env / .env.*', meaning: 'Prevents secret API keys and database passwords from accidentally being baked inside your image!' },
            { token: '.git', meaning: 'Keeps your entire commit history out of the final image and build upload.' },
          ],
        },
        {
          heading: 'Build & Launch Your Image',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker build -t my-node-app:1.0 .
docker run -d --name api -p 3000:3000 my-node-app:1.0`,
          tryCmd: 'docker build -t my-node-app:1.0 .',
          breakdown: [
            { token: '-t my-node-app:1.0', meaning: '**Tag** — names your newly built image `my-node-app` with version `1.0`.' },
            { token: '.', meaning: 'The **build context** — the dot means "use the Dockerfile and files inside this current directory."' },
          ],
        },
      ],
      proTip: 'Remember the golden rule: **`RUN` runs when building the image (once); `CMD` runs when starting a container (every time).**',
      dosAndDonts: {
        dos: [
          'Always create a `.dockerignore` before your first `docker build`',
          'Copy dependency lockfiles (`package*.json`, `requirements.txt`, `go.mod`) before copying app source code',
          'Name the file literally `Dockerfile` (capital `D`, no `.txt` extension!)',
        ],
        donts: [
          'Do not copy `.env` secrets or SSH private keys into an image',
          'Do not use `RUN cd /app` — use `WORKDIR /app` so every following line stays in `/app`',
          'Do not forget the trailing dot `.` at the end of `docker build -t app:1.0 .`',
        ],
      },
      realWorldCheck: [
        'Build a tiny test image in a new folder with `docker build -t my-first-app:1.0 .` and check its size via `docker images`.',
        'Edit one line of your app code and re-run `docker build` — notice `npm ci` / `pip install` says **`CACHED`**!',
      ],
      miniQuiz: {
        question: 'Which instruction sets the default command executed when a container starts (NOT during image build)?',
        options: ['RUN', 'CMD', 'COPY'],
        answer: 1,
        explanation: '`RUN` executes while building the image layer. `CMD` sets the default process launched when starting a container.',
      },
    },
    {
      slug: 'copy-add-cmd-entrypoint',
      title: 'CMD vs ENTRYPOINT & COPY vs ADD',
      summary: 'Stop mixing up these four look-alike Dockerfile instructions — understand exec form, shell form, and PID 1 simply.',
      duration: '10 min',
      difficulty: 'Beginner',
      xp: 130,
      tags: ['cmd', 'entrypoint', 'copy', 'add', 'signals'],
      plainEnglish: 'Think of **`ENTRYPOINT`** as the car itself (always a Toyota), and **`CMD`** as the default destination programmed into the GPS (which the driver can easily change each trip). Meanwhile, **`COPY`** is a simple straight-line file copy, whereas **`ADD`** has hidden tricks (unzipping tarballs & downloading URLs) that beginners rarely want.',
      keyTerms: ['dockerfile', 'pid1', 'sigterm'],
      objectives: [
        'Understand why JSON **exec form** (`["node", "server.js"]`) is always safer than shell form',
        'Combine `ENTRYPOINT` + `CMD` cleanly for CLI tools',
        'Know exactly why `COPY` is preferred over `ADD` in 99% of Dockerfiles',
      ],
      sections: [
        {
          heading: 'Exec Form vs. Shell Form (Why Brackets Matter)',
          body: 'When you write `CMD node server.js` **without brackets**, Docker secretly wraps it inside `/bin/sh -c "node server.js"`. That tiny shell becomes **PID 1** (the main process) — and when Docker politely asks the container to stop (`SIGTERM`), `/bin/sh` often **fails to pass the message to Node**! Your app hangs for 10 seconds until Docker forcefully kills it (`SIGKILL`).\n\nAdding JSON square brackets and **double quotes** runs Node directly as PID 1, so it receives `SIGTERM` immediately.',
          table: {
            headers: ['Style', 'Syntax', 'What Runs as PID 1', 'Clean Shutdown?'],
            rows: [
              ['Exec form (✅ Best)', 'CMD ["node", "server.js"]', '`node server.js` directly', 'Yes — instant clean stop!'],
              ['Shell form (❌ Avoid)', 'CMD node server.js', '`/bin/sh -c ...` wrapper', 'No — signals often swallowed'],
            ],
          },
        },
        {
          heading: 'Using ENTRYPOINT + CMD Together',
          codeTitle: 'Dockerfile (Reusable CLI Tool)',
          codeLang: 'dockerfile',
          code: `FROM alpine:3.20
RUN apk add --no-cache curl
ENTRYPOINT ["curl", "-sS"]
CMD ["https://example.com"]`,
          breakdown: [
            { token: 'ENTRYPOINT ["curl", "-sS"]', meaning: 'Locked-in executable. Running `docker run my-curl` always executes `curl -sS` (`-sS` = quiet progress bar, still show errors).' },
            { token: 'CMD ["https://example.com"]', meaning: 'Default argument appended to `ENTRYPOINT`. If you run `docker run my-curl https://api.github.com`, your new URL replaces `example.com` automatically!' },
          ],
        },
        {
          heading: 'COPY vs. ADD — Plain & Predictable Wins',
          body: '`COPY` does exactly one thing: copies local files into your image. `ADD` also automatically unpacks local `.tar.gz` archives and fetches remote URLs (without checking file integrity/checksums!). Use `COPY` everywhere unless you explicitly need auto-unpacking.',
          codeTitle: 'Dockerfile',
          codeLang: 'dockerfile',
          code: `# ✅ Simple, transparent, safe
COPY --chown=node:node src/ ./src/

# ❌ Avoid ADD for plain files or unverified internet URLs
# ADD https://example.com/archive.tar.gz /app/`,
        },
      ],
      proTip: 'If a container’s `ENTRYPOINT` keeps crashing instantly and you cannot even get inside to look around, temporarily bypass it with: `docker run -it --rm --entrypoint sh my-image:1.0`.',
      dosAndDonts: {
        dos: [
          'Always use **double quotes** inside JSON exec form: `CMD ["node", "server.js"]`',
          'Use `COPY --chown=user:group` instead of copying first and running a separate `chown` layer',
          'Use `ENTRYPOINT` + `CMD` when packaging CLI tools or scripts with sensible default flags',
        ],
        donts: [
          'Do not use single quotes in exec form (`CMD [\'node\']`) — invalid JSON silently falls back to shell form!',
          'Do not use `ADD` just to download a file when `curl` + checksum verification is safer',
          'Do not bake environment-specific URLs into `ENTRYPOINT` where users cannot override them',
        ],
      },
      miniQuiz: {
        question: 'What happens if you accidentally write `CMD [\'node\', \'server.js\']` with single quotes?',
        options: ['Docker runs it identically to double quotes', 'Docker fails to parse JSON and silently runs it in shell form', 'Docker automatically replaces them with double quotes'],
        answer: 1,
        explanation: 'JSON strictly requires double quotes. Single quotes make Docker fall back to shell form (`/bin/sh -c`).',
      },
    },
    {
      slug: 'ports-and-env-vars',
      title: 'Port Mapping & Environment Variables',
      summary: 'Finally understand `HOST:CONTAINER` ports, why `127.0.0.1` vs `0.0.0.0` trips everyone up, and how `-e` / `.env` files work.',
      duration: '10 min',
      difficulty: 'Beginner',
      xp: 120,
      tags: ['ports', 'env', 'config', 'twelve-factor'],
      diagram: 'port-mapping',
      plainEnglish: 'A container starts out like a locked apartment with no doorbell connected to the street. **`EXPOSE 3000`** is just a note saying "there is a phone on desk 3000." **`-p 8080:3000`** actually wires the building’s front lobby buzzer (`8080`) to desk `3000`. And **environment variables (`-e`)** are settings you flip at startup (like switching from *Test* mode to *Live* mode) without rebuilding the image.',
      keyTerms: ['port-mapping', 'loopback', 'all-interfaces', 'env-var'],
      objectives: [
        'Explain why `EXPOSE` alone never opens a port in your browser',
        'Understand the difference between `127.0.0.1` (closed to outside) and `0.0.0.0` (accepts forwarded traffic)',
        'Pass settings cleanly with `-e KEY=VALUE` and `--env-file .env`',
      ],
      sections: [
        {
          heading: 'Understanding Port Mapping (`HOST:CONTAINER`)',
          body: 'The **left** number is the port you type into your browser on your own computer (`http://localhost:8080`). The **right** number is the port the program listens on *inside* the container (`3000`). They do not have to match — which lets you run two Nginx containers side by side on `8080:80` and `8081:80`!',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -d -p 8080:3000 my-node-app:1.0
docker run -d --name dev-db -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=devpass postgres:16-alpine
docker port dev-db`,
          breakdown: [
            { token: '-p 8080:3000', meaning: 'Open `http://localhost:8080` on your laptop → Docker forwards it into port `3000` inside the container.' },
            { token: '-p 127.0.0.1:5432:5432', meaning: 'Prefixing `127.0.0.1:` restricts the port **strictly to your own laptop** so strangers on the same coffee-shop Wi-Fi cannot connect to your database!' },
            { token: 'docker port dev-db', meaning: 'Prints the exact port doorways currently open on `dev-db`.' },
          ],
        },
        {
          heading: 'The #1 Beginner Trap: `127.0.0.1` vs `0.0.0.0` Inside a Container',
          body: 'If your web server inside the container listens on `127.0.0.1:3000`, it is saying *"only accept connections coming from inside this exact container."* Even if you pass `-p 3000:3000`, Docker’s port forwarder arrives from *outside* — so the browser says **"Connection reset"**!\n\nInside a container, always configure your server to listen on **`0.0.0.0`** (all network interfaces).',
          callout: {
            type: 'info',
            title: 'Quick rule to remember',
            text: 'On the **Docker `-p` flag** (host side), `127.0.0.1:5432:5432` keeps things safely private. **Inside your app code**, bind to `0.0.0.0` so Docker can hand requests in!',
          },
        },
        {
          heading: 'Passing Environment Variables (`-e` & `--env-file`)',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker run -d -p 3000:3000 -e NODE_ENV=production -e PORT=3000 my-node-app:1.0
docker run -d -p 3000:3000 --env-file .env my-node-app:1.0`,
          breakdown: [
            { token: '-e NODE_ENV=production', meaning: 'Sets one environment variable inside the container without editing code.' },
            { token: '--env-file .env', meaning: 'Reads dozens of `KEY=VALUE` lines from a local `.env` file (remember: no extra quotes around values in `.env` files, and never commit `.env` to Git!).' },
          ],
        },
      ],
      proTip: 'On Linux servers, plain `-p 5432:5432` writes iptables rules that **bypass** the `ufw` firewall! Always write `127.0.0.1:5432:5432` for dev databases and internal admin tools.',
      dosAndDonts: {
        dos: [
          'Bind your app server inside the container to `0.0.0.0`',
          'Commit a safe `.env.example` file showing required variable names without real passwords',
          'Validate required environment variables on startup so misconfigured containers fail loudly',
        ],
        donts: [
          'Do not put extra quotes around values in `--env-file` (`DB=foo`, not `DB="foo"`) — Docker keeps the quotes literally!',
          'Do not expect `EXPOSE 3000` in a Dockerfile to make `localhost:3000` work in your browser',
          'Do not rebuild separate images for dev, staging, and prod when env vars work cleanly',
        ],
      },
      realWorldCheck: [
        'Run `docker run --rm -e GREETING=hello alpine sh -c "echo $GREETING"` to see `-e` pass runtime config.',
        'Start `nginx:alpine` on `-p 127.0.0.1:8085:80` and confirm `docker port <name>` shows `127.0.0.1:8085`.',
      ],
      miniQuiz: {
        question: 'Your app listens on `127.0.0.1:3000` inside a container run with `-p 3000:3000`, yet the browser shows "Connection reset". Why?',
        options: ['You forgot to run `docker stop` first', 'Inside the container it must bind to `0.0.0.0`, not `127.0.0.1`', 'Port 3000 is reserved by Docker'],
        answer: 1,
        explanation: 'Listening on `127.0.0.1` inside a container blocks traffic forwarded from the host machine.',
      },
    },
    {
      slug: 'debugging-first-containers',
      title: 'Debugging & Inspecting Containers Like a Pro',
      summary: 'A calm, beginner-friendly 5-step troubleshooting playbook for when a container crashes, won’t start, or won’t respond.',
      duration: '12 min',
      difficulty: 'Beginner',
      xp: 150,
      tags: ['debug', 'logs', 'inspect', 'events', 'diff'],
      plainEnglish: 'Every developer has a container crash immediately on them — that is completely normal! Instead of guessing or blindly restarting, follow the **exact same 5 detective steps** every time: **(1) Check if it exited & read its exit code → (2) Read its logs → (3) Inspect its JSON status → (4) Step inside with `exec` if still alive → (5) Check what files changed with `diff`.**',
      keyTerms: ['oom', 'sigterm', 'stdin-stdout', 'ephemeral'],
      objectives: [
        'Memorize the calm 5-step container debugging order',
        'Translate common exit codes (`1`, `126`, `127`, `137`, `143`) into instant fixes',
        'Debug tiny containers that do not even have `sh` installed',
      ],
      sections: [
        {
          heading: 'The 5-Step Detective Checklist',
          codeTitle: 'terminal',
          codeLang: 'bash',
          code: `docker ps -a
docker logs --tail 100 -t broken-api
docker inspect broken-api --format '{{json .State}}'
docker exec -it broken-api sh
docker diff broken-api`,
          tryCmd: 'docker ps -a',
          breakdown: [
            { token: 'docker ps -a', meaning: '**Step 1:** Check `STATUS`. Did it crash (`Exited (1)`) or get killed (`Exited (137)`)?' },
            { token: 'docker logs --tail 100 -t', meaning: '**Step 2:** Read the app’s actual error message. `-t` adds exact timestamps to every line.' },
            { token: 'docker inspect --format ...', meaning: '**Step 3:** Prints Docker’s own verdict (`ExitCode`, `OOMKilled`, `Error`, `Health`) in clean JSON.' },
            { token: 'docker exec -it ... sh', meaning: '**Step 4:** If it is still `Up`, jump inside to check files, env vars (`env`), and permissions.' },
            { token: 'docker diff broken-api', meaning: '**Step 5:** Lists every file **A**dded, **C**hanged, or **D**eleted inside the container since it started!' },
          ],
        },
        {
          heading: 'Exit Code Decoder (Bookmark This!)',
          table: {
            headers: ['Code', 'Plain-English Meaning', 'Exact First Check'],
            rows: [
              ['0', 'Finished happily (no error)', 'Normal for one-off scripts & `hello-world`.'],
              ['1', 'Your app crashed with an error', 'Read `docker logs` for the exact error line or missing env var.'],
              ['126', 'File exists, but lacks execute permission', 'Run `chmod +x entrypoint.sh` before building.'],
              ['127', 'Command/binary was not found', 'Check spelling, base image, or missing `apk add` / `apt-get install`.'],
              ['137', '`SIGKILL` — usually ran out of RAM (`OOMKilled`)', 'Verify `OOMKilled: true` in `docker inspect`, then inspect memory leak or raise `--memory`.'],
              ['143', '`SIGTERM` — politely stopped', 'Normal result of `docker stop` or a redeploy.'],
            ],
          },
        },
      ],
      proTip: 'Tiny production images (`distroless` or `scratch`) do not include `sh` or `curl`. You can still inspect their network live by attaching a temporary sidecar: `docker run -it --rm --network container:my-app nicolaka/netshoot`!',
      dosAndDonts: {
        dos: [
          'Always read `docker logs` and `docker inspect` **before** restarting so you keep the evidence',
          'Send application logs directly to `stdout`/`stderr` (`console.log`, `print`) so `docker logs` sees them',
          'Watch crashes live across your server with `docker events --filter event=die`',
        ],
        donts: [
          'Do not slap `restart: always` on a crashing container to "hide" an OOM bug (`137`)',
          'Do not install `vim` or `curl` inside your final production image just for rare debugging',
          'Do not write logs exclusively to a file inside the container where `docker logs` cannot read them',
        ],
      },
      realWorldCheck: [
        'Trigger a safe fake crash: `docker run --name fail-test alpine sh -c "exit 127"`, then read its exit code in `docker ps -a`.',
        'Run `docker inspect fail-test --format "{{.State.ExitCode}}"` and remove it with `docker rm fail-test`.',
      ],
      miniQuiz: {
        question: 'A container exits immediately with code `127`. What is the most likely cause?',
        options: ['Out of memory (OOMKilled)', 'Command or executable not found inside the container `$PATH`', 'Graceful SIGTERM shutdown'],
        answer: 1,
        explanation: 'Exit code `127` means the command or dynamic library could not be located inside the image.',
      },
    },
  ],
};
