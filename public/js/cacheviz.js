/**
 * Interactive Dockerfile Layer Cache Visualizer.
 * Click any instruction to simulate editing it and see downstream layers invalidate.
 */
(function () {
  'use strict';

  const PRESETS = {
    good: {
      label: 'Optimized Order ✅',
      desc: 'Manifests copied first — editing app code keeps npm ci CACHED.',
      layers: [
        { instr: 'FROM node:22-alpine', size: 126, note: 'Base runtime' },
        { instr: 'WORKDIR /app', size: 0, note: 'Directory metadata' },
        { instr: 'COPY package*.json ./', size: 0.2, note: 'Dependency manifest' },
        { instr: 'RUN npm ci --omit=dev', size: 42, note: 'Slow step — cached on code edits!' },
        { instr: 'COPY src/ ./src/', size: 1.8, note: 'Frequently edited source code' },
        { instr: 'USER node', size: 0, note: 'Non-root user' },
        { instr: 'CMD ["node", "src/server.js"]', size: 0, note: 'Exec-form startup' },
      ],
    },
    bad: {
      label: 'Slow Order ❌',
      desc: 'COPY . . comes before npm ci — editing ANY file busts the install cache!',
      layers: [
        { instr: 'FROM node:22-alpine', size: 126, note: 'Base runtime' },
        { instr: 'WORKDIR /app', size: 0, note: 'Directory metadata' },
        { instr: 'COPY . .', size: 2.0, note: 'Invalidates cache on ANY typo!' },
        { instr: 'RUN npm ci --omit=dev', size: 42, note: 'Re-downloads everything 😩' },
        { instr: 'USER node', size: 0, note: 'Non-root user' },
        { instr: 'CMD ["node", "src/server.js"]', size: 0, note: 'Exec-form startup' },
      ],
    },
  };

  function compute(presetKey, editedIdx) {
    const preset = PRESETS[presetKey] || PRESETS.good;
    const layers = preset.layers.map((l, idx) => ({
      ...l,
      index: idx,
      status: editedIdx === null || idx < editedIdx ? 'CACHED' : idx === editedIdx ? 'MODIFIED' : 'REBUILD',
    }));
    const rebuiltCount = layers.filter((l) => l.status !== 'CACHED').length;
    const estSeconds = rebuiltCount === 0
      ? 0.4
      : Number(layers.filter((l) => l.status !== 'CACHED').reduce((acc, l) => acc + (l.instr.includes('npm ci') ? 18 : l.instr.startsWith('FROM') ? 6 : 0.6), 0).toFixed(1));
    return { preset, layers, rebuiltCount, estSeconds };
  }

  window.DFACacheViz = { PRESETS, compute };
})();
