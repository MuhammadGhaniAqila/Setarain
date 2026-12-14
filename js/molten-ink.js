/**
 * Setarain — Interactive Molten Ink Canvas Engine
 * Inspired by Molten Ink editorial fluid strokes (hero & obsidian footer)
 * 100% pure Canvas 2D, zero external dependencies, offline-ready.
 */

(function () {
  function createInkCanvas(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const blobs = [];
    const trail = [];

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedAmbientBlobs();
      renderOnce();
    }

    function getThemeColors() {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (config.mode === 'footer') {
        return {
          main: '#f6d400',
          accentA: '#38bdf8',
          accentB: '#ff4b3e'
        };
      }
      return isDark
        ? {
            main: '#f6d400',
            accentA: '#0a2bd8',
            accentB: '#8ef974'
          }
        : {
            main: '#0d0d0d',
            accentA: '#0a2bd8',
            accentB: '#ff4b3e'
          };
    }

    function seedAmbientBlobs() {
      blobs.length = 0;
      if (config.mode === 'hero') {
        // Signature Molten Ink organic splash right near the upper-left display lockup
        blobs.push(
          {
            x: width * 0.34,
            y: height * 0.19,
            rx: Math.min(width * 0.12, 145),
            ry: Math.min(height * 0.065, 52),
            angle: -0.22,
            vx: 0.18,
            vy: 0.08,
            phase: 0.4,
            kind: 'main'
          },
          {
            x: width * 0.78,
            y: height * 0.76,
            rx: Math.min(width * 0.08, 95),
            ry: Math.min(height * 0.045, 38),
            angle: 0.35,
            vx: -0.14,
            vy: -0.09,
            phase: 2.1,
            kind: 'accentB'
          }
        );
      } else if (config.mode === 'footer') {
        // Signature wide acid-yellow brush streak across the dark footer
        blobs.push({
          x: width * 0.52,
          y: height * 0.36,
          rx: width * 0.46,
          ry: Math.min(height * 0.075, 42),
          angle: -0.02,
          vx: 0.12,
          vy: 0.04,
          phase: 1.0,
          kind: 'main'
        });
      }
    }

    function drawOrganicBlob(b, t, color) {
      const wobbleX = prefersReduced ? 0 : Math.sin(t * 0.0009 + b.phase) * 14;
      const wobbleY = prefersReduced ? 0 : Math.cos(t * 0.0011 + b.phase) * 8;
      const cx = b.x + wobbleX;
      const cy = b.y + wobbleY;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(b.angle + (prefersReduced ? 0 : Math.sin(t * 0.0007 + b.phase) * 0.04));

      // Draw organic molten teardrop / brush ribbon
      ctx.beginPath();
      const rx = b.rx;
      const ry = b.ry;
      ctx.moveTo(-rx, 0);
      ctx.bezierCurveTo(-rx * 0.85, -ry * 1.45, rx * 0.25, -ry * 1.2, rx * 0.95, -ry * 0.35);
      ctx.bezierCurveTo(rx * 1.15, -ry * 0.1, rx * 1.12, ry * 0.35, rx * 0.85, ry * 0.52);
      ctx.bezierCurveTo(rx * 0.1, ry * 0.85, -rx * 0.78, ry * 1.35, -rx, 0);
      ctx.closePath();

      ctx.fillStyle = color;
      ctx.fill();

      // Subtle iridescent highlight edge like Molten Ink hero splash
      if (b.kind === 'main' && config.mode === 'hero') {
        const grad = ctx.createLinearGradient(-rx * 0.5, -ry, rx * 0.4, ry);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        grad.addColorStop(0.5, 'rgba(236, 72, 153, 0.45)');
        grad.addColorStop(1, 'rgba(142, 249, 116, 0.45)');
        ctx.save();
        ctx.clip();
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.35, ry * 0.28, rx * 0.24, ry * 0.48, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawTrail(colors) {
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.life -= 0.018;
        p.r *= 0.985;
        if (p.life <= 0.02 || p.r < 2) {
          trail.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(0.88, p.life);
        ctx.fillStyle = p.color === 'main' ? colors.main : p.color === 'accentA' ? colors.accentA : colors.accentB;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.25, p.r * 0.85, p.angle, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function renderFrame(t) {
      ctx.clearRect(0, 0, width, height);
      const colors = getThemeColors();

      for (const b of blobs) {
        const col =
          b.kind === 'main' ? colors.main : b.kind === 'accentA' ? colors.accentA : colors.accentB;
        drawOrganicBlob(b, t || 0, col);
      }

      drawTrail(colors);

      if (!prefersReduced) {
        requestAnimationFrame(renderFrame);
      }
    }

    function renderOnce() {
      renderFrame(performance.now());
    }

    // Pointer trail interaction (paints molten ink when hovering section!)
    let lastX = 0;
    let lastY = 0;
    const host = canvas.parentElement;
    host.addEventListener('pointermove', (e) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist < 10) return;
      lastX = x;
      lastY = y;

      const paletteRoll = Math.random();
      const colorKey = paletteRoll < 0.72 ? 'main' : paletteRoll < 0.88 ? 'accentA' : 'accentB';

      trail.push({
        x,
        y,
        r: Math.min(44, Math.max(14, dist * 0.55)),
        angle: Math.atan2(dy, dx),
        life: 0.92,
        color: colorKey
      });
      if (trail.length > 36) trail.shift();
    });

    window.addEventListener('resize', resize);
    resize();
    if (!prefersReduced) {
      requestAnimationFrame(renderFrame);
    }

    return { renderOnce };
  }

  document.addEventListener('DOMContentLoaded', () => {
    const heroInk = createInkCanvas('heroInkCanvas', { mode: 'hero' });
    const footInk = createInkCanvas('footInkCanvas', { mode: 'footer' });

    // Re-tint immediately when theme flips
    window.addEventListener('setarain:themechange', () => {
      if (heroInk) heroInk.renderOnce();
      if (footInk) footInk.renderOnce();
    });
  });
})();
