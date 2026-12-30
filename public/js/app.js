/**
 * Docker for All v2.0 — Main SPA Controller, Interactive Suite & PWA Manager.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'dfa_progress_v1';
  const SANDBOX_KEY = 'dfa_sandbox_v1';
  const DEFAULT_TERM_LOG = [
    { type: 'info', text: '🐳 Welcome to Docker for All Interactive Playground v2.2!' },
    { type: 'dim', text: 'Supports && chaining, Tab autocomplete, volume/network inspect & Debug Labs.\nType "help" for available commands or tap any lab on the right.' },
  ];
  function loadSandbox() {
    try {
      const raw = localStorage.getItem(SANDBOX_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state || !Array.isArray(parsed.log)) return null;
      return {
        state: { ...window.DFATerminal.createState(), ...parsed.state },
        log: parsed.log.slice(-80),
      };
    } catch { return null; }
  }
  function saveSandbox() {
    try {
      localStorage.setItem(SANDBOX_KEY, JSON.stringify({
        state: {
          ...appState.terminalState,
          history: (appState.terminalState.history || []).slice(-50),
        },
        log: appState.terminalLog.slice(-80),
      }));
    } catch { /* ignore quota */ }
  }
  const savedSandbox = loadSandbox();
  const mainEl = document.getElementById('main-content');
  const toastRegion = document.getElementById('toast-region');

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  const appState = {
    curriculum: null,
    lessonsBySlug: new Map(),
    cheatsheet: null,
    quizzes: null,
    projects: null,
    glossary: null,
    glossaryById: new Map(),
    activeGlossaryCat: 'all',
    glossaryFilterText: '',
    progress: loadProgress(),
    activeTrackFilter: 'all',
    activeCheatCat: 'all',
    cheatFilterText: '',
    sandboxTab: 'labs',
    terminalState: savedSandbox ? savedSandbox.state : window.DFATerminal.createState(),
    terminalLog: savedSandbox ? savedSandbox.log : DEFAULT_TERM_LOG.slice(),
    studioTab: 'dockerfile',
    builderOpts: {
      stack: 'node',
      appName: 'my-api',
      port: 3000,
      minimal: true,
      multiStage: true,
      nonRoot: true,
      cacheMount: false,
      healthcheck: true,
    },
    linterInput: window.DFALinter.SAMPLE_BAD,
    cacheVizPreset: 'good',
    cacheVizEdited: 4,
    runComposerOpts: { ...window.DFARunComposer.DEFAULT_OPTS },
    quizSession: null,
    quizTimer: null,
    readerFontSize: 'md',
    deferredInstallPrompt: null,
    pendingSW: null,
  };

  /* -------------------- Storage & Gamification -------------------- */
  function defaultProgress() {
    return {
      completedLessons: [],
      completedChallenges: [],
      completedDebug: [],
      completedProjects: [],
      bookmarks: [],
      realWorldChecks: {},
      missedQuestions: [],
      streakDays: [],
      learnerName: '',
      quizBest: {},
      xp: 0,
      lastLesson: null,
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProgress();
      return { ...defaultProgress(), ...JSON.parse(raw) };
    } catch {
      return defaultProgress();
    }
  }

  function saveProgress() {
    try {
      const t = todayKey();
      if (!appState.progress.streakDays.includes(t)) {
        appState.progress.streakDays.push(t);
        if (appState.progress.streakDays.length > 60) {
          appState.progress.streakDays = appState.progress.streakDays.slice(-60);
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.progress));
    } catch { /* ignore quota errors */ }
  }

  function getStreakCount() {
    const set = new Set(appState.progress.streakDays);
    let count = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      const k = d.toISOString().slice(0, 10);
      if (set.has(k)) { count += 1; d.setDate(d.getDate() - 1); }
      else if (i === 0) { d.setDate(d.getDate() - 1); }
      else break;
    }
    return count;
  }

  function getRank(xp) {
    if (xp >= 2800) return { label: 'Cluster Architect', icon: '🏆' };
    if (xp >= 1500) return { label: 'Compose Captain', icon: '⚓' };
    if (xp >= 600) return { label: 'Container Crew', icon: '🚢' };
    return { label: 'Deckhand', icon: '🌊' };
  }

  function markLessonComplete(slug, xp) {
    if (!appState.progress.completedLessons.includes(slug)) {
      appState.progress.completedLessons.push(slug);
      appState.progress.xp += xp || 100;
      saveProgress();
      showToast(`Lesson complete! +${xp || 100} XP earned`);
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInlineMarkdown(text) {
    const codeSpans = [];
    let safe = escapeHTML(text).replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeSpans.push(`<code class="inline-code">${code}</code>`) - 1;
      return `\u0000C${idx}\u0000`;
    });
    safe = safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(—–])\*([^*\n]+?)\*(?=[\s.,;:!?)—–]|$)/g, '$1<em>$2</em>');
    return safe.replace(/\u0000C(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)]);
  }

  function highlightCode(raw, lang) {
    const safe = escapeHTML(raw);
    if (lang === 'dockerfile') {
      return safe.split('\n').map((line) => {
        if (line.trim().startsWith('#')) return `<span class="tok-cmt">${line}</span>`;
        let out = line.replace(/^(\s*)(FROM|WORKDIR|COPY|RUN|ENV|EXPOSE|CMD|ENTRYPOINT|USER|ARG|HEALTHCHECK|VOLUME|LABEL|ADD)\b/, '$1<span class="tok-kw">$2</span>');
        out = out.replace(/(\s)(AS)(\s)/g, '$1<span class="tok-kw">$2</span>$3');
        return out;
      }).join('\n');
    }
    if (lang === 'yaml') {
      return safe.split('\n').map((line) => {
        if (line.trim().startsWith('#')) return `<span class="tok-cmt">${line}</span>`;
        return line.replace(/^(\s*(?:-\s+)?)([a-zA-Z0-9_.-]+:)/, '$1<span class="tok-key">$2</span>');
      }).join('\n');
    }
    if (lang === 'bash') {
      return safe.split('\n').map((line) => {
        if (line.trim().startsWith('#')) return `<span class="tok-cmt">${line}</span>`;
        return line
          .replace(/(^|\s)(--?[a-zA-Z0-9-]+)(?==|\s|$)/g, '$1<span class="tok-flag">$2</span>')
          .replace(/\b(docker|compose|buildx|scout)\b/g, '<span class="tok-kw">$1</span>');
      }).join('\n');
    }
    if (lang === 'javascript') {
      return safe.split('\n').map((line) => {
        if (line.trim().startsWith('//')) return `<span class="tok-cmt">${line}</span>`;
        return line.replace(/\b(function|const|let|var|return|process|console|setTimeout)\b/g, '<span class="tok-kw">$1</span>');
      }).join('\n');
    }
    if (lang === 'hcl') {
      return safe.split('\n').map((line) => {
        if (line.trim().startsWith('#')) return `<span class="tok-cmt">${line}</span>`;
        return line.replace(/^(\s*)(group|target)\b/, '$1<span class="tok-kw">$2</span>');
      }).join('\n');
    }
    return safe;
  }

  /* -------------------- Toasts, Clipboard, Download & Web Share -------------------- */
  function showToast(message, actionLabel, onAction) {
    const el = document.createElement('div');
    el.className = 'toast';
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    if (actionLabel && onAction) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = actionLabel;
      btn.onclick = () => { onAction(); el.remove(); };
      el.appendChild(btn);
    }
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'toast-close';
    dismiss.setAttribute('aria-label', 'Dismiss notification');
    dismiss.textContent = '✕';
    dismiss.onclick = () => el.remove();
    el.appendChild(dismiss);
    toastRegion.appendChild(el);
    setTimeout(() => { if (el.isConnected) el.remove(); }, actionLabel ? 8000 : 3000);
  }

  async function copyText(text, label = 'Copied to clipboard!') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(label); } catch { showToast('Copy failed'); }
      ta.remove();
    }
  }

  function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${filename}`);
  }

  async function shareContent({ title, text, url }) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: url || location.href });
        return;
      } catch { /* user cancelled */ return; }
    }
    copyText(url || text, 'Link copied to share!');
  }

  /* -------------------- Data Loading -------------------- */
  async function loadAllData() {
    try {
      const [currRes, lessonsRes, cheatRes, quizRes, projRes, glossRes] = await Promise.all([
        fetch('/api/curriculum'),
        fetch('/api/lessons'),
        fetch('/api/cheatsheet'),
        fetch('/api/quizzes'),
        fetch('/api/projects'),
        fetch('/api/glossary'),
      ]);
      appState.curriculum = await currRes.json();
      const lessonsPayload = await lessonsRes.json();
      lessonsPayload.lessons.forEach((l) => appState.lessonsBySlug.set(l.slug, l));
      appState.cheatsheet = await cheatRes.json();
      appState.quizzes = await quizRes.json();
      appState.projects = await projRes.json();
      appState.glossary = await glossRes.json();
      appState.glossary.terms.forEach((tm) => appState.glossaryById.set(tm.id, tm));
      saveProgress(); // record daily visit streak
    } catch (err) {
      mainEl.innerHTML = `<div class="container"><div class="quiz-shell" style="text-align:center"><h2>Could not load curriculum</h2><p style="color:var(--text-secondary)">Reconnect briefly to cache lessons for offline use.</p><button class="btn btn-primary" onclick="location.reload()">Reload</button></div></div>`;
      console.error(err);
      return false;
    }
    return true;
  }

  /* -------------------- Router -------------------- */
  function clearQuizTimer() {
    if (appState.quizTimer) { clearInterval(appState.quizTimer); appState.quizTimer = null; }
  }

  function navigate(path, { replace = false } = {}) {
    clearQuizTimer();
    if (replace) history.replaceState({}, '', path);
    else if (location.pathname + location.search !== path) history.pushState({}, '', path);
    renderRoute();
    window.scrollTo(0, 0);
  }

  function setActiveNav(key) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('data-nav') === key);
    });
  }

  function attachPillScrollHints() {
    mainEl.querySelectorAll('.pill-tabs').forEach((strip) => {
      const update = () => {
        const canRight = strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 4;
        const canLeft = strip.scrollLeft > 4;
        strip.classList.toggle('fade-right', canRight);
        strip.classList.toggle('fade-left', canLeft);
      };
      strip.addEventListener('scroll', update, { passive: true });
      requestAnimationFrame(() => {
        const activeTab = strip.querySelector('.pill-tab.active');
        if (activeTab && strip.scrollWidth > strip.clientWidth) {
          const targetLeft = activeTab.offsetLeft - (strip.clientWidth - activeTab.offsetWidth) / 2;
          strip.scrollLeft = Math.max(0, targetLeft);
        }
        update();
      });
    });
  }

  function renderRoute() {
    if (!appState.curriculum) return;
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const params = new URLSearchParams(location.search);

    if (path === '/') { setActiveNav('home'); document.title = 'Docker for All — Learn Docker from Beginner to Advanced'; renderHome(); }
    else if (path === '/learn') {
      const tr = params.get('track');
      if (tr) appState.activeTrackFilter = tr;
      setActiveNav('learn');
      document.title = 'Learning Tracks — Docker for All';
      renderLearnIndex();
    }
    else if (path.startsWith('/learn/')) { setActiveNav('learn'); renderLesson(decodeURIComponent(path.slice('/learn/'.length))); }
    else if (path === '/projects') { setActiveNav('projects'); document.title = 'Capstone Projects — Docker for All'; renderProjects(); }
    else if (path === '/sandbox') { setActiveNav('sandbox'); document.title = 'Interactive Playground — Docker for All'; renderSandbox(); }
    else if (path === '/builder') {
      const tabParam = params.get('tab');
      if (tabParam && ['dockerfile', 'dockerignore', 'compose', 'linter', 'cacheviz', 'composer'].includes(tabParam)) {
        appState.studioTab = tabParam;
      }
      setActiveNav('builder');
      document.title = 'Dockerfile Studio — Docker for All';
      renderStudio();
    }
    else if (path === '/cheatsheet') { setActiveNav('cheatsheet'); document.title = 'Cheat Sheet — Docker for All'; renderCheatSheet(); }
    else if (path === '/glossary') {
      const qParam = params.get('q');
      if (qParam !== null) {
        appState.glossaryFilterText = qParam;
        appState.activeGlossaryCat = 'all';
      }
      setActiveNav('glossary');
      document.title = 'Plain-English Glossary — Docker for All';
      renderGlossary();
    }
    else if (path === '/quiz') { setActiveNav('quiz'); document.title = 'Quizzes — Docker for All'; renderQuizHub(); }
    else if (path === '/profile') { setActiveNav('profile'); document.title = 'Progress & Certificate — Docker for All'; renderProfile(); }
    else { setActiveNav('home'); renderHome(); }
    attachPillScrollHints();
  }

  /* -------------------- Home -------------------- */
  function renderHome() {
    const tracks = appState.curriculum.tracks;
    const totalLessons = appState.lessonsBySlug.size;
    const completed = appState.progress.completedLessons.length;
    const pct = totalLessons ? Math.round((completed / totalLessons) * 100) : 0;
    const rank = getRank(appState.progress.xp);
    const streak = getStreakCount();
    const resumeSlug = appState.progress.lastLesson || tracks[0].lessons[0].slug;
    const resumeLesson = appState.lessonsBySlug.get(resumeSlug) || tracks[0].lessons[0];

    mainEl.innerHTML = `
      <div class="container fade-in">
        <section class="hero">
          <div>
            <div class="hero-eyebrow">✨ Free · Mobile-First · Offline PWA</div>
            <h1>Learn <span class="gradient-text">Docker</span> from Beginner to Production Pro</h1>
            <p class="hero-desc">
              Master containers, Dockerfiles, Compose, networking, multi-stage builds, security hardening, and BuildKit — with visual diagrams, linter, cache visualizer, live sandbox, and capstone projects.
            </p>
            <div class="hero-actions">
              <a href="/learn/${completed > 0 ? resumeLesson.slug : tracks[0].lessons[0].slug}" class="btn btn-primary" data-link>
                ${completed > 0 ? 'Continue Learning →' : 'Start Beginner Track →'}
              </a>
              <a href="/sandbox" class="btn btn-secondary" data-link>Try Live Sandbox</a>
            </div>
            <div class="hero-stats">
              <div class="stat-item"><strong>${totalLessons} Lessons</strong><span>3 Tracks · 3 Projects</span></div>
              <div class="stat-item"><strong>27 Quiz Qs</strong><span>+ Timed Mock Exam</span></div>
              <div class="stat-item"><strong>v2.2 PWA</strong><span>Offline · Brotli</span></div>
            </div>
          </div>

          <div class="hero-preview" aria-hidden="true">
            <div class="window-bar">
              <span class="win-dot r"></span><span class="win-dot y"></span><span class="win-dot g"></span>
              <span class="window-title">~/docker-for-all — zsh</span>
            </div>
            <div class="hero-terminal-body">
              <div><span class="t-prompt">➜</span> <span class="t-cmd">docker build -t my-api:1.0 .</span></div>
              <div class="t-dim">[1/5] FROM node:22-alpine (cached)</div>
              <div class="t-ok">✔ Image built · 134 MB · Security A+</div>
              <div style="margin-top:10px"><span class="t-prompt">➜</span> <span class="t-cmd">docker compose up -d</span></div>
              <div class="t-purple">✔ api · postgres · redis — all healthy</div>
              <div style="margin-top:10px"><span class="t-prompt">➜</span> <span class="t-cmd">docker inspect worker-oom</span></div>
              <div class="t-warn">⚠ ExitCode: 137 · OOMKilled: true</div>
            </div>
          </div>
        </section>

        <section class="progress-banner" aria-label="Your learning progress">
          <div class="progress-banner-left">
            <div class="progress-banner-top" style="margin-bottom:8px">
              <span class="rank-badge">${rank.icon} ${rank.label}</span>
              <strong style="font-size:0.9rem">${pct}% · 🔥 ${streak}d streak</strong>
            </div>
            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
            <div class="progress-meta" style="margin-top:8px">
              <span>⚡ ${appState.progress.xp} XP</span>
              <span>📚 ${completed}/${totalLessons} lessons</span>
              <span>🧪 ${appState.progress.completedChallenges.length + appState.progress.completedDebug.length}/${window.DFATerminal.CHALLENGES.length + window.DFATerminal.DEBUG_SCENARIOS.length} labs</span>
            </div>
          </div>
          <a href="/profile" class="btn btn-secondary btn-sm" data-link style="flex-shrink:0"><span class="btn-truncate">Progress & Certificate →</span></a>
        </section>

        <section class="section">
          <div class="section-head">
            <h2>Structured Learning Roadmap</h2>
            <p>Three progressive tracks taking you from your first container to hardened production deployments.</p>
          </div>
          <div class="track-grid">
            ${tracks.map((tr) => {
              const done = tr.lessons.filter((l) => appState.progress.completedLessons.includes(l.slug)).length;
              return `
                <a href="/learn" class="track-card" data-link data-track-jump="${tr.id}" style="--track-color:${tr.color}">
                  <span class="track-badge">${escapeHTML(tr.badge)}</span>
                  <h3>${escapeHTML(tr.title)}</h3>
                  <div class="track-subtitle">${escapeHTML(tr.subtitle)}</div>
                  <p>${escapeHTML(tr.description)}</p>
                  <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${Math.round((done / tr.lessons.length) * 100)}%;background:${tr.color}"></div></div>
                  <div class="track-footer">
                    <span>${done}/${tr.lessons.length} done · ${escapeHTML(tr.estimatedHours)}</span>
                    <span style="color:${tr.color}">Explore →</span>
                  </div>
                </a>`;
            }).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-head">
            <h2>Interactive Power Tools</h2>
            <p>Learn by building, linting, breaking, and debugging — right inside your browser.</p>
          </div>
          <div class="feature-grid">
            <a href="/builder?tab=dockerfile" class="feature-card" data-link>
              <div class="feature-icon">🛠️</div>
              <div><h3>Dockerfile Studio</h3><p>Generate Dockerfile, .dockerignore & compose.yaml with size comparison bars.</p></div>
            </a>
            <a href="/builder?tab=linter" class="feature-card" data-link>
              <div class="feature-icon">🔍</div>
              <div><h3>Dockerfile Linter</h3><p>Paste any Dockerfile to catch root users, unpinned tags, secrets, and cache traps.</p></div>
            </a>
            <a href="/builder?tab=cacheviz" class="feature-card" data-link>
              <div class="feature-icon">⚡</div>
              <div><h3>Layer Cache Visualizer</h3><p>Click any line to simulate edits and watch downstream layers invalidate live.</p></div>
            </a>
            <a href="/builder?tab=composer" class="feature-card" data-link>
              <div class="feature-icon">🧩</div>
              <div><h3>docker run Composer</h3><p>Visually compose secure CLI commands and launch them straight in the sandbox.</p></div>
            </a>
            <a href="/projects" class="feature-card" data-link>
              <div class="feature-icon">🚀</div>
              <div><h3>3 Capstone Projects</h3><p>Static Nginx, 3-tier Compose stack, and zero-downtime VPS with Caddy HTTPS.</p></div>
            </a>
            <a href="/profile" class="feature-card" data-link>
              <div class="feature-icon">🎓</div>
              <div><h3>Certificate & Backups</h3><p>Track streaks, bookmarks, offline cache size, and download a PNG certificate.</p></div>
            </a>
          </div>
        </section>
      </div>
    `;

    mainEl.querySelectorAll('[data-track-jump]').forEach((el) => {
      el.addEventListener('click', () => { appState.activeTrackFilter = el.getAttribute('data-track-jump'); });
    });
    mainEl.querySelectorAll('[data-studio-tab]').forEach((el) => {
      el.addEventListener('click', () => { appState.studioTab = el.getAttribute('data-studio-tab'); });
    });
  }

  /* -------------------- Tracks & Common Mistakes / Interview Q&A -------------------- */
  function renderLearnIndex() {
    const filter = appState.activeTrackFilter;
    const tracks = appState.curriculum.tracks.filter((tr) => filter === 'all' || tr.id === filter);

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
          <div>
            <h1>Docker Learning Tracks</h1>
            <p>Choose your level and explore visual lessons, common mistakes, and interview Q&A.</p>
          </div>
          <a href="/glossary" class="btn btn-secondary btn-sm nowrap" style="flex-shrink:0" data-link>📖 Glossary (${appState.glossary ? appState.glossary.terms.length : 44})</a>
        </div>

        <div class="pill-tabs" role="tablist">
          <button class="pill-tab ${filter === 'all' ? 'active' : ''}" data-filter="all">All Levels (${appState.lessonsBySlug.size})</button>
          ${appState.curriculum.tracks.map((tr) => `
            <button class="pill-tab ${filter === tr.id ? 'active' : ''}" data-filter="${tr.id}">${escapeHTML(tr.title)} (${tr.lessons.length})</button>
          `).join('')}
        </div>

        ${tracks.map((tr) => `
          <section class="section" style="margin-top:26px">
            <div style="display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin-bottom:12px">
              <span class="track-badge" style="--track-color:${tr.color}">${escapeHTML(tr.badge)}</span>
              <span style="font-size:0.84rem;color:var(--text-muted);font-weight:600">${escapeHTML(tr.estimatedHours)} · ${escapeHTML(tr.subtitle)}</span>
            </div>
            <div class="lesson-grid">
              ${tr.lessons.map((l, idx) => {
                const done = appState.progress.completedLessons.includes(l.slug);
                const bookmarked = appState.progress.bookmarks.includes(l.slug);
                return `
                  <a href="/learn/${l.slug}" class="lesson-row ${done ? 'completed' : ''}" data-link>
                    <div class="lesson-num">${done ? '✓' : idx + 1}</div>
                    <div class="lesson-row-body">
                      <div class="lesson-row-title">${escapeHTML(l.title)} ${bookmarked ? '🔖' : ''}</div>
                      <div class="lesson-row-summary">${formatInlineMarkdown(l.summary)}</div>
                      <div class="lesson-row-meta">
                        <span>⏱ ${escapeHTML(l.duration)}</span>
                        <span class="xp-pill">+${l.xp} XP</span>
                      </div>
                    </div>
                    <span style="color:var(--text-muted);font-weight:800">›</span>
                  </a>`;
              }).join('')}
            </div>

            <div class="extras-grid">
              ${(tr.commonMistakes && tr.commonMistakes.length) ? `
                <details class="extra-card">
                  <summary>⚠️ Common ${escapeHTML(tr.title)} Mistakes (${tr.commonMistakes.length})</summary>
                  ${tr.commonMistakes.map((m) => `<div class="extra-item"><strong>${escapeHTML(m.title)}</strong><span>${formatInlineMarkdown(m.fix)}</span></div>`).join('')}
                </details>
              ` : ''}
              ${(tr.interviewQuestions && tr.interviewQuestions.length) ? `
                <details class="extra-card">
                  <summary>💼 ${escapeHTML(tr.title)} Interview Prep (${tr.interviewQuestions.length})</summary>
                  ${tr.interviewQuestions.map((iq) => `<div class="extra-item"><strong>${formatInlineMarkdown(iq.q)}</strong><span>${formatInlineMarkdown(iq.a)}</span></div>`).join('')}
                </details>
              ` : ''}
            </div>
          </section>
        `).join('')}
      </div>
    `;

    mainEl.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.activeTrackFilter = btn.getAttribute('data-filter');
        renderLearnIndex();
      });
    });
  }

  /* -------------------- Lesson Reader (Bookmarks, Font Size, Share, Swipe) -------------------- */
  function renderLesson(slug) {
    const lesson = appState.lessonsBySlug.get(slug);
    if (!lesson) { navigate('/learn', { replace: true }); return; }

    document.title = `${lesson.title} — Docker for All`;
    appState.progress.lastLesson = slug;
    saveProgress();

    const isDone = appState.progress.completedLessons.includes(slug);
    const isBookmarked = appState.progress.bookmarks.includes(slug);
    const fontClass = appState.readerFontSize === 'lg' ? 'font-lg' : appState.readerFontSize === 'sm' ? 'font-sm' : '';

    const sidebarHTML = appState.curriculum.tracks.map((tr) => `
      <div class="sidebar-track-title" style="color:${tr.color}">${escapeHTML(tr.title)}</div>
      ${tr.lessons.map((l) => {
        const done = appState.progress.completedLessons.includes(l.slug);
        return `<a href="/learn/${l.slug}" class="sidebar-link ${l.slug === slug ? 'active' : ''}" data-link>
          <span>${escapeHTML(l.title)}</span>
          ${done ? '<span class="sidebar-check">✓</span>' : ''}
        </a>`;
      }).join('')}
    `).join('');

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="reader-layout">
          <aside class="reader-sidebar" aria-label="Course outline">${sidebarHTML}</aside>

          <article class="reader-article ${fontClass}" id="lesson-article">
            <div class="breadcrumbs">
              <a href="/learn" data-link>Tracks</a><span>/</span><span>${escapeHTML(lesson.trackTitle)}</span><span>/</span><span>Lesson ${lesson.order} of ${lesson.totalLessons}</span>
            </div>

            <div class="reader-tools">
              <button type="button" class="btn btn-secondary btn-sm" id="bookmark-btn">${isBookmarked ? '🔖 Saved' : '📑 Save'}</button>
              <button type="button" class="btn btn-secondary btn-sm" id="share-lesson-btn">↗ Share</button>
              <button type="button" class="btn btn-ghost btn-sm" id="font-dec-btn" aria-label="Smaller text">A−</button>
              <button type="button" class="btn btn-ghost btn-sm" id="font-inc-btn" aria-label="Larger text">A+</button>
            </div>

            <header class="reader-header">
              <span class="track-badge" style="--track-color:${lesson.trackColor}">${escapeHTML(lesson.difficulty)}</span>
              <h1>${escapeHTML(lesson.title)}</h1>
              <p class="reader-summary">${formatInlineMarkdown(lesson.summary)}</p>
              <div class="reader-meta">
                <span class="meta-chip">⏱ ${escapeHTML(lesson.duration)} read</span>
                <span class="meta-chip">⚡ +${lesson.xp} XP</span>
                ${isDone ? '<span class="meta-chip" style="color:var(--success)">✓ Completed</span>' : ''}
              </div>
            </header>

            <div class="objectives-box">
              <h3>What you’ll learn</h3>
              <ul>${(lesson.objectives || []).map((o) => `<li>${formatInlineMarkdown(o)}</li>`).join('')}</ul>
            </div>

            ${lesson.plainEnglish ? `
              <section class="plain-english-card" aria-label="In Plain English">
                <span class="pe-badge">💬 Start Here · In Plain English</span>
                <p>${formatInlineMarkdown(lesson.plainEnglish)}</p>
              </section>
            ` : ''}

            ${(lesson.keyTerms && lesson.keyTerms.length && appState.glossaryById.size) ? `
              <section class="key-terms-box" id="lesson-key-terms">
                <div class="key-terms-head">
                  <h3>📖 Key Terms in This Lesson <span style="font-weight:500;color:var(--text-muted);font-size:0.8rem">(tap any term)</span></h3>
                  <a href="/glossary" class="btn btn-ghost btn-sm" data-link>Full Glossary →</a>
                </div>
                <div class="key-terms-pills">
                  ${lesson.keyTerms.map((id) => {
                    const tm = appState.glossaryById.get(id);
                    return tm ? `<button type="button" class="term-pill" data-term-id="${escapeHTML(id)}">${escapeHTML(tm.term)}</button>` : '';
                  }).join('')}
                </div>
                <div class="term-def-panel" id="term-def-panel" hidden></div>
              </section>
            ` : ''}

            ${lesson.diagram ? window.DFADiagrams.render(lesson.diagram) : ''}

            ${(lesson.sections || []).map((s, si) => `
              <section class="lesson-section">
                <h2>${formatInlineMarkdown(s.heading)}</h2>
                ${s.body ? `<p>${formatInlineMarkdown(s.body)}</p>` : ''}
                ${s.table ? `
                  <div class="table-wrap"><table>
                    <thead><tr>${s.table.headers.map((h) => `<th>${formatInlineMarkdown(h)}</th>`).join('')}</tr></thead>
                    <tbody>${s.table.rows.map((row) => `<tr>${row.map((cell) => `<td>${formatInlineMarkdown(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
                  </table></div>
                ` : ''}
                ${s.code ? `
                  <div class="code-block">
                    <div class="code-header">
                      <span>${escapeHTML(s.codeTitle || s.codeLang || 'code')}</span>
                      <div class="code-actions">
                        ${s.tryCmd ? `<button type="button" class="code-btn try" data-try-cmd="${escapeHTML(s.tryCmd)}">▶ Try</button>` : ''}
                        <button type="button" class="code-btn" data-copy-idx="${si}">Copy</button>
                      </div>
                    </div>
                    <pre><code>${highlightCode(s.code, s.codeLang)}</code></pre>
                  </div>
                  ${(s.breakdown && s.breakdown.length) ? `
                    <div class="breakdown-card">
                      <div class="breakdown-title">🔎 Line-by-Line & Flag-by-Flag Breakdown</div>
                      <div class="breakdown-list">
                        ${s.breakdown.map((b) => `
                          <div class="breakdown-row">
                            <code class="breakdown-token">${escapeHTML(b.token)}</code>
                            <div class="breakdown-meaning">${formatInlineMarkdown(b.meaning)}</div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                ` : ''}
                ${s.callout ? `
                  <div class="callout ${escapeHTML(s.callout.type || 'tip')}">
                    <strong>${s.callout.type === 'warning' ? '⚠️ ' : s.callout.type === 'info' ? 'ℹ️ ' : '💡 '}${escapeHTML(s.callout.title)}</strong>
                    <p>${formatInlineMarkdown(s.callout.text)}</p>
                  </div>
                ` : ''}
              </section>
            `).join('')}

            ${lesson.proTip ? `
              <aside class="pro-tip-card" aria-label="Pro Tip">
                <span class="pro-tip-badge">⚡ Pro Tip</span>
                <p>${formatInlineMarkdown(lesson.proTip)}</p>
              </aside>
            ` : ''}

            ${(lesson.dosAndDonts && (lesson.dosAndDonts.dos?.length || lesson.dosAndDonts.donts?.length)) ? `
              <div class="dos-donts-grid">
                <section class="dd-card dos">
                  <h3>✅ Do’s</h3>
                  <ul>${(lesson.dosAndDonts.dos || []).map((item) => `<li>${formatInlineMarkdown(item)}</li>`).join('')}</ul>
                </section>
                <section class="dd-card donts">
                  <h3>🚫 Don’ts</h3>
                  <ul>${(lesson.dosAndDonts.donts || []).map((item) => `<li>${formatInlineMarkdown(item)}</li>`).join('')}</ul>
                </section>
              </div>
            ` : ''}

            ${(lesson.realWorldCheck && lesson.realWorldCheck.length) ? `
              <section class="real-world-card" aria-label="Now try this on your real laptop">
                <div class="rwc-head">
                  <span class="rwc-badge">💻 Now Try This on Your Real Laptop</span>
                  <span class="rwc-count" id="rwc-count"></span>
                </div>
                <ul class="rwc-list">
                  ${lesson.realWorldCheck.map((item, idx) => {
                    const checked = !!(appState.progress.realWorldChecks && appState.progress.realWorldChecks[`${slug}:${idx}`]);
                    return `<li class="${checked ? 'checked' : ''}"><label><input type="checkbox" data-rwc-idx="${idx}" ${checked ? 'checked' : ''} /><span>${formatInlineMarkdown(item)}</span></label></li>`;
                  }).join('')}
                </ul>
              </section>
            ` : ''}

            ${lesson.miniQuiz ? `
              <div class="mini-quiz">
                <h3>Quick Check</h3>
                <p class="mq-q">${formatInlineMarkdown(lesson.miniQuiz.question)}</p>
                <div class="mq-options">
                  ${lesson.miniQuiz.options.map((opt, idx) => `<button type="button" class="mq-option" data-mq-idx="${idx}">${formatInlineMarkdown(opt)}</button>`).join('')}
                </div>
                <div class="mq-feedback" id="mq-feedback" hidden></div>
              </div>
            ` : ''}

            <div class="reader-nav">
              <button type="button" class="btn ${isDone ? 'btn-secondary' : 'btn-primary'} btn-block" id="complete-lesson-btn">
                ${isDone ? '✓ Completed — Continue' : `Mark Complete & Earn +${lesson.xp} XP`}
              </button>
              <div class="nav-pair">
                ${lesson.prev ? `<a href="/learn/${lesson.prev.slug}" class="nav-link-card" data-link><span>← Previous</span><strong>${escapeHTML(lesson.prev.title)}</strong></a>` : '<div></div>'}
                ${lesson.next ? `<a href="/learn/${lesson.next.slug}" class="nav-link-card" data-link style="text-align:right"><span>Next →</span><strong>${escapeHTML(lesson.next.title)}</strong></a>` : `<a href="/projects" class="nav-link-card" data-link style="text-align:right"><span>Finished Tracks!</span><strong>Build Capstone Projects →</strong></a>`}
              </div>
            </div>
          </article>
        </div>
      </div>
    `;

    document.getElementById('bookmark-btn').onclick = () => {
      const idx = appState.progress.bookmarks.indexOf(slug);
      if (idx === -1) { appState.progress.bookmarks.push(slug); showToast('Lesson bookmarked!'); }
      else { appState.progress.bookmarks.splice(idx, 1); showToast('Bookmark removed'); }
      saveProgress();
      renderLesson(slug);
    };
    document.getElementById('share-lesson-btn').onclick = () => shareContent({ title: lesson.title, text: lesson.summary, url: location.href });
    document.getElementById('font-dec-btn').onclick = () => { appState.readerFontSize = appState.readerFontSize === 'lg' ? 'md' : 'sm'; renderLesson(slug); };
    document.getElementById('font-inc-btn').onclick = () => { appState.readerFontSize = appState.readerFontSize === 'sm' ? 'md' : 'lg'; renderLesson(slug); };

    const defPanel = document.getElementById('term-def-panel');
    mainEl.querySelectorAll('[data-term-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-term-id');
        const tm = appState.glossaryById.get(id);
        if (!tm || !defPanel) return;
        const alreadyActive = btn.classList.contains('active');
        mainEl.querySelectorAll('[data-term-id]').forEach((b) => b.classList.remove('active'));
        if (alreadyActive) {
          defPanel.hidden = true;
          btn.blur();
          return;
        }
        btn.classList.add('active');
        defPanel.hidden = false;
        defPanel.innerHTML = `<strong>${escapeHTML(tm.term)}</strong><p>${formatInlineMarkdown(tm.simple)}</p><p class="term-analogy">Analogy: ${formatInlineMarkdown(tm.analogy)}</p>`;
      });
    });

    mainEl.querySelectorAll('[data-copy-idx]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(lesson.sections[Number(btn.getAttribute('data-copy-idx'))].code));
    });
    mainEl.querySelectorAll('[data-try-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => { runInTerminal(btn.getAttribute('data-try-cmd')); navigate('/sandbox'); });
    });

    if (lesson.realWorldCheck && lesson.realWorldCheck.length) {
      const countEl = document.getElementById('rwc-count');
      const updateRwcCount = () => {
        if (!countEl) return;
        const done = lesson.realWorldCheck.filter((_, i) => appState.progress.realWorldChecks && appState.progress.realWorldChecks[`${slug}:${i}`]).length;
        countEl.textContent = `${done}/${lesson.realWorldCheck.length} tried`;
      };
      updateRwcCount();
      mainEl.querySelectorAll('[data-rwc-idx]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const idx = Number(cb.getAttribute('data-rwc-idx'));
          if (!appState.progress.realWorldChecks || typeof appState.progress.realWorldChecks !== 'object') {
            appState.progress.realWorldChecks = {};
          }
          const key = `${slug}:${idx}`;
          if (cb.checked) appState.progress.realWorldChecks[key] = true;
          else delete appState.progress.realWorldChecks[key];
          cb.closest('li').classList.toggle('checked', cb.checked);
          saveProgress();
          updateRwcCount();
        });
      });
    }

    if (lesson.miniQuiz) {
      const fb = document.getElementById('mq-feedback');
      mainEl.querySelectorAll('[data-mq-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.getAttribute('data-mq-idx'));
          const correct = lesson.miniQuiz.answer;
          mainEl.querySelectorAll('[data-mq-idx]').forEach((b, bi) => {
            b.disabled = true;
            if (bi === correct) b.classList.add('correct');
            else if (bi === picked) b.classList.add('wrong');
          });
          fb.hidden = false;
          fb.innerHTML = `${picked === correct ? '✅ <strong>Correct!</strong> ' : '❌ <strong>Not quite.</strong> '}${formatInlineMarkdown(lesson.miniQuiz.explanation)}`;
        });
      });
    }

    document.getElementById('complete-lesson-btn').onclick = () => {
      markLessonComplete(slug, lesson.xp);
      if (lesson.next) navigate(`/learn/${lesson.next.slug}`);
      else renderLesson(slug);
    };

    // Mobile swipe navigation between lessons
    const article = document.getElementById('lesson-article');
    let startX = 0; let startY = 0;
    article.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; startY = e.changedTouches[0].screenY; }, { passive: true });
    article.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - startX;
      const dy = Math.abs(e.changedTouches[0].screenY - startY);
      if (Math.abs(dx) > 90 && dy < 55) {
        if (dx < 0 && lesson.next) navigate(`/learn/${lesson.next.slug}`);
        else if (dx > 0 && lesson.prev) navigate(`/learn/${lesson.prev.slug}`);
      }
    }, { passive: true });
  }

  /* -------------------- Capstone Projects -------------------- */
  function renderProjects() {
    const pData = appState.projects;
    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head">
          <h1>${escapeHTML(pData.title)}</h1>
          <p>${escapeHTML(pData.subtitle)}</p>
        </div>

        ${pData.projects.map((p) => {
          const done = appState.progress.completedProjects.includes(p.id);
          return `
            <article class="project-card" style="border-top:4px solid ${p.color}">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center">
                <span class="track-badge" style="--track-color:${p.color}">${escapeHTML(p.level)} · ⏱ ${escapeHTML(p.duration)}</span>
                <span class="xp-pill">+${p.xp} XP</span>
              </div>
              <h3 style="margin:10px 0 6px;font-size:1.3rem">${escapeHTML(p.title)}</h3>
              <p style="margin:0 0 10px;color:var(--text-secondary)">${escapeHTML(p.summary)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                ${p.stack.map((s) => `<span class="meta-chip">${escapeHTML(s)}</span>`).join('')}
              </div>

              ${p.steps.map((st, si) => `
                <div class="project-step">
                  <h4>Step ${si + 1}: ${escapeHTML(st.title)}</h4>
                  <p>${escapeHTML(st.desc)}</p>
                  <div class="code-block">
                    <div class="code-header">
                      <span>${escapeHTML(st.codeTitle)}</span>
                      <div class="code-actions">
                        <button type="button" class="code-btn" data-proj-copy="${p.id}:${si}">Copy</button>
                      </div>
                    </div>
                    <pre><code>${highlightCode(st.code, st.codeLang)}</code></pre>
                  </div>
                </div>
              `).join('')}

              <button type="button" class="btn ${done ? 'btn-secondary' : 'btn-primary'} btn-sm" style="margin-top:12px" data-complete-proj="${p.id}" data-proj-xp="${p.xp}">
                ${done ? '✓ Project Completed' : `Mark Project Complete (+${p.xp} XP)`}
              </button>
            </article>`;
        }).join('')}
      </div>
    `;

    mainEl.querySelectorAll('[data-proj-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [pid, si] = btn.getAttribute('data-proj-copy').split(':');
        const proj = pData.projects.find((x) => x.id === pid);
        copyText(proj.steps[Number(si)].code, 'Snippet copied!');
      });
    });

    mainEl.querySelectorAll('[data-complete-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-complete-proj');
        const xp = Number(btn.getAttribute('data-proj-xp'));
        if (!appState.progress.completedProjects.includes(pid)) {
          appState.progress.completedProjects.push(pid);
          appState.progress.xp += xp;
          saveProgress();
          showToast(`🚀 Project complete! +${xp} XP earned`);
          renderProjects();
        }
      });
    });
  }

  /* -------------------- Interactive Sandbox v2 -------------------- */
  function runInTerminal(rawCmd) {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    appState.terminalState.history.push(cmd);
    appState.terminalState.histIndex = appState.terminalState.history.length;
    appState.terminalLog.push({ type: 'cmd', text: `➜ ${cmd}` });
    const out = window.DFATerminal.executeCommand(appState.terminalState, cmd);
    if (out.length === 1 && out[0].type === 'CLEAR') appState.terminalLog = [];
    else appState.terminalLog.push(...out);

    window.DFATerminal.CHALLENGES.forEach((ch) => {
      if (!appState.progress.completedChallenges.includes(ch.id) && ch.check(appState.terminalState)) {
        appState.progress.completedChallenges.push(ch.id);
        appState.progress.xp += ch.xp;
        saveProgress();
        showToast(`🏆 Lab done: ${ch.title} (+${ch.xp} XP)`);
      }
    });
    window.DFATerminal.DEBUG_SCENARIOS.forEach((sc) => {
      if (!appState.progress.completedDebug.includes(sc.id) && sc.check(appState.terminalState)) {
        appState.progress.completedDebug.push(sc.id);
        appState.progress.xp += sc.xp;
        saveProgress();
        showToast(`🐞 Debug solved: ${sc.title} (+${sc.xp} XP)`);
      }
    });
    saveSandbox();
  }

  function renderSandbox() {
    const st = appState.terminalState;
    const tab = appState.sandboxTab;
    const quick = [
      'docker run --rm hello-world',
      'docker pull nginx:alpine && docker run -d --name web -p 8080:80 nginx:alpine',
      'docker ps -a',
      'docker volume create pgdata',
      'docker network create app-net',
      'docker compose up -d',
      'docker stats',
      'help',
    ];

    let sideHTML = '';
    if (tab === 'labs') {
      sideHTML = window.DFATerminal.CHALLENGES.map((ch) => {
        const done = appState.progress.completedChallenges.includes(ch.id);
        return `
          <div class="challenge-item ${done ? 'done' : ''}">
            <div class="challenge-check">${done ? '✓' : ''}</div>
            <div>
              <h4>${escapeHTML(ch.title)} <span style="color:var(--text-muted);font-size:0.74rem">+${ch.xp} XP</span></h4>
              <p>${escapeHTML(ch.desc)}</p>
              <button type="button" class="challenge-hint" data-quick-cmd="${escapeHTML(ch.hint)}">$ ${escapeHTML(ch.hint)}</button>
            </div>
          </div>`;
      }).join('');
    } else if (tab === 'debug') {
      sideHTML = window.DFATerminal.DEBUG_SCENARIOS.map((sc) => {
        const done = appState.progress.completedDebug.includes(sc.id);
        return `
          <div class="challenge-item ${done ? 'done' : ''}">
            <div class="challenge-check">${done ? '✓' : '🐞'}</div>
            <div style="width:100%">
              <h4>${escapeHTML(sc.title)} <span style="color:var(--text-muted);font-size:0.72rem">${escapeHTML(sc.difficulty)} · +${sc.xp} XP</span></h4>
              <p>${escapeHTML(sc.prompt)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:0.72rem" data-start-debug="${sc.id}">Load Broken State</button>
                <button type="button" class="challenge-hint" data-quick-cmd="${escapeHTML(sc.steps[sc.steps.length - 1])}">Run Fix Hint</button>
              </div>
            </div>
          </div>`;
      }).join('');
    } else {
      sideHTML = `
        <div class="inspector-group">
          <strong>Containers (${st.containers.length})</strong>
          ${st.containers.length ? st.containers.map((c) => `<span class="inspector-pill">${c.status === 'Up' ? '🟢' : '🔴'} ${escapeHTML(c.name)}</span>`).join('') : '<span style="color:var(--text-muted)">None</span>'}
        </div>
        <div class="inspector-group">
          <strong>Images (${st.images.length})</strong>
          ${st.images.map((i) => `<span class="inspector-pill">${escapeHTML(i.repo)}:${escapeHTML(i.tag)}</span>`).join('')}
        </div>
        <div class="inspector-group">
          <strong>Volumes (${st.volumes.length})</strong>
          ${st.volumes.length ? st.volumes.map((v) => `<span class="inspector-pill">💾 ${escapeHTML(v)}</span>`).join('') : '<span style="color:var(--text-muted)">None</span>'}
        </div>
        <div class="inspector-group">
          <strong>Networks (${st.networks.length})</strong>
          ${st.networks.map((n) => `<span class="inspector-pill">🌐 ${escapeHTML(n.name)}</span>`).join('')}
        </div>
      `;
    }

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head-row">
          <div>
            <h1>Interactive Docker Playground</h1>
            <p>Supports <code>&&</code> chaining, <code>Tab</code> autocomplete, live state inspection & debugging scenarios.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm nowrap" style="flex-shrink:0" id="reset-engine-btn">↺ Reset Engine</button>
        </div>

        <div class="sandbox-layout">
          <div>
            <div class="terminal-shell">
              <div class="window-bar">
                <span class="win-dot r"></span><span class="win-dot y"></span><span class="win-dot g"></span>
                <span class="window-title">docker-for-all — virtual engine v27.3</span>
              </div>
              <div class="terminal-output" id="terminal-output">
                ${appState.terminalLog.map((l) => `<div class="term-line ${l.type}">${escapeHTML(l.text)}</div>`).join('')}
              </div>
              <form class="terminal-input-row" id="terminal-form">
                <span class="term-prompt-label">➜ ~</span>
                <input type="text" class="terminal-input" id="terminal-input" placeholder="docker ps" autocomplete="off" autocapitalize="none" spellcheck="false" />
                <button type="submit" class="btn btn-primary btn-sm">Run</button>
              </form>
            </div>
            <div class="quick-cmds">
              ${quick.map((c) => `<button type="button" class="chip-cmd" data-quick-cmd="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join('')}
            </div>
          </div>

          <aside class="challenges-card">
            <div class="panel-tabs">
              <button type="button" class="panel-tab ${tab === 'labs' ? 'active' : ''}" data-stab="labs">Labs (${appState.progress.completedChallenges.length}/6)</button>
              <button type="button" class="panel-tab ${tab === 'debug' ? 'active' : ''}" data-stab="debug">Debug (${appState.progress.completedDebug.length}/3)</button>
              <button type="button" class="panel-tab ${tab === 'state' ? 'active' : ''}" data-stab="state">State (${st.containers.length})</button>
            </div>
            ${sideHTML}
          </aside>
        </div>
      </div>
    `;

    const outEl = document.getElementById('terminal-output');
    outEl.scrollTop = outEl.scrollHeight;
    const inputEl = document.getElementById('terminal-input');

    document.getElementById('terminal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runInTerminal(inputEl.value);
      inputEl.value = '';
      renderSandbox();
      document.getElementById('terminal-input').focus();
    });

    inputEl.addEventListener('keydown', (e) => {
      const h = appState.terminalState.history;
      if (e.key === 'Tab') {
        e.preventDefault();
        const matches = window.DFATerminal.autocomplete(appState.terminalState, inputEl.value);
        if (matches.length === 1) inputEl.value = matches[0];
        else if (matches.length > 1) {
          appState.terminalLog.push({ type: 'dim', text: matches.join('   ') });
          renderSandbox();
          const next = document.getElementById('terminal-input');
          next.value = inputEl.value;
          next.focus();
        }
      } else if (e.key === 'ArrowUp' && h.length) {
        e.preventDefault();
        appState.terminalState.histIndex = Math.max(0, appState.terminalState.histIndex - 1);
        inputEl.value = h[appState.terminalState.histIndex] || '';
      } else if (e.key === 'ArrowDown' && h.length) {
        e.preventDefault();
        appState.terminalState.histIndex = Math.min(h.length, appState.terminalState.histIndex + 1);
        inputEl.value = h[appState.terminalState.histIndex] || '';
      }
    });

    document.getElementById('reset-engine-btn').onclick = () => {
      appState.terminalState = window.DFATerminal.createState();
      appState.terminalLog = [{ type: 'info', text: '↺ Virtual Docker engine reset cleanly.' }];
      try { localStorage.removeItem(SANDBOX_KEY); } catch {}
      renderSandbox();
    };

    mainEl.querySelectorAll('[data-stab]').forEach((b) => {
      b.addEventListener('click', () => { appState.sandboxTab = b.getAttribute('data-stab'); renderSandbox(); });
    });
    mainEl.querySelectorAll('[data-start-debug]').forEach((b) => {
      b.addEventListener('click', () => {
        const sc = window.DFATerminal.DEBUG_SCENARIOS.find((x) => x.id === b.getAttribute('data-start-debug'));
        if (sc) {
          sc.setup(appState.terminalState);
          appState.terminalLog.push({ type: 'info', text: `🐞 Loaded debug scenario: ${sc.title}\n${sc.prompt}\nTry: ${sc.steps[0]}` });
          saveSandbox();
          showToast(`Loaded "${sc.title}" into terminal`);
          renderSandbox();
        }
      });
    });
    mainEl.querySelectorAll('[data-quick-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        runInTerminal(btn.getAttribute('data-quick-cmd'));
        renderSandbox();
        if (window.innerWidth < 768) {
          const termEl = document.querySelector('.terminal-shell');
          if (termEl) termEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* -------------------- Studio (Dockerfile | .dockerignore | compose | Linter | CacheViz | Composer) -------------------- */
  function renderStudio() {
    const tab = appState.studioTab;
    const tabs = [
      { id: 'dockerfile', label: 'Dockerfile' },
      { id: 'dockerignore', label: '.dockerignore' },
      { id: 'compose', label: 'compose.yaml' },
      { id: 'linter', label: '🔍 Linter' },
      { id: 'cacheviz', label: '⚡ Cache Visualizer' },
      { id: 'composer', label: '🧩 run Composer' },
    ];

    let bodyHTML = '';
    let bindStudio = () => {};

    if (tab === 'dockerfile' || tab === 'dockerignore' || tab === 'compose') {
      const opts = appState.builderOpts;
      const res = window.DFABuilder.generate(opts);
      const scoreColor = res.score >= 85 ? 'var(--success)' : res.score >= 65 ? 'var(--warning)' : 'var(--danger)';
      const activeText = tab === 'dockerfile' ? res.code : tab === 'dockerignore' ? res.dockerignore : res.compose;
      const activeLang = tab === 'dockerfile' ? 'dockerfile' : tab === 'compose' ? 'yaml' : 'text';
      const activeFilename = tab === 'dockerfile' ? 'Dockerfile' : tab === 'dockerignore' ? '.dockerignore' : 'compose.yaml';
      const optPct = Math.max(4, Math.round((res.sizeMB / res.baselineMB) * 100));

      bodyHTML = `
        <div class="builder-layout">
          <div class="builder-controls">
            <div>
              <strong style="font-size:0.85rem;display:block;margin-bottom:8px">Stack</strong>
              <div class="stack-grid">
                ${Object.entries(window.DFABuilder.STACKS).map(([k, v]) => `
                  <button type="button" class="stack-btn ${opts.stack === k ? 'active' : ''}" data-stack="${k}">${escapeHTML(v.label)}</button>
                `).join('')}
              </div>
            </div>
            <div class="studio-inputs">
              <div class="field"><label for="st-name">App / Service Name</label><input id="st-name" value="${escapeHTML(opts.appName)}" /></div>
              <div class="field"><label for="st-port">Port</label><input id="st-port" type="number" min="1" max="65535" value="${escapeHTML(opts.port)}" /></div>
            </div>
            ${[
              { key: 'minimal', title: 'Minimal Base Image (Alpine / Slim / Scratch)', desc: 'Cuts size & OS CVEs' },
              { key: 'multiStage', title: 'Multi-Stage Build', desc: 'Drops compilers & dev tools' },
              { key: 'nonRoot', title: 'Non-Root USER + Read-Only Hardening', desc: 'Least-privilege runtime' },
              { key: 'cacheMount', title: 'BuildKit Cache Mount', desc: 'Faster cached installs' },
              { key: 'healthcheck', title: 'HEALTHCHECK Probe', desc: 'Orchestrator readiness check' },
            ].map((item) => `
              <label class="toggle-row">
                <div><strong>${escapeHTML(item.title)}</strong><span>${escapeHTML(item.desc)}</span></div>
                <span class="switch"><input type="checkbox" data-opt="${item.key}" ${opts[item.key] ? 'checked' : ''} /><span class="slider"></span></span>
              </label>
            `).join('')}
          </div>

          <div>
            <div class="score-row">
              <div class="metric-card">
                <strong style="color:${res.sizeMB < 100 ? 'var(--success)' : res.sizeMB < 300 ? 'var(--brand-500)' : 'var(--warning)'}">~${res.sizeMB} MB</strong>
                <span>${res.savingsPct}% smaller than unoptimized</span>
              </div>
              <div class="metric-card">
                <strong style="color:${scoreColor}">${res.grade} · ${res.score}/100</strong>
                <span>Production Readiness</span>
              </div>
            </div>

            <div class="size-compare-bar">
              <div class="size-bar-row"><span>Unoptimized</span><div class="size-bar-bg"><div class="size-bar-fill" style="width:100%;background:var(--warning)"></div></div><span>${res.baselineMB} MB</span></div>
              <div class="size-bar-row"><span>Optimized</span><div class="size-bar-bg"><div class="size-bar-fill" style="width:${optPct}%;background:var(--success)"></div></div><span>${res.sizeMB} MB</span></div>
            </div>

            <div class="code-block">
              <div class="code-header">
                <span>${activeFilename}</span>
                <div class="code-actions">
                  <button type="button" class="code-btn" id="studio-share">Share</button>
                  <button type="button" class="code-btn" id="studio-dl">Download</button>
                  <button type="button" class="code-btn try" id="studio-copy">Copy</button>
                </div>
              </div>
              <pre><code>${highlightCode(activeText, activeLang)}</code></pre>
            </div>
            ${tab === 'compose' ? window.DFADiagrams.render('network-dns') : ''}
          </div>
        </div>`;

      bindStudio = () => {
        mainEl.querySelectorAll('[data-stack]').forEach((b) => {
          b.onclick = () => {
            const k = b.getAttribute('data-stack');
            appState.builderOpts.stack = k;
            appState.builderOpts.port = window.DFABuilder.STACKS[k].port;
            renderStudio();
          };
        });
        mainEl.querySelectorAll('[data-opt]').forEach((c) => {
          c.onchange = () => {
            appState.builderOpts[c.getAttribute('data-opt')] = c.checked;
            renderStudio();
          };
        });
        const nameIn = document.getElementById('st-name');
        const portIn = document.getElementById('st-port');
        if (nameIn) nameIn.onchange = () => { appState.builderOpts.appName = nameIn.value; renderStudio(); };
        if (portIn) portIn.onchange = () => {
          const parsed = Number(portIn.value);
          appState.builderOpts.port = parsed >= 1 && parsed <= 65535
            ? Math.round(parsed)
            : window.DFABuilder.STACKS[appState.builderOpts.stack].port;
          renderStudio();
        };
        document.getElementById('studio-copy').onclick = () => copyText(activeText, `${activeFilename} copied!`);
        document.getElementById('studio-dl').onclick = () => downloadFile(activeFilename, activeText);
        document.getElementById('studio-share').onclick = () => shareContent({ title: activeFilename, text: activeText });
      };
    } else if (tab === 'linter') {
      const report = window.DFALinter.analyze(appState.linterInput);
      const col = report.score >= 82 ? 'var(--success)' : report.score >= 60 ? 'var(--warning)' : 'var(--danger)';
      bodyHTML = `
        <div class="builder-layout">
          <div class="builder-controls">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong>Paste Your Dockerfile</strong>
              <button type="button" class="btn btn-ghost btn-sm" id="lint-load-sample">Load Bad Sample</button>
            </div>
            <textarea class="linter-textarea" id="linter-input" spellcheck="false" aria-label="Dockerfile source to lint">${escapeHTML(appState.linterInput)}</textarea>
            <button type="button" class="btn btn-primary btn-sm" id="lint-run-btn">Analyze Dockerfile (Ctrl+Enter)</button>
          </div>
          <div>
            <div class="score-row">
              <div class="metric-card"><strong style="color:${col}">${report.grade} · ${report.score}/100</strong><span>Health Score</span></div>
              <div class="metric-card"><strong>${report.counts.error} err · ${report.counts.warn} warn</strong><span>${report.findings.length} total findings</span></div>
            </div>
            <div class="finding-list">
              ${report.findings.length ? report.findings.map((f) => `
                <div class="finding-item ${f.severity}">
                  <div class="finding-head">
                    <strong>${formatInlineMarkdown(f.title)}</strong>
                    <span class="sev-badge ${f.severity}">${f.severity}${f.line ? ` · L${f.line}` : ''}</span>
                  </div>
                  <div style="color:var(--text-secondary)">${formatInlineMarkdown(f.fix)}</div>
                </div>
              `).join('') : '<div class="callout"><strong>✅ Flawless Dockerfile!</strong><p>All 12 best-practice checks passed.</p></div>'}
            </div>
          </div>
        </div>`;

      bindStudio = () => {
        const ta = document.getElementById('linter-input');
        document.getElementById('lint-run-btn').onclick = () => { appState.linterInput = ta.value; renderStudio(); };
        ta.addEventListener('keydown', (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            appState.linterInput = ta.value;
            renderStudio();
          }
        });
        document.getElementById('lint-load-sample').onclick = () => { appState.linterInput = window.DFALinter.SAMPLE_BAD; renderStudio(); };
      };
    } else if (tab === 'cacheviz') {
      const viz = window.DFACacheViz.compute(appState.cacheVizPreset, appState.cacheVizEdited);
      bodyHTML = `
        <div class="builder-controls">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${Object.entries(window.DFACacheViz.PRESETS).map(([k, v]) => `
                <button type="button" class="pill-tab ${appState.cacheVizPreset === k ? 'active' : ''}" data-cvp="${k}">${escapeHTML(v.label)}</button>
              `).join('')}
            </div>
            <span class="timer-pill">~${viz.estSeconds}s rebuild · ${viz.rebuiltCount}/${viz.layers.length} layers</span>
          </div>
          <p style="margin:0;font-size:0.9rem;color:var(--text-secondary)">${escapeHTML(viz.preset.desc)} <strong>Click any layer below</strong> to simulate modifying that file.</p>
          <div class="cache-layers">
            ${viz.layers.map((l) => {
              const cls = l.status.toLowerCase();
              return `
                <button type="button" class="cache-layer-btn ${cls}" data-cv-idx="${l.index}">
                  <div style="min-width:0">
                    <span class="cache-code">${escapeHTML(l.instr)}</span>
                    <span class="cache-note">${escapeHTML(l.note)}${l.size ? ` · ~${l.size} MB` : ''}</span>
                  </div>
                  <span class="cache-status-pill ${cls}">${l.status}</span>
                </button>`;
            }).join('')}
          </div>
        </div>`;

      bindStudio = () => {
        mainEl.querySelectorAll('[data-cvp]').forEach((b) => {
          b.onclick = () => {
            appState.cacheVizPreset = b.getAttribute('data-cvp');
            appState.cacheVizEdited = appState.cacheVizPreset === 'bad' ? 2 : 4;
            renderStudio();
          };
        });
        mainEl.querySelectorAll('[data-cv-idx]').forEach((b) => {
          b.onclick = () => {
            appState.cacheVizEdited = Number(b.getAttribute('data-cv-idx'));
            renderStudio();
          };
        });
      };
    } else if (tab === 'composer') {
      const o = appState.runComposerOpts;
      const cmd = window.DFARunComposer.buildCommand(o);
      bodyHTML = `
        <div class="builder-layout">
          <div class="builder-controls">
            <div class="composer-grid">
              <div class="field"><label for="rc-image">Image</label><input id="rc-image" data-rc="image" value="${escapeHTML(o.image)}" /></div>
              <div class="field"><label for="rc-name">Container Name</label><input id="rc-name" data-rc="name" value="${escapeHTML(o.name)}" /></div>
              <div class="field"><label for="rc-hp">Host Port</label><input id="rc-hp" data-rc="hostPort" value="${escapeHTML(o.hostPort)}" /></div>
              <div class="field"><label for="rc-cp">Container Port</label><input id="rc-cp" data-rc="containerPort" value="${escapeHTML(o.containerPort)}" /></div>
              <div class="field"><label for="rc-vn">Volume Name</label><input id="rc-vn" data-rc="volumeName" placeholder="pgdata" value="${escapeHTML(o.volumeName)}" /></div>
              <div class="field"><label for="rc-vt">Volume Target</label><input id="rc-vt" data-rc="volumeTarget" value="${escapeHTML(o.volumeTarget)}" /></div>
              <div class="field"><label for="rc-net">Network</label><input id="rc-net" data-rc="network" placeholder="app-net" value="${escapeHTML(o.network)}" /></div>
              <div class="field"><label for="rc-mem">Memory Limit</label><input id="rc-mem" data-rc="memory" value="${escapeHTML(o.memory)}" /></div>
              <div class="field"><label for="rc-cpus">CPUs Limit</label><input id="rc-cpus" data-rc="cpus" placeholder="1.0" value="${escapeHTML(o.cpus)}" /></div>
            </div>
            <div class="composer-grid">
              ${[
                { key: 'detached', label: 'Detached <span class="nowrap">(-d)</span>' },
                { key: 'autoRm', label: 'Auto-remove <span class="nowrap">(--rm)</span>' },
                { key: 'readOnly', label: 'Read-only FS' },
                { key: 'capDropAll', label: 'Drop all caps' },
              ].map((tItem) => `
                <label class="toggle-row"><strong>${tItem.label}</strong><span class="switch"><input type="checkbox" data-rc-bool="${tItem.key}" ${o[tItem.key] ? 'checked' : ''} /><span class="slider"></span></span></label>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="code-block code-wrap" style="margin-top:0">
              <div class="code-header">
                <span>Generated Command</span>
                <div class="code-actions">
                  <button type="button" class="code-btn try" id="rc-run-sandbox">▶ Run in Sandbox</button>
                  <button type="button" class="code-btn" id="rc-copy">Copy</button>
                </div>
              </div>
              <pre><code>${highlightCode(cmd, 'bash')}</code></pre>
            </div>
          </div>
        </div>`;

      bindStudio = () => {
        mainEl.querySelectorAll('[data-rc]').forEach((inp) => {
          inp.oninput = () => {
            appState.runComposerOpts[inp.getAttribute('data-rc')] = inp.value;
            const next = window.DFARunComposer.buildCommand(appState.runComposerOpts);
            const codeEl = mainEl.querySelector('.code-block pre code');
            if (codeEl) codeEl.innerHTML = highlightCode(next, 'bash');
          };
        });
        mainEl.querySelectorAll('[data-rc-bool]').forEach((chk) => {
          chk.onchange = () => {
            appState.runComposerOpts[chk.getAttribute('data-rc-bool')] = chk.checked;
            renderStudio();
          };
        });
        document.getElementById('rc-copy').onclick = () => copyText(window.DFARunComposer.buildCommand(appState.runComposerOpts), 'Command copied!');
        document.getElementById('rc-run-sandbox').onclick = () => {
          runInTerminal(window.DFARunComposer.buildCommand(appState.runComposerOpts));
          navigate('/sandbox');
        };
      };
    }

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head">
          <h1>Dockerfile Studio & Visual Tools</h1>
          <p>Build optimized stacks, lint existing Dockerfiles, visualize layer caching, and compose run commands.</p>
        </div>
        <div class="pill-tabs" role="tablist">
          ${tabs.map((tb) => `<button type="button" role="tab" aria-selected="${tab === tb.id}" class="pill-tab ${tab === tb.id ? 'active' : ''}" data-studio-tab-btn="${tb.id}">${tb.label}</button>`).join('')}
        </div>
        ${bodyHTML}
      </div>
    `;

    mainEl.querySelectorAll('[data-studio-tab-btn]').forEach((btn) => {
      btn.addEventListener('click', () => { appState.studioTab = btn.getAttribute('data-studio-tab-btn'); renderStudio(); });
    });
    bindStudio();
    attachPillScrollHints();
  }

  /* -------------------- Plain-English Glossary Page -------------------- */
  function renderGlossary() {
    const g = appState.glossary;
    const cats = ['all', ...Array.from(new Set(g.terms.map((tm) => tm.category)))];
    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head-row">
          <div>
            <h1>${escapeHTML(g.title)}</h1>
            <p>${escapeHTML(g.subtitle)}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm nowrap" style="flex-shrink:0" id="print-glossary-btn">🖨 Print / PDF</button>
        </div>
        <input type="search" class="cheat-search" id="glossary-search" placeholder="Search any term (e.g. daemon, port, volume, SIGTERM, DNS)..." value="${escapeHTML(appState.glossaryFilterText)}" />
        <div class="pill-tabs">
          ${cats.map((c) => `<button type="button" class="pill-tab ${appState.activeGlossaryCat === c ? 'active' : ''}" data-gcat="${escapeHTML(c)}">${c === 'all' ? `All (${g.terms.length})` : escapeHTML(c)}</button>`).join('')}
        </div>
        <div class="glossary-grid" id="glossary-grid">
          ${g.terms.map((tm) => `
            <article class="glossary-card" data-gcard="${escapeHTML(tm.category)}" data-gblob="${escapeHTML(`${tm.term} ${tm.category} ${tm.simple} ${tm.analogy}`.toLowerCase())}">
              <div class="glossary-card-head">
                <h3>${escapeHTML(tm.term)}</h3>
                <span class="meta-chip">${escapeHTML(tm.category)}</span>
              </div>
              <p>${formatInlineMarkdown(tm.simple)}</p>
              <p class="glossary-analogy">💡 <strong>Think of it like:</strong> ${formatInlineMarkdown(tm.analogy)}</p>
            </article>
          `).join('')}
        </div>
        <div class="cheat-empty" id="glossary-empty" hidden>No glossary terms match your search.</div>
      </div>
    `;

    function applyGlossaryFilter() {
      const q = appState.glossaryFilterText.trim().toLowerCase();
      const cat = appState.activeGlossaryCat;
      let visible = 0;
      mainEl.querySelectorAll('[data-gcard]').forEach((card) => {
        const ok = (cat === 'all' || card.getAttribute('data-gcard') === cat) && (!q || card.getAttribute('data-gblob').includes(q));
        card.style.display = ok ? '' : 'none';
        if (ok) visible += 1;
      });
      document.getElementById('glossary-empty').hidden = visible > 0;
    }

    document.getElementById('glossary-search').addEventListener('input', (e) => {
      appState.glossaryFilterText = e.target.value;
      document.getElementById('print-glossary-btn').onclick = () => window.print();
    applyGlossaryFilter();
    });
    mainEl.querySelectorAll('[data-gcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.activeGlossaryCat = btn.getAttribute('data-gcat');
        mainEl.querySelectorAll('[data-gcat]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('print-glossary-btn').onclick = () => window.print();
    applyGlossaryFilter();
      });
    });
    document.getElementById('print-glossary-btn').onclick = () => window.print();
    applyGlossaryFilter();
  }

  /* -------------------- Cheat Sheet (In-Place Filtering — smooth on mobile!) -------------------- */
  function renderCheatSheet() {
    const cs = appState.cheatsheet;
    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head-row">
          <div>
            <h1>${escapeHTML(cs.title)}</h1>
            <p>${escapeHTML(cs.subtitle)}</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm nowrap" style="flex-shrink:0" id="print-cheat-btn">🖨 Print / PDF</button>
        </div>
        <input type="search" class="cheat-search" id="cheat-search" placeholder="Filter commands (e.g. volume, prune, buildx, logs)..." value="${escapeHTML(appState.cheatFilterText)}" />
        <div class="pill-tabs">
          <button class="pill-tab ${appState.activeCheatCat === 'all' ? 'active' : ''}" data-ccat="all">All</button>
          ${cs.categories.map((c) => `<button class="pill-tab ${appState.activeCheatCat === c.id ? 'active' : ''}" data-ccat="${c.id}">${escapeHTML(c.title)}</button>`).join('')}
        </div>
        <div class="cheat-grid" id="cheat-grid">
          ${cs.categories.map((c) => `
            <section class="cheat-cat" data-cat-card="${c.id}">
              <h3>${escapeHTML(c.title)}</h3>
              ${c.items.map((item) => `
                <div class="cheat-item" data-search-blob="${escapeHTML(`${c.title} ${item.cmd} ${item.desc} ${item.example || ''}`.toLowerCase())}">
                  <div style="min-width:0">
                    <code class="cheat-cmd">${escapeHTML(item.cmd)}</code>
                    <div class="cheat-desc">${escapeHTML(item.desc)}</div>
                  </div>
                  <button type="button" class="copy-mini" data-copy-cmd="${escapeHTML(item.example || item.cmd)}">Copy</button>
                </div>
              `).join('')}
            </section>
          `).join('')}
        </div>
        <div class="cheat-empty" id="cheat-empty" hidden>No commands match your search. Try clearing the filter.</div>
      </div>
    `;

    function applyFilter() {
      const q = appState.cheatFilterText.trim().toLowerCase();
      const cat = appState.activeCheatCat;
      let totalVisible = 0;
      mainEl.querySelectorAll('[data-cat-card]').forEach((card) => {
        const cid = card.getAttribute('data-cat-card');
        const catOk = cat === 'all' || cat === cid;
        let visibleItems = 0;
        card.querySelectorAll('.cheat-item').forEach((it) => {
          const match = catOk && (!q || it.getAttribute('data-search-blob').includes(q));
          it.style.display = match ? '' : 'none';
          if (match) visibleItems += 1;
        });
        card.style.display = visibleItems > 0 ? '' : 'none';
        totalVisible += visibleItems;
      });
      const emptyEl = document.getElementById('cheat-empty');
      if (emptyEl) emptyEl.hidden = totalVisible > 0;
    }

    document.getElementById('cheat-search').addEventListener('input', (e) => {
      appState.cheatFilterText = e.target.value;
      applyFilter();
    });
    mainEl.querySelectorAll('[data-ccat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.activeCheatCat = btn.getAttribute('data-ccat');
        mainEl.querySelectorAll('[data-ccat]').forEach((b) => b.classList.toggle('active', b === btn));
        applyFilter();
      });
    });
    mainEl.querySelectorAll('[data-copy-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy-cmd'), 'Command copied!'));
    });
    document.getElementById('print-cheat-btn').onclick = () => window.print();
    applyFilter();
  }

  /* -------------------- Smart Quizzes (Track, Missed Review & Timed Mock Exam) -------------------- */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startQuizSession({ id, title, color, questions, timedSeconds = 0 }) {
    clearQuizTimer();
    appState.quizSession = {
      id, title, color,
      questions: shuffle(questions),
      idx: 0, score: 0, answered: false, picked: -1, done: false,
      timeLeft: timedSeconds,
    };
    if (timedSeconds > 0) {
      appState.quizTimer = setInterval(() => {
        if (!appState.quizSession || appState.quizSession.done) { clearQuizTimer(); return; }
        appState.quizSession.timeLeft -= 1;
        const tp = document.getElementById('quiz-timer-pill');
        if (tp) {
          const m = Math.floor(appState.quizSession.timeLeft / 60);
          const s = String(appState.quizSession.timeLeft % 60).padStart(2, '0');
          tp.textContent = `⏱ ${m}:${s}`;
        }
        if (appState.quizSession.timeLeft <= 0) {
          appState.quizSession.done = true;
          clearQuizTimer();
          renderActiveQuiz();
        }
      }, 1000);
    }
    renderActiveQuiz();
  }

  function renderQuizHub() {
    if (appState.quizSession) { renderActiveQuiz(); return; }
    const allQs = appState.quizzes.tracks.flatMap((tr) => tr.questions);
    const missedQs = allQs.filter((q) => appState.progress.missedQuestions.includes(q.id));

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head">
          <h1>Docker Mastery Quizzes</h1>
          <p>27 randomized questions across all levels, plus a timed Mock Certification Exam & missed-question review.</p>
        </div>

        <div class="progress-banner" style="margin-top:0;margin-bottom:20px">
          <div>
            <strong>🎓 Timed Mock Certification Exam</strong>
            <div style="font-size:0.86rem;color:var(--text-secondary)">15 mixed Beginner → Advanced questions · 10-minute timer</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${missedQs.length ? `<button type="button" class="btn btn-secondary btn-sm" id="review-missed-btn">Review Missed (${missedQs.length})</button>` : ''}
            <button type="button" class="btn btn-primary btn-sm" id="start-mock-btn">Start Mock Exam →</button>
          </div>
        </div>

        <div class="track-grid">
          ${appState.quizzes.tracks.map((q) => {
            const best = appState.progress.quizBest[q.id];
            return `
              <div class="track-card" style="--track-color:${q.color}">
                <span class="track-badge">${q.questions.length} Questions</span>
                <h3>${escapeHTML(q.title)}</h3>
                <p>${escapeHTML(q.description)}</p>
                <div class="track-footer">
                  <span>${best !== undefined ? `Best: ${best}%` : 'Not attempted'}</span>
                  <button type="button" class="btn btn-primary btn-sm" data-start-quiz="${q.id}">Start →</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    document.getElementById('start-mock-btn').onclick = () => startQuizSession({
      id: 'mock-exam', title: 'Mock Certification Exam', color: '#0284c7',
      questions: shuffle(allQs).slice(0, 15), timedSeconds: 600,
    });
    const missedBtn = document.getElementById('review-missed-btn');
    if (missedBtn) missedBtn.onclick = () => startQuizSession({
      id: 'missed', title: 'Missed Questions Review', color: '#f59e0b', questions: missedQs,
    });
    mainEl.querySelectorAll('[data-start-quiz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tr = appState.quizzes.tracks.find((x) => x.id === btn.getAttribute('data-start-quiz'));
        startQuizSession({ id: tr.id, title: tr.title, color: tr.color, questions: tr.questions });
      });
    });
  }

  function renderActiveQuiz() {
    const s = appState.quizSession;
    if (s.done) {
      clearQuizTimer();
      const pct = Math.round((s.score / s.questions.length) * 100);
      const prev = appState.progress.quizBest[s.id] || 0;
      if (pct > prev) {
        appState.progress.quizBest[s.id] = pct;
        appState.progress.xp += Math.round(pct * 2);
        saveProgress();
      }
      mainEl.innerHTML = `
        <div class="container fade-in">
          <div class="quiz-shell quiz-result">
            <div class="score-ring" style="--pct:${pct}%"><div class="score-ring-inner">${pct}%</div></div>
            <h2>${pct >= 80 ? '🎉 Outstanding!' : pct >= 50 ? '👍 Solid Progress!' : '💪 Keep Practicing!'}</h2>
            <p style="color:var(--text-secondary);margin:8px 0 22px">You scored <strong>${s.score} / ${s.questions.length}</strong> in ${escapeHTML(s.title)}.</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <button type="button" class="btn btn-primary" id="quiz-retry">Retake</button>
              <button type="button" class="btn btn-secondary" id="quiz-back">All Quizzes</button>
            </div>
          </div>
        </div>`;
      document.getElementById('quiz-retry').onclick = () => startQuizSession({ id: s.id, title: s.title, color: s.color, questions: s.questions, timedSeconds: s.id === 'mock-exam' ? 600 : 0 });
      document.getElementById('quiz-back').onclick = () => { appState.quizSession = null; renderQuizHub(); };
      return;
    }

    const q = s.questions[s.idx];
    const progressPct = Math.round(((s.idx + (s.answered ? 1 : 0)) / s.questions.length) * 100);
    const timerStr = s.timeLeft > 0 ? `${Math.floor(s.timeLeft / 60)}:${String(s.timeLeft % 60).padStart(2, '0')}` : '';

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="quiz-shell">
          <div class="quiz-progress-head">
            <span>${escapeHTML(s.title)} · Q${s.idx + 1}/${s.questions.length}</span>
            ${timerStr ? `<span class="timer-pill" id="quiz-timer-pill">⏱ ${timerStr}</span>` : ''}
          </div>
          <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${progressPct}%;background:${s.color}"></div></div>
          <div class="quiz-question">${formatInlineMarkdown(q.question)}</div>
          <div class="quiz-options">
            ${q.options.map((opt, oi) => {
              let cls = '';
              if (s.answered) {
                if (oi === q.answer) cls = 'selected-correct';
                else if (oi === s.picked) cls = 'selected-wrong';
              }
              return `<button type="button" class="quiz-option ${cls}" data-qopt="${oi}" ${s.answered ? 'disabled' : ''}>${formatInlineMarkdown(opt)}</button>`;
            }).join('')}
          </div>
          ${s.answered ? `
            <div class="quiz-explanation"><strong>${s.picked === q.answer ? '✅ Spot on!' : '❌ Not quite.'}</strong> ${formatInlineMarkdown(q.explanation)}</div>
            <div style="margin-top:16px;display:flex;justify-content:space-between;gap:10px">
              <button type="button" class="btn btn-ghost btn-sm" id="quiz-exit">Exit</button>
              <button type="button" class="btn btn-primary" id="quiz-next">${s.idx === s.questions.length - 1 ? 'See Results →' : 'Next →'}</button>
            </div>
          ` : `<div style="margin-top:16px"><button type="button" class="btn btn-ghost btn-sm" id="quiz-exit">← Back</button></div>`}
        </div>
      </div>`;

    mainEl.querySelectorAll('[data-qopt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-qopt'));
        s.answered = true;
        s.picked = picked;
        if (picked === q.answer) {
          s.score += 1;
          appState.progress.missedQuestions = appState.progress.missedQuestions.filter((id) => id !== q.id);
        } else if (!appState.progress.missedQuestions.includes(q.id)) {
          appState.progress.missedQuestions.push(q.id);
        }
        saveProgress();
        renderActiveQuiz();
      });
    });
    document.getElementById('quiz-exit').onclick = () => { clearQuizTimer(); appState.quizSession = null; renderQuizHub(); };
    const nextBtn = document.getElementById('quiz-next');
    if (nextBtn) nextBtn.onclick = () => {
      if (s.idx === s.questions.length - 1) s.done = true;
      else { s.idx += 1; s.answered = false; s.picked = -1; }
      renderActiveQuiz();
    };
  }

  /* -------------------- Profile, Streaks, Offline Storage, Backup & Certificate -------------------- */
  function renderProfile() {
    const rank = getRank(appState.progress.xp);
    const totalLessons = appState.lessonsBySlug.size;
    const doneCount = appState.progress.completedLessons.length;
    const streak = getStreakCount();
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = d.toISOString().slice(0, 10);
      last7.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), active: appState.progress.streakDays.includes(k) });
    }
    const hcOn = document.documentElement.getAttribute('data-hc-code') === 'true';

    mainEl.innerHTML = `
      <div class="container fade-in">
        <div class="section-head">
          <h1>Your Progress & Certificate</h1>
          <p>Everything is saved privately in your browser — export anytime or generate an offline certificate.</p>
        </div>

        <div class="profile-grid">
          <div class="profile-card">
            <h3>${rank.icon} ${rank.label}</h3>
            <p style="margin:0;color:var(--text-secondary);font-size:0.9rem">⚡ <strong>${appState.progress.xp} XP</strong> · 📚 ${doneCount}/${totalLessons} lessons · 🚀 ${appState.progress.completedProjects.length}/3 projects · 🔥 ${streak}-day streak</p>
            <div class="streak-row">
              ${last7.map((d) => `<div class="streak-day ${d.active ? 'active' : ''}">${d.label}</div>`).join('')}
            </div>
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);font-size:0.84rem;color:var(--text-secondary)" id="offline-est">Checking offline cache…</div>
          </div>

          <div class="profile-card">
            <h3>🎓 Offline Completion Certificate</h3>
            <div class="field"><label for="cert-name">Your Name</label><input id="cert-name" placeholder="Enter your full name" value="${escapeHTML(appState.progress.learnerName)}" /></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button type="button" class="btn btn-primary btn-sm" id="gen-cert-btn">Preview Certificate</button>
              <button type="button" class="btn btn-secondary btn-sm" id="dl-cert-btn" hidden>Download PNG</button>
            </div>
            <div id="cert-preview-slot"></div>
          </div>

          <div class="profile-card">
            <h3>🔖 Saved Bookmarks (${appState.progress.bookmarks.length})</h3>
            ${appState.progress.bookmarks.length
              ? appState.progress.bookmarks.map((slug) => {
                  const l = appState.lessonsBySlug.get(slug);
                  return l ? `<a href="/learn/${slug}" class="sidebar-link" data-link><span>${escapeHTML(l.title)}</span><span>→</span></a>` : '';
                }).join('')
              : '<p style="color:var(--text-muted);font-size:0.88rem;margin:0">Tap “Save” inside any lesson to bookmark it for quick review.</p>'}
          </div>

          <div class="profile-card">
            <h3>⚙️ Settings & Backup</h3>
            <label class="toggle-row" style="margin-bottom:12px">
              <div><strong>High-Contrast Code Theme</strong><span>Pure black background for crisp code legibility</span></div>
              <span class="switch"><input type="checkbox" id="hc-code-toggle" ${hcOn ? 'checked' : ''} /><span class="slider"></span></span>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-secondary btn-sm" id="export-btn">Export JSON</button>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer">Import JSON<input type="file" id="import-input" accept="application/json" hidden /></label>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger)" id="reset-progress-btn">Reset All</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Offline cache storage estimate
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then((est) => {
        const el = document.getElementById('offline-est');
        if (el) {
          const kb = est.usage ? Math.round(est.usage / 1024) : 0;
          el.innerHTML = `✅ <strong>Offline Ready</strong> · ~${kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'} cached locally`;
        }
      }).catch(() => {});
    }

    let lastCertURL = '';
    const generate = () => {
      const name = document.getElementById('cert-name').value.trim() || 'Docker Learner';
      appState.progress.learnerName = name;
      saveProgress();
      lastCertURL = window.DFACertificate.generateDataURL({
        name, rank: rank.label, xp: appState.progress.xp,
        completedLessons: doneCount, totalLessons,
      });
      const slot = document.getElementById('cert-preview-slot');
      if (slot) {
        let img = document.getElementById('cert-preview');
        if (!img) {
          img = document.createElement('img');
          img.id = 'cert-preview';
          img.className = 'cert-preview';
          img.alt = 'Completion certificate preview';
          slot.appendChild(img);
        }
        img.src = lastCertURL;
      }
      document.getElementById('dl-cert-btn').hidden = false;
    };
    document.getElementById('gen-cert-btn').onclick = generate;
    document.getElementById('cert-name').addEventListener('input', () => { lastCertURL = ''; });
    document.getElementById('dl-cert-btn').onclick = () => {
      generate();
      const a = document.createElement('a');
      a.href = lastCertURL;
      a.download = 'docker-for-all-certificate.png';
      a.click();
    };

    document.getElementById('hc-code-toggle').onchange = (e) => {
      const on = e.target.checked;
      document.documentElement.toggleAttribute('data-hc-code', on);
      try { localStorage.setItem('dfa_hc_code', on ? '1' : '0'); } catch {}
    };
    document.getElementById('export-btn').onclick = () => downloadFile('docker-for-all-progress.json', JSON.stringify(appState.progress, null, 2), 'application/json');
    document.getElementById('import-input').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Backup must be a JSON object');
          }
          appState.progress = {
            ...defaultProgress(),
            ...parsed,
            completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
            completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
            completedDebug: Array.isArray(parsed.completedDebug) ? parsed.completedDebug : [],
            completedProjects: Array.isArray(parsed.completedProjects) ? parsed.completedProjects : [],
            bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
            missedQuestions: Array.isArray(parsed.missedQuestions) ? parsed.missedQuestions : [],
            streakDays: Array.isArray(parsed.streakDays) ? parsed.streakDays : [],
            realWorldChecks: (parsed.realWorldChecks && typeof parsed.realWorldChecks === 'object' && !Array.isArray(parsed.realWorldChecks)) ? parsed.realWorldChecks : {},
            quizBest: (parsed.quizBest && typeof parsed.quizBest === 'object' && !Array.isArray(parsed.quizBest)) ? parsed.quizBest : {},
          };
          saveProgress();
          showToast('Progress imported!');
          renderProfile();
        } catch { showToast('Invalid backup file'); }
      };
      reader.readAsText(file);
    };
    document.getElementById('reset-progress-btn').onclick = () => {
      if (!confirm('Reset all XP, completed lessons, and bookmarks?')) return;
      appState.progress = defaultProgress();
      saveProgress();
      showToast('Progress reset');
      renderProfile();
    };
  }

  /* -------------------- Full-Text Local Search (matches server /api/search!) -------------------- */
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  function setModalLock() {
    const anyOpen = !searchModal.hidden || !document.getElementById('ios-install-modal').hidden;
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function searchPlaceholderText() {
    const gCount = appState.glossary ? appState.glossary.terms.length : 44;
    return `Search ${appState.lessonsBySlug.size} lessons, ${gCount} glossary terms, 3 projects & 52 commands.`;
  }

  function openSearch() {
    searchModal.hidden = false;
    setModalLock();
    searchInput.value = '';
    searchResults.innerHTML = `<p class="search-empty">${searchPlaceholderText()}</p>`;
    setTimeout(() => searchInput.focus(), 40);
  }
  function closeSearch() {
    searchModal.hidden = true;
    setModalLock();
  }

  function performLocalSearch(q) {
    const query = q.trim().toLowerCase();
    if (!query) {
      searchResults.innerHTML = `<p class="search-empty">${searchPlaceholderText()}</p>`;
      return;
    }
    const lessons = Array.from(appState.lessonsBySlug.values()).filter((l) => {
      const hay = [
        l.title, l.summary, l.plainEnglish || '', l.proTip || '', l.trackTitle, ...(l.tags || []),
        ...(l.realWorldCheck || []),
        ...(l.sections || []).map((s) => `${s.heading} ${s.body || ''} ${s.code || ''}`),
      ].join(' ').toLowerCase();
      return hay.includes(query);
    }).slice(0, 6);

    const projs = appState.projects
      ? appState.projects.projects.filter((p) => `${p.title} ${p.summary} ${p.stack.join(' ')}`.toLowerCase().includes(query))
      : [];

    const cmds = appState.cheatsheet
      ? appState.cheatsheet.categories.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.title }))).filter((i) => `${i.cmd} ${i.desc} ${i.cat} ${i.example || ''}`.toLowerCase().includes(query)).slice(0, 6)
      : [];

    const gTerms = appState.glossary
      ? appState.glossary.terms.filter((tm) => `${tm.term} ${tm.simple} ${tm.analogy}`.toLowerCase().includes(query)).slice(0, 5)
      : [];

    if (!lessons.length && !projs.length && !cmds.length && !gTerms.length) {
      searchResults.innerHTML = `<p class="search-empty">No results for “${escapeHTML(q)}”.</p>`;
      return;
    }

    let html = '';
    if (lessons.length) {
      html += `<div class="search-group-label">Lessons</div>` + lessons.map((l) => `<a href="/learn/${l.slug}" class="search-hit" data-search-link><strong>${escapeHTML(l.title)}</strong><span>${escapeHTML(l.trackTitle)} · ${escapeHTML(l.duration)}</span></a>`).join('');
    }
    if (gTerms.length) {
      html += `<div class="search-group-label">Plain-English Glossary</div>` + gTerms.map((tm) => `<a href="/glossary?q=${encodeURIComponent(tm.term)}" class="search-hit" data-search-link><strong>${escapeHTML(tm.term)}</strong><span>${formatInlineMarkdown(tm.simple)}</span></a>`).join('');
    }
    if (projs.length) {
      html += `<div class="search-group-label">Capstone Projects</div>` + projs.map((p) => `<a href="/projects" class="search-hit" data-search-link><strong>${escapeHTML(p.title)}</strong><span>${escapeHTML(p.level)} · ${escapeHTML(p.duration)}</span></a>`).join('');
    }
    if (cmds.length) {
      html += `<div class="search-group-label">Commands</div>` + cmds.map((c) => `<a href="/cheatsheet" class="search-hit" data-search-copy="${escapeHTML(c.example || c.cmd)}"><strong><code class="inline-code">${escapeHTML(c.cmd)}</code></strong><span>${escapeHTML(c.desc)}</span></a>`).join('');
    }
    searchResults.innerHTML = html;

    searchResults.querySelectorAll('[data-search-link]').forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); closeSearch(); navigate(a.getAttribute('href')); });
    });
    searchResults.querySelectorAll('[data-search-copy]').forEach((a) => {
      a.addEventListener('click', (e) => { e.preventDefault(); copyText(a.getAttribute('data-search-copy'), 'Command copied!'); closeSearch(); });
    });
  }

  /* -------------------- Theme, Network, PWA -------------------- */
  function syncThemeColorMeta(theme) {
    const color = theme === 'dark' ? '#0b1120' : '#0284c7';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      m.removeAttribute('media');
      m.setAttribute('content', color);
    });
  }

  function setupControls() {
    syncThemeColorMeta(document.documentElement.getAttribute('data-theme') || 'light');
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const next = (document.documentElement.getAttribute('data-theme') || 'light') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      syncThemeColorMeta(next);
      try { localStorage.setItem('dfa_theme', next); } catch {}
    });

    const pill = document.getElementById('network-status');
    function updateNet() {
      const online = navigator.onLine;
      pill.classList.toggle('offline', !online);
      pill.querySelector('.status-label').textContent = online ? 'Online' : 'Offline';
    }
    window.addEventListener('online', () => { updateNet(); showToast('Back online!'); });
    window.addEventListener('offline', () => { updateNet(); showToast('Offline mode — everything cached works!'); });
    updateNet();
  }

  function setupPWA() {
    const installBtn = document.getElementById('install-pwa-btn');
    const iosModal = document.getElementById('ios-install-modal');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    installBtn.hidden = isStandalone;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      appState.deferredInstallPrompt = e;
      installBtn.hidden = false;
    });
    const openIosModal = () => { iosModal.hidden = false; setModalLock(); };
    const closeIosModal = () => { iosModal.hidden = true; setModalLock(); };
    installBtn.addEventListener('click', async () => {
      if (appState.deferredInstallPrompt) {
        appState.deferredInstallPrompt.prompt();
        const choice = await appState.deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') { showToast('Docker For All installed!'); installBtn.hidden = true; }
        appState.deferredInstallPrompt = null;
      } else { openIosModal(); }
    });
    document.getElementById('close-ios-modal').onclick = closeIosModal;
    document.getElementById('ios-modal-done').onclick = closeIosModal;
    iosModal.addEventListener('click', (e) => { if (e.target === iosModal) closeIosModal(); });
    window.addEventListener('appinstalled', () => { installBtn.hidden = true; showToast('App installed successfully!'); });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              appState.pendingSW = nw;
              showToast('New version ready!', 'Refresh', () => nw.postMessage({ type: 'SKIP_WAITING' }));
            }
          });
        });
      }).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (appState.pendingSW) location.reload();
      });
    }
  }

  function setupEvents() {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-link]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('http')) return;
      e.preventDefault();
      navigate(href);
    });
    window.addEventListener('popstate', () => { clearQuizTimer(); renderRoute(); });
    window.addEventListener('resize', () => attachPillScrollHints(), { passive: true });
    document.getElementById('open-search').addEventListener('click', openSearch);
    document.getElementById('close-search').addEventListener('click', closeSearch);
    searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearch(); });
    searchInput.addEventListener('input', () => performLocalSearch(searchInput.value));
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchModal.hidden) openSearch(); else closeSearch();
      } else if (e.key === 'Escape') {
        const iosModal = document.getElementById('ios-install-modal');
        if (!searchModal.hidden) closeSearch();
        if (iosModal && !iosModal.hidden) { iosModal.hidden = true; setModalLock(); }
      }
    });
  }

  async function boot() {
    setupControls();
    setupEvents();
    setupPWA();
    const ok = await loadAllData();
    if (ok) renderRoute();
  }

  boot();
})();
