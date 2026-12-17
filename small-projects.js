/* Scoped motion layer: dust + subtle pointer-responsive concrete; no network or libraries. */
(() => {
  const root = document.getElementById('khh-small-projects');
  if (!root) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = root.querySelector('.khh-sp__dust');
  const ctx = canvas.getContext('2d');
  const surface = root.querySelector('.khh-sp__surface');
  const items = Array.from(root.querySelectorAll('.khh-sp__item'));
  items.forEach((item) => item.addEventListener('toggle', () => {
    if (!item.open) return;
    items.forEach((other) => { if (other !== item) other.open = false; });
  }));
  if (!ctx || reduced.matches) return;

  let particles = [], width = 0, height = 0, raf = null, cursorX = 0, cursorY = 0;
  const resize = () => {
    const bounds = root.getBoundingClientRect();
    width = bounds.width; height = bounds.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: Math.min(64, Math.max(18, Math.round(width * height / 27000))) }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: .35 + Math.random() * 1.1, speed: .055 + Math.random() * .18,
      drift: Math.random() * .22 - .11, alpha: .06 + Math.random() * .21,
      phase: Math.random() * Math.PI * 2
    }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.y -= p.speed; p.x += p.drift + Math.sin(p.phase += .003) * .04;
      if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width; }
      if (p.x > width + 4) p.x = -4;
      if (p.x < -4) p.x = width + 4;
      ctx.fillStyle = `rgba(236,234,226,${p.alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !raf) draw();
    else if (!entry.isIntersecting && raf) { cancelAnimationFrame(raf); raf = null; }
  }, { threshold: .05 });
  observer.observe(root);
  root.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const rect = root.getBoundingClientRect();
    cursorX = ((event.clientX - rect.left) / rect.width - .5) * 8;
    cursorY = ((event.clientY - rect.top) / rect.height - .5) * 8;
    surface.style.transform = `translate3d(${cursorX.toFixed(2)}px,${cursorY.toFixed(2)}px,0) scale(1.01)`;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { surface.style.transform = 'translate3d(0,0,0)'; });
  window.addEventListener('resize', resize, { passive: true });
  resize();
})();
