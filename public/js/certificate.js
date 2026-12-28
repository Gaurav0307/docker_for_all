/**
 * Offline Canvas PNG Completion Certificate generator.
 * Renders a crisp high-resolution 1400x920 certificate right in the browser with zero network calls.
 */
(function () {
  'use strict';

  function generateDataURL({ name, rank, xp, completedLessons, totalLessons, dateStr }) {
    const w = 1400;
    const h = 920;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Deep midnight ocean background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071124');
    bg.addColorStop(0.55, '#0b1b36');
    bg.addColorStop(1, '#0c3558');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial glows
    const g1 = ctx.createRadialGradient(w * 0.82, h * 0.2, 20, w * 0.82, h * 0.2, 420);
    g1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    g1.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.16, h * 0.82, 20, w * 0.16, h * 0.82, 380);
    g2.addColorStop(0, 'rgba(139, 92, 246, 0.20)');
    g2.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // Double ornamental border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 58, w - 116, h - 116);

    // Top badge
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('DOCKER FOR ALL  ·  CERTIFICATE OF MASTERY', w / 2, 150);

    // Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 62px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Achievement Unlocked', w / 2, 238);

    // Subtitle
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('This certifies that', w / 2, 316);

    // Learner name
    const cleanName = (name || 'Docker Learner').trim().slice(0, 38);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '800 68px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(cleanName, w / 2, 412);

    // Divider under name
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 260, 444);
    ctx.lineTo(w / 2 + 260, 444);
    ctx.stroke();

    // Description
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('has actively mastered Docker concepts from Beginner through Advanced', w / 2, 508);
    ctx.fillText('covering Containers, Dockerfiles, Compose, Multi-Stage Builds, Security & BuildKit.', w / 2, 546);

    // Stat cards row
    const stats = [
      { label: 'RANK', value: rank || 'Deckhand' },
      { label: 'LESSONS', value: `${completedLessons}/${totalLessons}` },
      { label: 'EXPERIENCE', value: `${xp} XP` },
    ];
    stats.forEach((s, i) => {
      const cx = w / 2 + (i - 1) * 300;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx - 125, 608, 250, 96);
      ctx.strokeRect(cx - 125, 608, 250, 96);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(s.label, cx, 642);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(s.value, cx, 682);
    });

    // Footer
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Issued: ${dateStr || new Date().toLocaleDateString()}`, 110, 818);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Docker For All Offline Academy  ✓', w - 110, 818);

    return canvas.toDataURL('image/png');
  }

  window.DFACertificate = { generateDataURL };
})();
