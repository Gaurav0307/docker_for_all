/**
 * Docker for All — Zero-dependency Node.js server with PWA support & Learning API.
 * Uses only built-in Node.js modules: http, fs, path, zlib, crypto.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const curriculum = require('./data/curriculum');
const cheatsheet = require('./data/cheatsheet');
const quizzes = require('./data/quizzes');
const projects = require('./data/projects');
const glossary = require('./data/glossary');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.resolve(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const COMPRESSIBLE = new Set([
  'text/html; charset=utf-8',
  'text/css; charset=utf-8',
  'application/javascript; charset=utf-8',
  'application/json; charset=utf-8',
  'application/manifest+json; charset=utf-8',
  'image/svg+xml',
  'text/plain; charset=utf-8',
]);

// Flatten lessons for quick lookup & prev/next navigation
const allLessons = curriculum.tracks.flatMap((track) =>
  track.lessons.map((lesson) => ({
    ...lesson,
    trackId: track.id,
    trackTitle: track.title,
    trackColor: track.color,
  }))
);

const lessonMap = new Map();
allLessons.forEach((lesson, idx) => {
  const prev = idx > 0 ? { slug: allLessons[idx - 1].slug, title: allLessons[idx - 1].title, trackId: allLessons[idx - 1].trackId } : null;
  const next = idx < allLessons.length - 1 ? { slug: allLessons[idx + 1].slug, title: allLessons[idx + 1].title, trackId: allLessons[idx + 1].trackId } : null;
  lessonMap.set(lesson.slug, { ...lesson, prev, next, order: idx + 1, totalLessons: allLessons.length });
});

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'self';"
  );
}

function sendBody(req, res, statusCode, contentType, buffer, cacheControl) {
  setSecurityHeaders(res);
  res.setHeader('Content-Type', contentType);
  if (cacheControl) res.setHeader('Cache-Control', cacheControl);

  const etag = '"' + crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 16) + '"';
  res.setHeader('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304);
    res.end();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE.has(contentType) && buffer.length > 512) {
    if (acceptEncoding.includes('br') && typeof zlib.brotliCompress === 'function') {
      zlib.brotliCompress(
        buffer,
        { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } },
        (err, compressed) => {
          if (err) {
            res.writeHead(statusCode, { 'Content-Length': buffer.length });
            res.end(req.method === 'HEAD' ? undefined : buffer);
            return;
          }
          res.setHeader('Content-Encoding', 'br');
          res.setHeader('Vary', 'Accept-Encoding');
          res.writeHead(statusCode, { 'Content-Length': compressed.length });
          res.end(req.method === 'HEAD' ? undefined : compressed);
        }
      );
      return;
    }
    if (acceptEncoding.includes('gzip')) {
      zlib.gzip(buffer, (err, compressed) => {
        if (err) {
          res.writeHead(statusCode, { 'Content-Length': buffer.length });
          res.end(req.method === 'HEAD' ? undefined : buffer);
          return;
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.writeHead(statusCode, { 'Content-Length': compressed.length });
        res.end(req.method === 'HEAD' ? undefined : compressed);
      });
      return;
    }
  }

  res.writeHead(statusCode, { 'Content-Length': buffer.length });
  res.end(req.method === 'HEAD' ? undefined : buffer);
}

function sendJSON(req, res, statusCode, payload, cacheControl = 'public, max-age=300, stale-while-revalidate=86400') {
  const buf = Buffer.from(JSON.stringify(payload), 'utf8');
  sendBody(req, res, statusCode, 'application/json; charset=utf-8', buf, cacheControl);
}

function searchAll(query) {
  const q = query.trim().toLowerCase();
  if (!q) return { lessons: [], commands: [] };

  const lessons = allLessons
    .filter((l) => {
      const hay = [
        l.title,
        l.summary,
        l.trackTitle,
        ...(l.tags || []),
        ...(l.sections || []).map((s) => `${s.heading} ${s.body || ''} ${(s.code || '')}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    })
    .slice(0, 12)
    .map((l) => ({
      slug: l.slug,
      title: l.title,
      summary: l.summary,
      trackId: l.trackId,
      trackTitle: l.trackTitle,
      duration: l.duration,
      difficulty: l.difficulty,
    }));

  const commands = cheatsheet.categories
    .flatMap((cat) =>
      cat.items.map((item) => ({
        category: cat.title,
        cmd: item.cmd,
        desc: item.desc,
        example: item.example,
      }))
    )
    .filter((item) => `${item.cmd} ${item.desc} ${item.category} ${item.example || ''}`.toLowerCase().includes(q))
    .slice(0, 12);

  return { lessons, commands };
}

function handleAPI(req, res, pathname, url) {
  if (pathname === '/api/health') {
    return sendJSON(req, res, 200, {
      status: 'ok',
      app: 'Docker for All',
      version: '2.0.0',
      tracks: curriculum.tracks.length,
      lessons: allLessons.length,
      projects: projects.projects.length,
      uptime: Math.round(process.uptime()),
    }, 'no-cache');
  }

  if (pathname === '/api/curriculum') {
    const summary = {
      meta: curriculum.meta,
      tracks: curriculum.tracks.map((t) => ({
        id: t.id,
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        color: t.color,
        badge: t.badge,
        estimatedHours: t.estimatedHours,
        commonMistakes: t.commonMistakes || [],
        interviewQuestions: t.interviewQuestions || [],
        lessons: t.lessons.map((l) => ({
          slug: l.slug,
          title: l.title,
          summary: l.summary,
          duration: l.duration,
          difficulty: l.difficulty,
          xp: l.xp,
          tags: l.tags,
        })),
      })),
    };
    return sendJSON(req, res, 200, summary);
  }

  if (pathname === '/api/projects') {
    return sendJSON(req, res, 200, projects);
  }

  if (pathname === '/api/glossary') {
    return sendJSON(req, res, 200, glossary);
  }

  if (pathname === '/api/lessons') {
    const lessonsWithNav = Array.from(lessonMap.values());
    return sendJSON(req, res, 200, { lessons: lessonsWithNav });
  }

  if (pathname.startsWith('/api/lessons/')) {
    const slug = decodeURIComponent(pathname.slice('/api/lessons/'.length));
    const lesson = lessonMap.get(slug);
    if (!lesson) {
      return sendJSON(req, res, 404, { error: 'Lesson not found', slug }, 'no-cache');
    }
    return sendJSON(req, res, 200, lesson);
  }

  if (pathname === '/api/cheatsheet') {
    return sendJSON(req, res, 200, cheatsheet);
  }

  if (pathname === '/api/quizzes') {
    return sendJSON(req, res, 200, quizzes);
  }

  if (pathname === '/api/search') {
    const q = url.searchParams.get('q') || '';
    return sendJSON(req, res, 200, searchAll(q), 'no-cache');
  }

  return sendJSON(req, res, 404, { error: 'API endpoint not found' }, 'no-cache');
}

function serveStaticFile(req, res, filePath, customCache) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendJSON(req, res, 404, { error: 'Not found' }, 'no-cache');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const base = path.basename(filePath);
    const contentType = base === 'manifest.json'
      ? 'application/manifest+json; charset=utf-8'
      : (MIME_TYPES[ext] || 'application/octet-stream');

    let cacheControl = customCache;
    if (!cacheControl) {
      if (base === 'sw.js') {
        cacheControl = 'no-cache, no-store, must-revalidate';
        res.setHeader('Service-Worker-Allowed', '/');
      } else if (base === 'index.html' || base === 'offline.html') {
        cacheControl = 'no-cache';
      } else if (base === 'manifest.json') {
        cacheControl = 'public, max-age=3600';
      } else {
        cacheControl = 'public, max-age=86400, stale-while-revalidate=604800';
      }
    }
    sendBody(req, res, 200, contentType, data, cacheControl);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJSON(req, res, 405, { error: 'Method not allowed' }, 'no-cache');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return sendJSON(req, res, 400, { error: 'Bad request' }, 'no-cache');
  }

  const pathname = parsedUrl.pathname;

  if (pathname.startsWith('/api/')) {
    return handleAPI(req, res, pathname, parsedUrl);
  }

  // Prevent path traversal
  const safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.join(PUBLIC_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!candidate.startsWith(PUBLIC_DIR)) {
    return sendJSON(req, res, 403, { error: 'Forbidden' }, 'no-cache');
  }

  fs.stat(candidate, (err, stat) => {
    if (!err && stat.isFile()) {
      return serveStaticFile(req, res, candidate);
    }

    // If requesting an asset with an extension that doesn't exist, return 404
    if (path.extname(pathname)) {
      return sendJSON(req, res, 404, { error: 'Asset not found' }, 'no-cache');
    }

    // SPA fallback for client-side routes
    return serveStaticFile(req, res, path.join(PUBLIC_DIR, 'index.html'), 'no-cache');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`\n  🐳 Docker for All server running!`);
  console.log(`  ➜ Local:   http://localhost:${PORT}`);
  console.log(`  ➜ Tracks:  ${curriculum.tracks.length}  |  Lessons: ${allLessons.length}`);
  console.log(`  ➜ Mode:    PWA Ready (Offline-first Service Worker)\n`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
