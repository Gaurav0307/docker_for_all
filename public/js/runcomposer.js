/**
 * Visual `docker run` Command Composer — builds production-ready CLI commands interactively.
 */
(function () {
  'use strict';

  const DEFAULT_OPTS = {
    image: 'nginx:1.27-alpine',
    name: 'web',
    hostPort: '8080',
    containerPort: '80',
    volumeName: '',
    volumeTarget: '/usr/share/nginx/html',
    envKey: '',
    envVal: '',
    network: '',
    memory: '512m',
    cpus: '1.0',
    detached: true,
    autoRm: false,
    readOnly: false,
    capDropAll: false,
    noNewPriv: false,
  };

  function buildCommand(opts) {
    const o = { ...DEFAULT_OPTS, ...opts };
    const parts = ['docker run'];
    if (o.detached) parts.push('-d');
    if (o.autoRm) parts.push('--rm');
    if (o.name && o.name.trim()) parts.push(`--name ${o.name.trim()}`);
    if (o.hostPort && o.containerPort) parts.push(`-p ${o.hostPort.trim()}:${o.containerPort.trim()}`);
    if (o.network && o.network.trim()) parts.push(`--network ${o.network.trim()}`);
    if (o.volumeName && o.volumeTarget) parts.push(`-v ${o.volumeName.trim()}:${o.volumeTarget.trim()}`);
    if (o.envKey && o.envVal) parts.push(`-e ${o.envKey.trim()}=${o.envVal.trim()}`);
    if (o.memory && o.memory.trim()) parts.push(`--memory=${o.memory.trim()}`);
    if (o.cpus && o.cpus.trim()) parts.push(`--cpus=${o.cpus.trim()}`);
    if (o.readOnly) parts.push('--read-only --tmpfs /tmp');
    if (o.capDropAll) parts.push('--cap-drop=ALL');
    if (o.noNewPriv) parts.push('--security-opt no-new-privileges:true');
    parts.push(o.image.trim() || 'nginx:alpine');
    return parts.join(' ');
  }

  window.DFARunComposer = { DEFAULT_OPTS, buildCommand };
})();
