/**
 * Interactive In-Browser Docker CLI Simulator v2.
 * Features: Virtual daemon state, command chaining (&&), Tab autocomplete,
 * volume/network inspect, guided XP labs, AND troubleshooting debug scenarios.
 */
(function () {
  'use strict';

  const DEFAULT_REGISTRY = {
    'hello-world': { tag: 'latest', size: '13.3kB', id: 'd2c94e258dcb' },
    'alpine': { tag: 'latest', size: '7.8MB', id: 'c54a2cc56cbb' },
    'nginx': { tag: 'alpine', size: '43.2MB', id: 'a484819eb602' },
    'nginx:alpine': { tag: 'alpine', size: '43.2MB', id: 'a484819eb602' },
    'nginx:1.27-alpine': { tag: '1.27-alpine', size: '43.2MB', id: 'a484819eb602' },
    'node': { tag: '22-alpine', size: '134MB', id: '5a7c0b9f12e4' },
    'node:22-alpine': { tag: '22-alpine', size: '134MB', id: '5a7c0b9f12e4' },
    'postgres': { tag: '16-alpine', size: '242MB', id: 'f91a6d201c88' },
    'postgres:16-alpine': { tag: '16-alpine', size: '242MB', id: 'f91a6d201c88' },
    'redis': { tag: '7-alpine', size: '41.4MB', id: '7b02e4c9d311' },
    'redis:7-alpine': { tag: '7-alpine', size: '41.4MB', id: '7b02e4c9d311' },
  };

  const SUBCOMMANDS = [
    'version', 'info', 'pull', 'images', 'rmi', 'run', 'ps', 'stop', 'start',
    'restart', 'rm', 'logs', 'exec', 'inspect', 'stats', 'build', 'volume',
    'network', 'compose', 'system',
  ];

  const CHALLENGES = [
    {
      id: 'ch-hello',
      title: '1. Verify your Docker engine',
      desc: 'Run hello-world to verify containers execute cleanly.',
      hint: 'docker run --rm hello-world',
      xp: 40,
      check: (s) => s.ranHelloWorld,
    },
    {
      id: 'ch-nginx',
      title: '2. Serve Nginx on port 8080',
      desc: 'Start a detached nginx:alpine container named "web" mapping 8080:80.',
      hint: 'docker run -d --name web -p 8080:80 nginx:alpine',
      xp: 60,
      check: (s) => s.containers.some((c) => c.image.includes('nginx') && c.ports.some((p) => p.includes('8080'))),
    },
    {
      id: 'ch-volume',
      title: '3. Create a persistent volume',
      desc: 'Create a Docker named volume called "pgdata".',
      hint: 'docker volume create pgdata',
      xp: 50,
      check: (s) => s.volumes.includes('pgdata'),
    },
    {
      id: 'ch-network',
      title: '4. Build an isolated network',
      desc: 'Create a user-defined bridge network named "app-net".',
      hint: 'docker network create app-net',
      xp: 50,
      check: (s) => s.networks.some((n) => n.name === 'app-net'),
    },
    {
      id: 'ch-build',
      title: '5. Build a custom image',
      desc: 'Build your own tagged image from the sample Dockerfile.',
      hint: 'docker build -t my-node-app:1.0 .',
      xp: 70,
      check: (s) => s.images.some((i) => i.repo.includes('my-node-app')),
    },
    {
      id: 'ch-compose',
      title: '6. Launch a Compose stack',
      desc: 'Bring up multi-container services with Docker Compose.',
      hint: 'docker compose up -d',
      xp: 80,
      check: (s) => s.composeUp,
    },
  ];

  const DEBUG_SCENARIOS = [
    {
      id: 'dbg-oom',
      title: 'Exit Code 137 (OOMKilled)',
      difficulty: 'Advanced',
      prompt: 'Container "worker-oom" crashed right after boot with Exit Code 137. Inspect it to confirm OOMKilled, then restart it with a safe memory limit.',
      setup(s) {
        if (!s.containers.some((c) => c.name === 'worker-oom')) {
          s.containers.push({
            id: 'e137deadbeef',
            name: 'worker-oom',
            image: 'node:22-alpine',
            status: 'Exited',
            exitCode: 137,
            oomKilled: true,
            ports: [],
            volumes: [],
            envs: [],
            network: 'bridge',
            created: '2m ago',
            logs: ['[ERR] Processing batch job...', '[FATAL] Killed (signal 9 / SIGKILL — exceeded 64m memory limit)'],
          });
        }
      },
      steps: ['docker inspect worker-oom', 'docker logs worker-oom', 'docker run -d --name worker-fixed --memory=512m node:22-alpine'],
      xp: 90,
      check: (s) => s.containers.some((c) => c.image.includes('node') && c.status === 'Up' && c.memory === '512m'),
    },
    {
      id: 'dbg-loopback',
      title: 'Port Forward Connection Reset',
      difficulty: 'Beginner',
      prompt: 'Container "api-local" is running with -p 3000:3000, yet localhost:3000 resets. Inspect its logs and relaunch listening on 0.0.0.0.',
      setup(s) {
        if (!s.containers.some((c) => c.name === 'api-local')) {
          s.containers.push({
            id: 'b00b12700001',
            name: 'api-local',
            image: 'node:22-alpine',
            status: 'Up',
            ports: ['3000:3000'],
            volumes: [],
            envs: ['HOST=127.0.0.1'],
            network: 'bridge',
            created: '1m ago',
            logs: ['Server listening on http://127.0.0.1:3000', '[HINT] Bind to 0.0.0.0 so host port mapping can reach the app!'],
          });
        }
      },
      steps: ['docker logs api-local', 'docker run -d --name api-ok -p 3000:3000 -e HOST=0.0.0.0 node:22-alpine'],
      xp: 75,
      check: (s) => s.containers.some((c) => c.envs && c.envs.some((e) => e.includes('HOST=0.0.0.0'))),
    },
    {
      id: 'dbg-dns',
      title: 'DNS Lookup Failed Between Containers',
      difficulty: 'Intermediate',
      prompt: '"api" cannot resolve hostname "db" on the default bridge. Create a user-defined network "prod-net" and inspect it.',
      setup(s) {
        if (!s.containers.some((c) => c.name === 'db')) {
          s.containers.push({
            id: 'd8d812345678',
            name: 'db',
            image: 'postgres:16-alpine',
            status: 'Up',
            ports: [],
            volumes: [],
            envs: [],
            network: 'bridge',
            created: '3m ago',
            logs: ['database system is ready to accept connections on 5432'],
          });
        }
      },
      steps: ['docker network create prod-net', 'docker network inspect prod-net'],
      xp: 80,
      check: (s) => s.networks.some((n) => n.name === 'prod-net') && s.inspectedNetworks.includes('prod-net'),
    },
  ];

  function shortId() {
    return Math.random().toString(16).slice(2, 14);
  }

  function createState() {
    return {
      images: [
        { repo: 'alpine', tag: 'latest', id: 'c54a2cc56cbb', size: '7.8MB', created: '2 weeks ago' },
      ],
      containers: [],
      volumes: [],
      networks: [
        { name: 'bridge', driver: 'bridge', scope: 'local' },
        { name: 'host', driver: 'host', scope: 'local' },
        { name: 'none', driver: 'null', scope: 'local' },
      ],
      inspectedNetworks: [],
      ranHelloWorld: false,
      composeUp: false,
      history: [],
      histIndex: -1,
    };
  }

  function tokenize(cmd) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(cmd)) !== null) {
      out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]);
    }
    return out;
  }

  function ensureImage(state, rawRef) {
    const [repo, tag = 'latest'] = rawRef.split(':');
    const found = state.images.find((i) => i.repo === repo && (i.tag === tag || rawRef.indexOf(':') === -1));
    if (found) return { img: found, pulled: false };
    const reg = DEFAULT_REGISTRY[rawRef] || DEFAULT_REGISTRY[repo];
    const entry = {
      repo,
      tag: tag || (reg ? reg.tag : 'latest'),
      id: reg ? reg.id : shortId(),
      size: reg ? reg.size : '64.5MB',
      created: 'Just now',
    };
    state.images.push(entry);
    return { img: entry, pulled: true };
  }

  function pad(str, len) {
    const s = String(str);
    return s.length >= len ? s + '  ' : s + ' '.repeat(len - s.length);
  }

  function suggestSubcommand(input) {
    const hit = SUBCOMMANDS.find((c) => c.startsWith(input.slice(0, 2)));
    return hit ? ` Did you mean "docker ${hit}"?` : '';
  }

  function autocomplete(state, partial) {
    const trimmed = partial.trimStart();
    if (!trimmed) return ['docker ps -a', 'docker images', 'help'];
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1 && 'docker'.startsWith(parts[0])) return ['docker '];
    if (parts[0] !== 'docker') return [];
    if (parts.length === 2) {
      return SUBCOMMANDS.filter((s) => s.startsWith(parts[1])).map((s) => `docker ${s} `);
    }
    const sub = parts[1];
    const last = parts[parts.length - 1];
    const prefix = parts.slice(0, -1).join(' ') + ' ';
    if (['logs', 'stop', 'start', 'restart', 'rm', 'exec', 'inspect'].includes(sub)) {
      return state.containers.map((c) => c.name).filter((n) => n.startsWith(last)).map((n) => prefix + n);
    }
    if (['pull', 'run', 'rmi'].includes(sub)) {
      return Object.keys(DEFAULT_REGISTRY).filter((img) => img.startsWith(last)).map((img) => prefix + img);
    }
    if (sub === 'volume' && parts.length === 3) {
      return ['ls', 'create', 'inspect', 'rm'].filter((a) => a.startsWith(last)).map((a) => prefix + a + ' ');
    }
    if (sub === 'network' && parts.length === 3) {
      return ['ls', 'create', 'inspect', 'rm'].filter((a) => a.startsWith(last)).map((a) => prefix + a + ' ');
    }
    return [];
  }

  function runSingle(state, rawInput) {
    const input = rawInput.trim();
    if (!input) return [];
    const args = tokenize(input);
    const bin = args[0];

    if (bin === 'clear') return [{ type: 'CLEAR' }];

    if (bin === 'help') {
      return [
        { type: 'info', text: 'Available interactive commands (supports && chaining + Tab autocomplete):' },
        { type: 'dim', text: '  docker version | docker info | docker system df | docker system prune' },
        { type: 'dim', text: '  docker pull <image> | docker images | docker rmi <image>' },
        { type: 'dim', text: '  docker run [-d] [--rm] [--name n] [-p h:c] [-v v:p] [-e K=V] [--memory=512m] [--network net] <image>' },
        { type: 'dim', text: '  docker ps [-a] | docker logs <c> | docker exec <c> <cmd> | docker inspect <c>' },
        { type: 'dim', text: '  docker stop <c> | docker start <c> | docker rm [-f] <c> | docker stats' },
        { type: 'dim', text: '  docker build -t <name:tag> . | docker volume ls|create|inspect|rm' },
        { type: 'dim', text: '  docker network ls|create|inspect|rm | docker compose up -d | ps | down' },
        { type: 'dim', text: '  ls | cat Dockerfile | clear | help' },
      ];
    }

    if (bin === 'ls') {
      return [{ type: 'dim', text: 'Dockerfile  compose.yaml  package.json  package-lock.json  server.js  .dockerignore' }];
    }

    if (bin === 'cat' && args[1] === 'Dockerfile') {
      return [
        { type: 'dim', text: 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nUSER node\nEXPOSE 3000\nCMD ["node", "server.js"]' },
      ];
    }

    if (bin !== 'docker') {
      return [{ type: 'err', text: `zsh: command not found: ${bin} — try "help" or start with "docker"` }];
    }

    const sub = args[1];
    if (!sub || sub === '--help') {
      return [{ type: 'info', text: 'Usage: docker [COMMAND] — run "help" for supported simulator commands.' }];
    }

    if (sub === 'version' || sub === '--version' || sub === '-v') {
      return [{ type: 'ok', text: 'Docker version 27.3.1, build ce12230 (Docker For All Virtual Engine)' }];
    }

    if (sub === 'info') {
      const running = state.containers.filter((c) => c.status === 'Up').length;
      return [{
        type: 'dim',
        text: `Client: Docker Engine (Simulated)\nServer Version: 27.3.1\nStorage Driver: overlay2\nContainers: ${state.containers.length} (${running} running)\nImages: ${state.images.length}\nVolumes: ${state.volumes.length}\nNetworks: ${state.networks.length}`,
      }];
    }

    if (sub === 'images') {
      let out = pad('REPOSITORY', 20) + pad('TAG', 14) + pad('IMAGE ID', 14) + 'SIZE\n';
      state.images.forEach((i) => {
        out += pad(i.repo, 20) + pad(i.tag, 14) + pad(i.id.slice(0, 12), 14) + i.size + '\n';
      });
      return [{ type: 'dim', text: out.trimEnd() }];
    }

    if (sub === 'pull') {
      const ref = args[2];
      if (!ref) return [{ type: 'err', text: 'docker pull requires an image name, e.g. docker pull nginx:alpine' }];
      const { img, pulled } = ensureImage(state, ref);
      if (!pulled) return [{ type: 'ok', text: `${img.tag}: Image is up to date for ${img.repo}:${img.tag}` }];
      return [
        { type: 'dim', text: `Using tag: ${img.tag}\nPulling from library/${img.repo}\nDigest: sha256:${shortId()}${shortId()}${shortId()}` },
        { type: 'ok', text: `Status: Downloaded newer image for ${img.repo}:${img.tag} (${img.size})` },
      ];
    }

    if (sub === 'rmi') {
      const target = args[2];
      if (!target) return [{ type: 'err', text: 'Usage: docker rmi <image>' }];
      const idx = state.images.findIndex((i) => `${i.repo}:${i.tag}` === target || i.repo === target || i.id.startsWith(target));
      if (idx === -1) return [{ type: 'err', text: `Error: No such image: ${target}` }];
      const [removed] = state.images.splice(idx, 1);
      return [{ type: 'ok', text: `Untagged: ${removed.repo}:${removed.tag}\nDeleted: sha256:${removed.id}` }];
    }

    if (sub === 'run') {
      let detach = false;
      let rm = false;
      let name = null;
      let network = 'bridge';
      let memory = null;
      const ports = [];
      const volumes = [];
      const envs = [];
      let image = null;
      let i = 2;
      while (i < args.length) {
        const a = args[i];
        if (a === '-d' || a === '--detach') detach = true;
        else if (a === '--rm') rm = true;
        else if (a === '-it' || a === '-i' || a === '-t') { /* interactive flag */ }
        else if (a === '--name') { name = args[++i]; }
        else if (a === '-p' || a === '--publish') { ports.push(args[++i]); }
        else if (a === '-v' || a === '--volume') { volumes.push(args[++i]); }
        else if (a === '-e' || a === '--env') { envs.push(args[++i]); }
        else if (a === '--network' || a === '--net') { network = args[++i]; }
        else if (a === '--memory' || a === '-m') { memory = args[++i]; }
        else if (a.startsWith('--memory=')) { memory = a.split('=')[1]; }
        else if (!a.startsWith('-')) { image = a; break; }
        i++;
      }
      if (!image) return [{ type: 'err', text: 'docker run requires an image name, e.g. docker run -d --name web -p 8080:80 nginx:alpine' }];
      const { img, pulled } = ensureImage(state, image);
      const out = [];
      if (pulled) {
        out.push({ type: 'dim', text: `Unable to find image '${img.repo}:${img.tag}' locally — pulling...\nDownloaded ${img.repo}:${img.tag} (${img.size})` });
      }
      if (img.repo === 'hello-world') {
        state.ranHelloWorld = true;
        out.push({
          type: 'ok',
          text: `Hello from Docker!\nThis message confirms your simulated Docker engine is working correctly.\nCLI -> dockerd -> containerd -> runc executed cleanly.`,
        });
        return out;
      }
      const cid = shortId();
      const cname = name || `${img.repo.replace(/[^a-z0-9]/gi, '')}-${cid.slice(0, 4)}`;
      if (state.containers.some((c) => c.name === cname)) {
        return [{ type: 'err', text: `docker: Error response from daemon: container name "/${cname}" is already in use.` }];
      }
      if (!rm) {
        state.containers.push({
          id: cid,
          name: cname,
          image: `${img.repo}:${img.tag}`,
          status: 'Up',
          exitCode: 0,
          oomKilled: false,
          memory: memory || 'unlimited',
          ports,
          volumes,
          envs,
          network,
          created: 'Just now',
          logs: [
            `[${new Date().toISOString()}] Started ${img.repo}:${img.tag} (${cname})`,
            ports.length ? `Listening on mapped port(s): ${ports.join(', ')}` : 'Running inside isolated container network',
            ...(envs.length ? [`Env configured: ${envs.join(', ')}`] : []),
          ],
        });
      }
      out.push({ type: 'ok', text: detach ? `${cid}${shortId()}` : `Started container "${cname}" (${img.repo}:${img.tag})${rm ? ' [ephemeral --rm]' : ''}` });
      return out;
    }

    if (sub === 'ps') {
      const showAll = args.includes('-a') || args.includes('--all');
      const list = showAll ? state.containers : state.containers.filter((c) => c.status === 'Up');
      if (!list.length) {
        return [{ type: 'dim', text: `${pad('CONTAINER ID', 14)}${pad('IMAGE', 20)}${pad('STATUS', 16)}${pad('PORTS', 18)}NAMES\n(none)` }];
      }
      let out = pad('CONTAINER ID', 14) + pad('IMAGE', 20) + pad('STATUS', 16) + pad('PORTS', 18) + 'NAMES\n';
      list.forEach((c) => {
        const portStr = c.ports.map((p) => p.replace(':', '->')).join(', ') || '-';
        const st = c.status === 'Up' ? 'Up 1m' : `Exited (${c.exitCode || 0})`;
        out += pad(c.id.slice(0, 12), 14) + pad(c.image, 20) + pad(st, 16) + pad(portStr, 18) + c.name + '\n';
      });
      return [{ type: 'dim', text: out.trimEnd() }];
    }

    if (sub === 'stop' || sub === 'start' || sub === 'restart') {
      const target = args[2];
      const c = state.containers.find((x) => x.name === target || x.id.startsWith(target || '---'));
      if (!c) return [{ type: 'err', text: `Error response from daemon: No such container: ${target || ''}` }];
      c.status = sub === 'stop' ? 'Exited' : 'Up';
      c.logs.push(`[${new Date().toISOString()}] Container ${sub === 'stop' ? 'received SIGTERM -> stopped' : 'started'}`);
      return [{ type: 'ok', text: c.name }];
    }

    if (sub === 'rm') {
      const force = args.includes('-f') || args.includes('--force');
      const target = args.filter((a) => !a.startsWith('-'))[2];
      const idx = state.containers.findIndex((x) => x.name === target || x.id.startsWith(target || '---'));
      if (idx === -1) return [{ type: 'err', text: `No such container: ${target || ''}` }];
      if (state.containers[idx].status === 'Up' && !force) {
        return [{ type: 'err', text: `Cannot remove running container ${target}. Stop it first or use -f.` }];
      }
      const [removed] = state.containers.splice(idx, 1);
      return [{ type: 'ok', text: removed.name }];
    }

    if (sub === 'logs') {
      const target = args.filter((a) => !a.startsWith('-'))[2];
      const c = state.containers.find((x) => x.name === target || x.id.startsWith(target || '---'));
      if (!c) return [{ type: 'err', text: `No such container: ${target || ''}` }];
      return [{ type: 'dim', text: c.logs.join('\n') }];
    }

    if (sub === 'exec') {
      const clean = args.slice(2).filter((a) => !a.startsWith('-'));
      const target = clean[0];
      const c = state.containers.find((x) => x.name === target || x.id.startsWith(target || '---'));
      if (!c) return [{ type: 'err', text: `No such container: ${target || ''}` }];
      if (c.status !== 'Up') return [{ type: 'err', text: `Container ${c.name} is not running.` }];
      return [{ type: 'info', text: `[exec inside ${c.name}] ${clean.slice(1).join(' ') || 'sh'} -> UID 1000 · /app · OK` }];
    }

    if (sub === 'inspect') {
      const target = args[2];
      const c = state.containers.find((x) => x.name === target || x.id.startsWith(target || '---'));
      if (!c) return [{ type: 'err', text: `No such object: ${target || ''}` }];
      return [{
        type: 'dim',
        text: JSON.stringify([{
          Id: c.id,
          Name: '/' + c.name,
          Image: c.image,
          State: {
            Status: c.status.toLowerCase(),
            Running: c.status === 'Up',
            ExitCode: c.exitCode || 0,
            OOMKilled: Boolean(c.oomKilled),
          },
          MemoryLimit: c.memory || 'unlimited',
          Network: c.network,
          Ports: c.ports,
          Env: c.envs,
          Mounts: c.volumes,
        }], null, 2),
      }];
    }

    if (sub === 'stats') {
      const up = state.containers.filter((c) => c.status === 'Up');
      if (!up.length) return [{ type: 'dim', text: 'No running containers.' }];
      let out = pad('NAME', 16) + pad('CPU %', 10) + pad('MEM USAGE / LIMIT', 22) + 'NET I/O\n';
      up.forEach((c) => {
        out += pad(c.name, 16) + pad('0.42%', 10) + pad(`18.4MiB / ${c.memory || '512MiB'}`, 22) + '12.4kB / 4.2kB\n';
      });
      return [{ type: 'dim', text: out.trimEnd() }];
    }

    if (sub === 'build') {
      const tIdx = args.indexOf('-t');
      const rawTag = tIdx !== -1 && args[tIdx + 1] ? args[tIdx + 1] : 'custom-app:latest';
      const [repo, tag = 'latest'] = rawTag.split(':');
      const id = shortId();
      if (!state.images.some((x) => x.repo === repo && x.tag === tag)) {
        state.images.push({ repo, tag, id, size: '138MB', created: 'Just now' });
      }
      return [
        { type: 'dim', text: `[1/5] FROM node:22-alpine (CACHED)\n[2/5] WORKDIR /app\n[3/5] COPY package*.json ./\n[4/5] RUN npm ci --omit=dev\n[5/5] COPY . .` },
        { type: 'ok', text: `Successfully built ${id.slice(0, 12)} · Successfully tagged ${repo}:${tag}` },
      ];
    }

    if (sub === 'volume') {
      const action = args[2];
      if (action === 'ls') {
        return [{ type: 'dim', text: state.volumes.length ? 'DRIVER   VOLUME NAME\n' + state.volumes.map((v) => `local    ${v}`).join('\n') : 'DRIVER   VOLUME NAME\n(no custom volumes yet)' }];
      }
      if (action === 'create') {
        const vname = args[3];
        if (!vname) return [{ type: 'err', text: 'Usage: docker volume create <name>' }];
        if (!state.volumes.includes(vname)) state.volumes.push(vname);
        return [{ type: 'ok', text: vname }];
      }
      if (action === 'inspect') {
        const vname = args[3];
        if (!state.volumes.includes(vname)) return [{ type: 'err', text: `No such volume: ${vname || ''}` }];
        return [{ type: 'dim', text: JSON.stringify([{ Driver: 'local', Name: vname, Mountpoint: `/var/lib/docker/volumes/${vname}/_data`, Scope: 'local' }], null, 2) }];
      }
      if (action === 'rm') {
        const vname = args[3];
        const idx = state.volumes.indexOf(vname);
        if (idx === -1) return [{ type: 'err', text: `No such volume: ${vname || ''}` }];
        state.volumes.splice(idx, 1);
        return [{ type: 'ok', text: vname }];
      }
    }

    if (sub === 'network') {
      const action = args[2];
      if (action === 'ls') {
        let out = pad('NAME', 16) + pad('DRIVER', 12) + 'SCOPE\n';
        state.networks.forEach((n) => { out += pad(n.name, 16) + pad(n.driver, 12) + n.scope + '\n'; });
        return [{ type: 'dim', text: out.trimEnd() }];
      }
      if (action === 'create') {
        const nname = args[3];
        if (!nname) return [{ type: 'err', text: 'Usage: docker network create <name>' }];
        if (!state.networks.some((n) => n.name === nname)) state.networks.push({ name: nname, driver: 'bridge', scope: 'local' });
        return [{ type: 'ok', text: `${shortId()}${shortId()} (created "${nname}")` }];
      }
      if (action === 'inspect') {
        const nname = args[3];
        const net = state.networks.find((n) => n.name === nname);
        if (!net) return [{ type: 'err', text: `Error: No such network: ${nname || ''}` }];
        if (!state.inspectedNetworks.includes(nname)) state.inspectedNetworks.push(nname);
        const peers = state.containers.filter((c) => c.network === nname).map((c) => ({ Name: c.name, Image: c.image }));
        return [{ type: 'dim', text: JSON.stringify([{ Name: net.name, Driver: net.driver, Scope: net.scope, EnableDNS: net.name !== 'bridge' && net.driver === 'bridge', Containers: peers }], null, 2) }];
      }
      if (action === 'rm') {
        const nname = args[3];
        const idx = state.networks.findIndex((n) => n.name === nname && !['bridge', 'host', 'none'].includes(n.name));
        if (idx === -1) return [{ type: 'err', text: `Cannot remove network: ${nname || ''}` }];
        state.networks.splice(idx, 1);
        return [{ type: 'ok', text: nname }];
      }
    }

    if (sub === 'compose') {
      const action = args[2];
      if (action === 'up') {
        state.composeUp = true;
        if (!state.volumes.includes('pgdata')) state.volumes.push('pgdata');
        if (!state.networks.some((n) => n.name === 'backend')) state.networks.push({ name: 'backend', driver: 'bridge', scope: 'local' });
        const stack = [
          { name: 'app-db-1', image: 'postgres:16-alpine', ports: [] },
          { name: 'app-cache-1', image: 'redis:7-alpine', ports: [] },
          { name: 'app-api-1', image: 'my-node-app:1.0', ports: ['3000:3000'] },
        ];
        stack.forEach((s) => {
          ensureImage(state, s.image);
          if (!state.containers.some((c) => c.name === s.name)) {
            state.containers.push({ id: shortId(), name: s.name, image: s.image, status: 'Up', exitCode: 0, oomKilled: false, ports: s.ports, volumes: [], envs: [], network: 'backend', created: 'Just now', logs: [`[${new Date().toISOString()}] Service ${s.name} healthy`] });
          }
        });
        return [
          { type: 'dim', text: '[+] Running 4/4\n ✔ Network backend      Created\n ✔ Volume pgdata        Created\n ✔ Container app-db-1   Healthy\n ✔ Container app-cache-1 Started\n ✔ Container app-api-1  Started' },
          { type: 'ok', text: 'Full stack is up! Run "docker compose ps" to inspect.' },
        ];
      }
      if (action === 'ps') {
        const stack = state.containers.filter((c) => c.name.startsWith('app-'));
        if (!stack.length) return [{ type: 'dim', text: 'No compose services running. Try: docker compose up -d' }];
        return [{ type: 'dim', text: stack.map((c) => `${pad(c.name, 14)}${pad(c.image, 20)}${pad(c.status === 'Up' ? 'Up (healthy)' : 'Exited', 15)}${c.ports.join(',') || '-'}`).join('\n') }];
      }
      if (action === 'down') {
        state.containers = state.containers.filter((c) => !c.name.startsWith('app-'));
        state.composeUp = false;
        return [{ type: 'ok', text: '[+] Removed compose containers & backend network. Named volume "pgdata" preserved!' }];
      }
    }

    if (sub === 'system' && args[2] === 'df') {
      return [{ type: 'dim', text: `TYPE        TOTAL   ACTIVE   SIZE\nImages      ${state.images.length}       ${state.containers.length}        418MB\nContainers  ${state.containers.length}       ${state.containers.filter((c) => c.status === 'Up').length}        12.4kB\nVolumes     ${state.volumes.length}       ${state.volumes.length ? 1 : 0}        48.2MB` }];
    }

    if (sub === 'system' && args[2] === 'prune') {
      const before = state.containers.length;
      state.containers = state.containers.filter((c) => c.status === 'Up');
      return [{ type: 'ok', text: `Deleted ${before - state.containers.length} stopped container(s). Reclaimed 24.8MB.` }];
    }

    return [{ type: 'err', text: `docker: '${sub}' is not supported in this simulator.${suggestSubcommand(sub)} Type "help" for commands.` }];
  }

  function executeCommand(state, rawInput) {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) return [];
    const segments = trimmed.split(/\s*&&\s*/).filter(Boolean);
    const out = [];
    for (const seg of segments) {
      const res = runSingle(state, seg);
      if (res.length === 1 && res[0].type === 'CLEAR') return res;
      out.push(...res);
      if (res.some((r) => r.type === 'err')) break;
    }
    return out;
  }

  window.DFATerminal = {
    CHALLENGES,
    DEBUG_SCENARIOS,
    createState,
    executeCommand,
    autocomplete,
  };
})();
