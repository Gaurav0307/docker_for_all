/**
 * Zero-dependency rules-based Dockerfile Linter & Best-Practice Analyzer.
 * Checks 12 real-world security, caching, size, and reliability rules.
 */
(function () {
  'use strict';

  const SAMPLE_BAD = `FROM node:latest
COPY . .
RUN npm install
ENV API_SECRET=super-secret-token
ADD ./config.tar.gz /etc/app/
RUN apt-get update
RUN apt-get install -y curl
CMD node server.js`;

  function analyze(source) {
    const rawLines = String(source || '').split(/\r?\n/);
    const findings = [];
    const seen = {
      user: false,
      workdir: false,
      healthcheck: false,
      expose: false,
      stages: 0,
      copiedManifest: false,
      copiedAllLine: -1,
      installLine: -1,
    };

    rawLines.forEach((raw, idx) => {
      const lineNum = idx + 1;
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      const upper = line.toUpperCase();

      if (upper.startsWith('FROM ')) {
        seen.stages += 1;
        const imgMatch = line.match(/^FROM\s+(?:--[^\s]+\s+)*([^\s]+)/i);
        const img = imgMatch ? imgMatch[1] : '';
        if (img && img.toLowerCase() !== 'scratch') {
          if (/:latest$/i.test(img) || (!img.includes(':') && !img.includes('@sha256:'))) {
            findings.push({
              severity: 'warn',
              line: lineNum,
              rule: 'pinned-base-tag',
              title: `Unpinned base image "${img}"`,
              fix: 'Pin an explicit minor version tag (e.g. `node:22-alpine` or `python:3.12-slim`) for reproducible builds.',
            });
          }
          if (/^(node|python|golang|ruby|openjdk|ubuntu)(:\d+(\.\d+)?)?$/i.test(img) && !/alpine|slim|distroless/i.test(img)) {
            findings.push({
              severity: 'info',
              line: lineNum,
              rule: 'minimal-base',
              title: `Heavy full base image "${img}"`,
              fix: 'Consider switching to `-alpine`, `-slim`, or `distroless` to cut image size & CVEs by 60–90%.',
            });
          }
        }
      }

      if (upper.startsWith('USER ')) seen.user = true;
      if (upper.startsWith('WORKDIR ')) seen.workdir = true;
      if (upper.startsWith('HEALTHCHECK ')) seen.healthcheck = true;
      if (upper.startsWith('EXPOSE ')) seen.expose = true;

      if (/^COPY\s+.*(package\*?\.json|requirements\.txt|go\.mod|Cargo\.toml|pom\.xml)/i.test(line)) {
        seen.copiedManifest = true;
      }
      if (/^COPY\s+(\.\/|\.)\s+(\.\/|\.|\/app)/i.test(line) && seen.copiedAllLine === -1) {
        seen.copiedAllLine = lineNum;
      }
      if (/^RUN\s+.*(npm\s+(ci|install)|pip\s+install|yarn\s+install|pnpm\s+install|go\s+mod\s+download)/i.test(line) && seen.installLine === -1) {
        seen.installLine = lineNum;
      }

      if (/^(ENV|ARG)\s+.*(SECRET|PASSWORD|PASSWD|TOKEN|API_KEY|PRIVATE_KEY)\s*=/i.test(line)) {
        findings.push({
          severity: 'error',
          line: lineNum,
          rule: 'no-secret-env',
          title: 'Potential secret baked into ENV/ARG',
          fix: 'Values in ENV/ARG remain visible in `docker history` / `inspect`. Use BuildKit `--mount=type=secret` or runtime env injection.',
        });
      }

      if (upper.startsWith('ADD ')) {
        findings.push({
          severity: 'warn',
          line: lineNum,
          rule: 'prefer-copy',
          title: 'Prefer COPY over ADD',
          fix: '`ADD` auto-extracts archives and fetches remote URLs implicitly. Use `COPY` for predictable file transfers.',
        });
      }

      if (/^RUN\s+.*apt-get\s+install/i.test(line) && !/rm\s+-rf\s+\/var\/lib\/apt\/lists/i.test(line)) {
        findings.push({
          severity: 'warn',
          line: lineNum,
          rule: 'apt-cleanup',
          title: 'apt-get install without list cleanup',
          fix: 'Chain `apt-get update && apt-get install -y --no-install-recommends ... && rm -rf /var/lib/apt/lists/*` in one RUN layer.',
        });
      }

      if (/^RUN\s+.*apt-get\s+update\s*$/i.test(line)) {
        findings.push({
          severity: 'warn',
          line: lineNum,
          rule: 'apt-update-alone',
          title: 'Standalone `apt-get update` gets stale in cache',
          fix: 'Combine `apt-get update && apt-get install -y ...` in the exact same `RUN` instruction.',
        });
      }

      if (/^RUN\s+.*(curl|wget).*\|\s*(sh|bash)/i.test(line)) {
        findings.push({
          severity: 'error',
          line: lineNum,
          rule: 'pipe-to-shell',
          title: 'Piping remote script directly into shell',
          fix: 'Download, verify checksum/signature, then execute — or install via the OS package manager.',
        });
      }

      if (/^(CMD|ENTRYPOINT)\s+(?!\[).+/i.test(line)) {
        findings.push({
          severity: 'warn',
          line: lineNum,
          rule: 'exec-form-cmd',
          title: 'Shell-form CMD/ENTRYPOINT swallows SIGTERM',
          fix: 'Use JSON exec form, e.g. `CMD ["node", "server.js"]`, so Docker can shut down the process gracefully.',
        });
      }
    });

    if (seen.copiedAllLine !== -1 && seen.installLine !== -1 && seen.copiedAllLine < seen.installLine && !seen.copiedManifest) {
      findings.push({
        severity: 'warn',
        line: seen.copiedAllLine,
        rule: 'cache-order',
        title: '`COPY . .` runs before dependency installation',
        fix: 'Copy manifests (`package*.json`, `requirements.txt`, `go.mod`) first and install deps before copying app source.',
      });
    }

    if (!seen.user) {
      findings.push({
        severity: 'error',
        line: 0,
        rule: 'non-root-user',
        title: 'Container runs as root (no USER instruction)',
        fix: 'Add `USER node` (or create a dedicated unprivileged user) to follow least-privilege security.',
      });
    }

    if (!seen.workdir) {
      findings.push({
        severity: 'info',
        line: 0,
        rule: 'missing-workdir',
        title: 'No WORKDIR defined',
        fix: 'Set `WORKDIR /app` so files do not clutter `/` inside the container.',
      });
    }

    if (!seen.healthcheck) {
      findings.push({
        severity: 'info',
        line: 0,
        rule: 'missing-healthcheck',
        title: 'No HEALTHCHECK instruction',
        fix: 'Define a `HEALTHCHECK` probe so Compose/orchestrators can verify app readiness.',
      });
    }

    if (!seen.expose) {
      findings.push({
        severity: 'info',
        line: 0,
        rule: 'missing-expose',
        title: 'No EXPOSE port documented',
        fix: 'Add `EXPOSE <port>` to document which port your service listens on.',
      });
    }

    const penalties = findings.reduce(
      (sum, f) => sum + (f.severity === 'error' ? 18 : f.severity === 'warn' ? 9 : 4),
      0
    );
    const bonus = seen.stages > 1 ? 8 : 0;
    const score = Math.max(0, Math.min(100, 100 - penalties + bonus));
    const grade = score >= 92 ? 'A+' : score >= 82 ? 'A' : score >= 68 ? 'B' : score >= 52 ? 'C' : 'D';

    return {
      score,
      grade,
      stages: seen.stages,
      counts: {
        error: findings.filter((f) => f.severity === 'error').length,
        warn: findings.filter((f) => f.severity === 'warn').length,
        info: findings.filter((f) => f.severity === 'info').length,
      },
      findings,
    };
  }

  window.DFALinter = { analyze, SAMPLE_BAD };
})();
