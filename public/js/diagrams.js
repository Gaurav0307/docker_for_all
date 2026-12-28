/**
 * Crisp inline SVG architecture diagrams for Docker for All lessons.
 * Theme-aware via CSS currentColor & brand accents — 100% offline.
 */
(function () {
  'use strict';

  const DIAGRAMS = {
    'vm-vs-container': {
      caption: 'Virtual Machines boot a full guest OS each; Containers share the host kernel for speed & density.',
      svg: `
        <svg viewBox="0 0 720 260" width="720" height="260" role="img" aria-label="Comparison between Virtual Machines and Docker Containers">
          <!-- Left: VM -->
          <text x="175" y="24" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">Virtual Machines</text>
          <rect x="30" y="210" width="290" height="32" rx="8" fill="#475569"/>
          <text x="175" y="231" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Physical Hardware / Host OS</text>
          <rect x="30" y="172" width="290" height="32" rx="8" fill="#64748b"/>
          <text x="175" y="193" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Hypervisor (KVM / VMware / Hyper-V)</text>
          <!-- VM 1 -->
          <rect x="30" y="122" width="90" height="44" rx="8" fill="#f59e0b"/>
          <text x="75" y="148" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Guest OS</text>
          <rect x="30" y="84" width="90" height="32" rx="8" fill="#fde68a"/>
          <text x="75" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">Bins / Libs</text>
          <rect x="30" y="44" width="90" height="34" rx="8" fill="#0f172a"/>
          <text x="75" y="65" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">App A</text>
          <!-- VM 2 -->
          <rect x="130" y="122" width="90" height="44" rx="8" fill="#f59e0b"/>
          <text x="175" y="148" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Guest OS</text>
          <rect x="130" y="84" width="90" height="32" rx="8" fill="#fde68a"/>
          <text x="175" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">Bins / Libs</text>
          <rect x="130" y="44" width="90" height="34" rx="8" fill="#0f172a"/>
          <text x="175" y="65" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">App B</text>
          <!-- VM 3 -->
          <rect x="230" y="122" width="90" height="44" rx="8" fill="#f59e0b"/>
          <text x="275" y="148" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Guest OS</text>
          <rect x="230" y="84" width="90" height="32" rx="8" fill="#fde68a"/>
          <text x="275" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">Bins / Libs</text>
          <rect x="230" y="44" width="90" height="34" rx="8" fill="#0f172a"/>
          <text x="275" y="65" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">App C</text>

          <!-- Divider -->
          <line x1="360" y1="20" x2="360" y2="242" stroke="#94a3b8" stroke-dasharray="5 5" opacity="0.5"/>

          <!-- Right: Containers -->
          <text x="545" y="24" text-anchor="middle" font-size="14" font-weight="800" class="svg-label-accent">Docker Containers</text>
          <rect x="400" y="210" width="290" height="32" rx="8" fill="#334155"/>
          <text x="545" y="231" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Hardware + Shared Host OS Kernel</text>
          <rect x="400" y="172" width="290" height="32" rx="8" fill="#0284c7"/>
          <text x="545" y="193" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Docker Engine (containerd + runc)</text>
          <!-- Container A -->
          <rect x="400" y="114" width="90" height="50" rx="8" fill="#bae6fd"/>
          <text x="445" y="135" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">App A</text>
          <text x="445" y="152" text-anchor="middle" font-size="10" fill="#0369a1">Bins / Libs</text>
          <!-- Container B -->
          <rect x="500" y="114" width="90" height="50" rx="8" fill="#7dd3fc"/>
          <text x="545" y="135" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">App B</text>
          <text x="545" y="152" text-anchor="middle" font-size="10" fill="#0369a1">Bins / Libs</text>
          <!-- Container C -->
          <rect x="600" y="114" width="90" height="50" rx="8" fill="#38bdf8"/>
          <text x="645" y="135" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">App C</text>
          <text x="645" y="152" text-anchor="middle" font-size="10" fill="#0c4a6e">Bins / Libs</text>
          <text x="545" y="92" text-anchor="middle" font-size="11" font-weight="700" class="svg-label-success">⚡ Starts in ms · Zero guest OS bloat</text>
        </svg>`,
    },
    'image-layers': {
      caption: 'Multiple containers share identical read-only image layers, adding only a thin writable layer on top.',
      svg: `
        <svg viewBox="0 0 640 240" width="640" height="240" role="img" aria-label="Docker image layer stack">
          <!-- Container Writable Layer -->
          <rect x="110" y="20" width="190" height="36" rx="8" fill="#10b981"/>
          <text x="205" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Container A (R/W layer)</text>
          <rect x="340" y="20" width="190" height="36" rx="8" fill="#10b981"/>
          <text x="435" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Container B (R/W layer)</text>

          <!-- Shared Read-Only Image Layers -->
          <rect x="110" y="72" width="420" height="32" rx="8" fill="#0284c7"/>
          <text x="320" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">COPY . .  (App Code — Read-Only Layer)</text>
          <rect x="110" y="112" width="420" height="32" rx="8" fill="#0ea5e9"/>
          <text x="320" y="132" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">RUN npm ci --omit=dev  (Dependencies — Cached)</text>
          <rect x="110" y="152" width="420" height="32" rx="8" fill="#38bdf8"/>
          <text x="320" y="172" text-anchor="middle" font-size="12" font-weight="700" fill="#0c4a6e">FROM node:22-alpine  (Runtime Layer)</text>
          <rect x="110" y="192" width="420" height="32" rx="8" fill="#334155"/>
          <text x="320" y="212" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Alpine Linux Base Layer  (~5 MB)</text>
        </svg>`,
    },
    'build-pipeline': {
      caption: 'From plain-text Dockerfile to portable Image to running Container in 2 simple commands.',
      svg: `
        <svg viewBox="0 0 680 140" width="680" height="140" role="img" aria-label="Dockerfile to image to container workflow">
          <rect x="20" y="28" width="160" height="84" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
          <text x="100" y="64" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Dockerfile</text>
          <text x="100" y="86" text-anchor="middle" font-size="11" fill="#94a3b8">+ .dockerignore</text>

          <path d="M188 70 H248" stroke="#0ea5e9" stroke-width="3" marker-end="url(#arr1)"/>
          <text x="218" y="58" text-anchor="middle" font-size="10" font-weight="700" class="svg-label-accent">docker build</text>

          <rect x="260" y="28" width="160" height="84" rx="14" fill="#0284c7"/>
          <text x="340" y="64" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Docker Image</text>
          <text x="340" y="86" text-anchor="middle" font-size="11" fill="#e0f2fe">Immutable layers</text>

          <path d="M428 70 H488" stroke="#10b981" stroke-width="3" marker-end="url(#arr2)"/>
          <text x="458" y="58" text-anchor="middle" font-size="10" font-weight="700" class="svg-label-success">docker run</text>

          <rect x="500" y="28" width="160" height="84" rx="14" fill="#047857"/>
          <text x="580" y="64" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Container</text>
          <text x="580" y="86" text-anchor="middle" font-size="11" fill="#ecfdf5">Running process</text>

          <defs>
            <marker id="arr1" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#0ea5e9"/>
            </marker>
            <marker id="arr2" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#10b981"/>
            </marker>
          </defs>
        </svg>`,
    },
    'port-mapping': {
      caption: 'The -p HOST:CONTAINER flag forwards incoming host traffic cleanly into the isolated container.',
      svg: `
        <svg viewBox="0 0 680 150" width="680" height="150" role="img" aria-label="Port mapping diagram">
          <rect x="20" y="38" width="130" height="74" rx="12" fill="#334155"/>
          <text x="85" y="70" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">Browser / curl</text>
          <text x="85" y="90" text-anchor="middle" font-size="11" fill="#94a3b8">localhost:8080</text>

          <path d="M158 75 H254" stroke="#0ea5e9" stroke-width="3" marker-end="url(#parr)"/>
          <text x="206" y="64" text-anchor="middle" font-size="11" font-weight="700" class="svg-label-accent">:8080</text>

          <rect x="266" y="20" width="160" height="110" rx="14" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-dasharray="6 4"/>
          <text x="346" y="42" text-anchor="middle" font-size="11" font-weight="700" class="svg-label-accent">Host Machine NAT</text>
          <rect x="288" y="56" width="116" height="44" rx="10" fill="#0284c7"/>
          <text x="346" y="83" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">-p 8080:3000</text>

          <path d="M434 75 H514" stroke="#10b981" stroke-width="3" marker-end="url(#parr2)"/>
          <text x="474" y="64" text-anchor="middle" font-size="11" font-weight="700" class="svg-label-success">:3000</text>

          <rect x="526" y="34" width="136" height="82" rx="14" fill="#047857"/>
          <text x="594" y="68" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">Container</text>
          <text x="594" y="90" text-anchor="middle" font-size="11" fill="#ecfdf5">0.0.0.0:3000</text>

          <defs>
            <marker id="parr" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#0ea5e9"/></marker>
            <marker id="parr2" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#10b981"/></marker>
          </defs>
        </svg>`,
    },
    'storage-types': {
      caption: 'Choose Named Volumes for databases, Bind Mounts for live dev code, and tmpfs for ephemeral secrets.',
      svg: `
        <svg viewBox="0 0 680 180" width="680" height="180" role="img" aria-label="Docker storage options">
          <rect x="210" y="14" width="260" height="44" rx="12" fill="#0284c7"/>
          <text x="340" y="41" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Running Container</text>

          <line x1="250" y1="58" x2="115" y2="96" stroke="#10b981" stroke-width="2.5"/>
          <line x1="340" y1="58" x2="340" y2="96" stroke="#f59e0b" stroke-width="2.5"/>
          <line x1="430" y1="58" x2="565" y2="96" stroke="#8b5cf6" stroke-width="2.5"/>

          <rect x="20" y="96" width="190" height="72" rx="12" fill="#047857"/>
          <text x="115" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">Named Volume</text>
          <text x="115" y="148" text-anchor="middle" font-size="11" fill="#ecfdf5">Managed by Docker · Persistent</text>

          <rect x="245" y="96" width="190" height="72" rx="12" fill="#f59e0b"/>
          <text x="340" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">Bind Mount</text>
          <text x="340" y="148" text-anchor="middle" font-size="11" fill="#451a03">Host folder · Live reload</text>

          <rect x="470" y="96" width="190" height="72" rx="12" fill="#8b5cf6"/>
          <text x="565" y="126" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">tmpfs Mount</text>
          <text x="565" y="148" text-anchor="middle" font-size="11" fill="#f3e8ff">RAM only · Ephemeral</text>
        </svg>`,
    },
    'network-dns': {
      caption: 'On a user-defined bridge network, containers discover each other by name via Docker’s embedded DNS.',
      svg: `
        <svg viewBox="0 0 680 185" width="680" height="185" role="img" aria-label="User-defined bridge network with DNS">
          <rect x="30" y="18" width="620" height="150" rx="18" fill="none" stroke="#0ea5e9" stroke-width="2.5" stroke-dasharray="8 5"/>
          <text x="340" y="42" text-anchor="middle" font-size="12" font-weight="800" class="svg-label-accent">user-defined bridge: app-net  (Embedded DNS: 127.0.0.11)</text>

          <rect x="65" y="72" width="150" height="72" rx="12" fill="#0284c7"/>
          <text x="140" y="102" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">api</text>
          <text x="140" y="124" text-anchor="middle" font-size="11" fill="#e0f2fe">Port 3000 (published)</text>

          <rect x="270" y="72" width="140" height="72" rx="12" fill="#047857"/>
          <text x="340" y="102" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">db</text>
          <text x="340" y="124" text-anchor="middle" font-size="11" fill="#ecfdf5">postgres:5432</text>

          <rect x="465" y="72" width="140" height="72" rx="12" fill="#8b5cf6"/>
          <text x="535" y="102" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">cache</text>
          <text x="535" y="124" text-anchor="middle" font-size="11" fill="#f3e8ff">redis:6379</text>

          <line x1="215" y1="108" x2="270" y2="108" stroke="#10b981" stroke-width="3"/>
          <path d="M140 72 Q340 46 535 72" fill="none" stroke="#8b5cf6" stroke-width="2.5" stroke-dasharray="4 3"/>
        </svg>`,
    },
    'multistage-build': {
      caption: 'Multi-stage builds discard heavy compilers & devDependencies, shrinking production images by up to 95%.',
      svg: `
        <svg viewBox="0 0 680 170" width="680" height="170" role="img" aria-label="Multi-stage Docker build">
          <rect x="30" y="22" width="250" height="126" rx="14" fill="#f59e0b"/>
          <text x="155" y="54" text-anchor="middle" font-size="14" font-weight="800" fill="#0f172a">Stage 1: AS builder</text>
          <text x="155" y="78" text-anchor="middle" font-size="12" fill="#451a03">Full SDK + Compiler + Tests</text>
          <rect x="65" y="96" width="180" height="32" rx="8" fill="#0f172a"/>
          <text x="155" y="117" text-anchor="middle" font-size="12" font-weight="700" fill="#fde68a">~900 MB  (discarded!)</text>

          <path d="M292 86 H386" stroke="#10b981" stroke-width="3.5" marker-end="url(#marr)"/>
          <text x="339" y="72" text-anchor="middle" font-size="10" font-weight="800" class="svg-label-success">COPY --from=builder</text>

          <rect x="400" y="34" width="250" height="102" rx="14" fill="#047857"/>
          <text x="525" y="66" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Stage 2: runtime</text>
          <text x="525" y="90" text-anchor="middle" font-size="12" fill="#ecfdf5">Only compiled binary / dist/</text>
          <rect x="435" y="100" width="180" height="26" rx="8" fill="#064e3b"/>
          <text x="525" y="117" text-anchor="middle" font-size="12" font-weight="700" fill="#6ee7b7">~12–120 MB shipped</text>

          <defs>
            <marker id="marr" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#10b981"/></marker>
          </defs>
        </svg>`,
    },
    'docker-internals': {
      caption: 'Every Docker command flows cleanly through OCI-standard components down to Linux namespaces & cgroups.',
      svg: `
        <svg viewBox="0 0 680 135" width="680" height="135" role="img" aria-label="Docker internal architecture">
          <rect x="16" y="30" width="112" height="72" rx="12" fill="#0ea5e9"/>
          <text x="72" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">docker CLI</text>
          <text x="72" y="82" text-anchor="middle" font-size="10" fill="#e0f2fe">REST API</text>

          <path d="M132 66 H156" stroke="#94a3b8" stroke-width="2.5" marker-end="url(#iarr)"/>

          <rect x="162" y="30" width="112" height="72" rx="12" fill="#0284c7"/>
          <text x="218" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">dockerd</text>
          <text x="218" y="82" text-anchor="middle" font-size="10" fill="#e0f2fe">Daemon</text>

          <path d="M278 66 H302" stroke="#94a3b8" stroke-width="2.5" marker-end="url(#iarr)"/>

          <rect x="308" y="30" width="112" height="72" rx="12" fill="#6366f1"/>
          <text x="364" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">containerd</text>
          <text x="364" y="82" text-anchor="middle" font-size="10" fill="#e0e7ff">Images & Snapshots</text>

          <path d="M424 66 H448" stroke="#94a3b8" stroke-width="2.5" marker-end="url(#iarr)"/>

          <rect x="454" y="30" width="90" height="72" rx="12" fill="#8b5cf6"/>
          <text x="499" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">runc</text>
          <text x="499" y="82" text-anchor="middle" font-size="10" fill="#f3e8ff">OCI Runtime</text>

          <path d="M548 66 H572" stroke="#94a3b8" stroke-width="2.5" marker-end="url(#iarr)"/>

          <rect x="578" y="30" width="88" height="72" rx="12" fill="#0f172a"/>
          <text x="622" y="60" text-anchor="middle" font-size="12" font-weight="800" fill="#34d399">Kernel</text>
          <text x="622" y="79" text-anchor="middle" font-size="9.5" fill="#94a3b8">cgroups / ns</text>

          <defs>
            <marker id="iarr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#94a3b8"/></marker>
          </defs>
        </svg>`,
    },
  };

  window.DFADiagrams = {
    render(id) {
      const d = DIAGRAMS[id];
      if (!d) return '';
      return `<figure class="diagram-card">${d.svg}<figcaption class="diagram-caption">${d.caption}</figcaption></figure>`;
    },
  };
})();
