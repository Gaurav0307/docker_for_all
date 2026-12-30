/**
 * Automated test suite using Node.js 22 built-in `node:test` and `node:assert/strict`.
 * Covers HTTP server, Brotli/gzip compression, PWA headers, APIs, terminal v2,
 * Dockerfile Studio, Linter, Cache Visualizer, and Run Composer.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const vm = require('node:vm');
const { spawn } = require('node:child_process');

const PORT = 3654;

function loadBrowserModules() {
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  for (const file of [
    'public/js/diagrams.js',
    'public/js/terminal.js',
    'public/js/builder.js',
    'public/js/linter.js',
    'public/js/cacheviz.js',
    'public/js/runcomposer.js',
  ]) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox);
  }
  return sandbox.window;
}

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port: PORT, path, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
  });
}

test('Server APIs, Brotli/gzip compression, PWA assets & security', async (t) => {
  const srv = spawn('node', ['server.js'], {
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
    stdio: 'pipe',
  });

  await new Promise((resolve, reject) => {
    srv.stdout.once('data', resolve);
    srv.stderr.once('data', (d) => reject(new Error(d.toString())));
  });

  t.after(() => srv.kill('SIGTERM'));

  await t.test('GET /api/health reports v2.0.0 and counts', async () => {
    const r = await get('/api/health');
    assert.equal(r.status, 200);
    const data = JSON.parse(r.body.toString());
    assert.equal(data.version, '2.0.0');
    assert.equal(data.tracks, 3);
    assert.equal(data.lessons, 28);
    assert.equal(data.projects, 3);
  });

  await t.test('GET /api/lessons ensures every lesson has Pro Tip and Do/Dont lists', async () => {
    const r = await get('/api/lessons');
    assert.equal(r.status, 200);
    const data = JSON.parse(r.body.toString());
    assert.equal(data.lessons.length, 28);
    let rwcCount = 0;
    for (const l of data.lessons) {
      assert.ok(l.proTip && l.proTip.length > 10, `Missing proTip in ${l.slug}`);
      assert.ok(l.plainEnglish && l.plainEnglish.length > 40, `Missing plainEnglish in ${l.slug}`);
      assert.ok(Array.isArray(l.keyTerms) && l.keyTerms.length >= 2, `Missing keyTerms in ${l.slug}`);
      assert.ok(l.sections.some((s) => Array.isArray(s.breakdown) && s.breakdown.length >= 1), `Missing code breakdown in ${l.slug}`);
      assert.ok(l.dosAndDonts && l.dosAndDonts.dos.length >= 3 && l.dosAndDonts.donts.length >= 3, `Missing dosAndDonts in ${l.slug}`);
      assert.ok(l.miniQuiz && l.miniQuiz.options.length >= 3, `Missing miniQuiz in ${l.slug}`);
      if (Array.isArray(l.realWorldCheck) && l.realWorldCheck.length >= 2) rwcCount++;
    }
    assert.ok(rwcCount >= 15, `Expected >=15 lessons with realWorldCheck, got ${rwcCount}`);
  });

  await t.test('GET /api/glossary returns 44 plain-English definitions linked to lessons', async () => {
    const r = await get('/api/glossary');
    assert.equal(r.status, 200);
    const g = JSON.parse(r.body.toString());
    assert.equal(g.terms.length, 44);
    const ids = new Set(g.terms.map((tm) => tm.id));
    const lr = await get('/api/lessons');
    const lessons = JSON.parse(lr.body.toString()).lessons;
    for (const l of lessons) {
      for (const kt of l.keyTerms) {
        assert.ok(ids.has(kt), `Unknown glossary key "${kt}" in ${l.slug}`);
      }
    }
  });

  await t.test('GET /api/curriculum supports Brotli & exposes track extras', async () => {
    const r = await get('/api/curriculum', { 'Accept-Encoding': 'br, gzip' });
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], 'br');

    const plain = await get('/api/curriculum');
    const data = JSON.parse(plain.body.toString());
    assert.ok(data.tracks.every((tr) => tr.commonMistakes.length >= 3 && tr.interviewQuestions.length >= 2));
  });

  await t.test('GET /api/curriculum supports gzip fallback', async () => {
    const r = await get('/api/curriculum', { 'Accept-Encoding': 'gzip' });
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-encoding'], 'gzip');
  });

  await t.test('GET /api/projects returns 3 capstone projects', async () => {
    const r = await get('/api/projects');
    assert.equal(r.status, 200);
    const data = JSON.parse(r.body.toString());
    assert.equal(data.projects.length, 3);
  });

  await t.test('GET /api/quizzes contains 27 questions across 3 tracks', async () => {
    const r = await get('/api/quizzes');
    assert.equal(r.status, 200);
    const data = JSON.parse(r.body.toString());
    const total = data.tracks.reduce((sum, tr) => sum + tr.questions.length, 0);
    assert.equal(total, 27);
  });

  await t.test('PWA manifest, service worker & SPA fallback routes serve cleanly', async () => {
    const m = await get('/manifest.json');
    assert.equal(m.status, 200);
    assert.match(m.headers['content-type'], /application\/manifest\+json/);

    const sw = await get('/sw.js');
    assert.equal(sw.status, 200);
    assert.equal(sw.headers['service-worker-allowed'], '/');
    assert.match(sw.headers['cache-control'], /no-cache/);

    for (const route of ['/', '/learn', '/projects', '/sandbox', '/builder', '/cheatsheet', '/glossary', '/quiz', '/profile']) {
      const r = await get(route);
      assert.equal(r.status, 200, `Route failed: ${route}`);
    }
  });

  await t.test('Path traversal attempt is blocked safely', async () => {
    const r = await get('/..%2Fpackage.json');
    assert.equal(r.status, 404);
  });
});

test('Interactive browser modules', async (t) => {
  const win = loadBrowserModules();

  await t.test('Terminal v2 supports && chaining, autocomplete, labs & debug scenarios', () => {
    const term = win.DFATerminal;
    const st = term.createState();
    term.executeCommand(st, 'docker run --rm hello-world && docker volume create pgdata && docker network create app-net');
    term.executeCommand(st, 'docker run -d --name web -p 8080:80 nginx:alpine');
    term.executeCommand(st, 'docker build -t my-node-app:1.0 . && docker compose up -d');
    term.CHALLENGES.forEach((ch) => assert.ok(ch.check(st), `Challenge not satisfied: ${ch.id}`));

    // Debug scenarios
    term.DEBUG_SCENARIOS.forEach((sc) => sc.setup(st));
    term.executeCommand(st, 'docker run -d --name worker-fixed --memory=512m node:22-alpine');
    term.executeCommand(st, 'docker run -d --name api-ok -p 3000:3000 -e HOST=0.0.0.0 node:22-alpine');
    term.executeCommand(st, 'docker network create prod-net && docker network inspect prod-net');
    term.DEBUG_SCENARIOS.forEach((sc) => assert.ok(sc.check(st), `Debug scenario not satisfied: ${sc.id}`));

    const ac = term.autocomplete(st, 'docker net');
    assert.ok(ac.includes('docker network '));
  });

  await t.test('Dockerfile Studio generates Dockerfile, .dockerignore, and compose.yaml', () => {
    const res = win.DFABuilder.generate({
      stack: 'go', appName: 'orders-api', port: 9000,
      minimal: true, multiStage: true, nonRoot: true, cacheMount: true, healthcheck: true,
    });
    assert.equal(res.grade, 'A+');
    assert.equal(res.sizeMB, 11);
    assert.ok(res.code.includes('EXPOSE 9000'));
    assert.ok(!res.code.includes('CMD ["CMD"'), 'HEALTHCHECK must not duplicate CMD');
    assert.ok(res.dockerignore.includes('.env'));
    assert.ok(res.compose.includes('orders-api:'));
    assert.ok(res.savingsPct > 90);

    const nodeFile = win.DFABuilder.generate({
      stack: 'node', minimal: true, multiStage: true, nonRoot: true, healthcheck: true,
    }).code;
    assert.ok(!nodeFile.includes('CMD ["CMD"'), 'Node HEALTHCHECK must not duplicate CMD');
    assert.ok(nodeFile.includes('HEALTHCHECK'));
  });

  await t.test('Dockerfile Linter flags bad practices & passes hardened files', () => {
    const bad = win.DFALinter.analyze(win.DFALinter.SAMPLE_BAD);
    assert.ok(bad.score < 50);
    assert.ok(bad.counts.error >= 2);
    assert.ok(bad.counts.warn >= 3);

    const goodFile = win.DFABuilder.generate({
      stack: 'node', minimal: true, multiStage: true, nonRoot: true, cacheMount: true, healthcheck: true,
    }).code;
    const good = win.DFALinter.analyze(goodFile);
    assert.ok(good.score >= 90, `Expected >=90, got ${good.score}`);
  });

  await t.test('Layer Cache Visualizer invalidates downstream layers accurately', () => {
    const good = win.DFACacheViz.compute('good', 4);
    assert.equal(good.layers[3].status, 'CACHED');
    assert.equal(good.layers[4].status, 'MODIFIED');
    assert.equal(good.layers[5].status, 'REBUILD');

    const bad = win.DFACacheViz.compute('bad', 2);
    assert.equal(bad.layers[3].status, 'REBUILD');
    assert.ok(bad.estSeconds > good.estSeconds);
  });

  await t.test('Run Composer builds valid hardened docker run commands', () => {
    const cmd = win.DFARunComposer.buildCommand({
      image: 'nginx:alpine', name: 'edge', hostPort: '8080', containerPort: '80',
      network: 'app-net', memory: '256m', readOnly: true, capDropAll: true, detached: true,
    });
    assert.ok(cmd.includes('--name edge'));
    assert.ok(cmd.includes('-p 8080:80'));
    assert.ok(cmd.includes('--network app-net'));
    assert.ok(cmd.includes('--read-only --tmpfs /tmp'));
    assert.ok(cmd.includes('--cap-drop=ALL'));
  });
});
