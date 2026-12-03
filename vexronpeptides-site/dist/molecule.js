const canvas = document.querySelector('#peptide-canvas');
const scene = document.querySelector('.research-scene');
const button = document.querySelector('#motion-toggle');
const ctx = canvas?.getContext('2d');
if (ctx) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, frame = 0, rotation = .35, last = 0;
  let paused = reduced.matches, visible = true;
  const nodes = Array.from({length: 31}, (_, i) => {
    const t = i * .69;
    return {x: Math.cos(t) * 65, y: (i - 15) * 11, z: Math.sin(t) * 65, type: i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0};
  });
  function project(p) {
    const x = p.x * Math.cos(rotation) + p.z * Math.sin(rotation);
    const z = p.z * Math.cos(rotation) - p.x * Math.sin(rotation);
    const tilt = -.48, px = x * Math.cos(tilt) - p.y * Math.sin(tilt);
    const py = x * Math.sin(tilt) + p.y * Math.cos(tilt);
    const scale = Math.min(width / 355, height / 410) * 390 / (390 + z);
    return {x: width / 2 + px * scale, y: height / 2 + py * scale, z, scale, type: p.type};
  }
  function bond(a, b, thin = false) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = thin ? 'rgba(113,193,226,.26)' : 'rgba(140,211,237,.7)';
    ctx.lineWidth = (thin ? 1 : 3.8) * (a.scale + b.scale) / 2; ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    const points = nodes.map(project);
    for (let i = 0; i < points.length - 1; i++) bond(points[i], points[i + 1]);
    for (let i = 0; i < points.length - 4; i++) bond(points[i], points[i + 4], true);
    const atoms = [...points];
    for (let i = 1; i < nodes.length; i += 3) {
      const p = nodes[i];
      const side = project({...p, x: p.x * 1.65, z: p.z * 1.65, y: p.y + 10, type: 2});
      bond(points[i], side); atoms.push(side);
    }
    atoms.sort((a,b) => b.z - a.z).forEach(p => {
      const radius = (p.type === 2 ? 5.5 : 8) * p.scale;
      const fill = ctx.createRadialGradient(p.x - radius*.35, p.y - radius*.4, 0, p.x, p.y, radius);
      fill.addColorStop(0, '#edfbff');
      fill.addColorStop(.35, p.type === 1 ? '#d1e5f0' : p.type === 2 ? '#69e1da' : '#62c8fc');
      fill.addColorStop(1, p.type === 1 ? '#6e8eaa' : '#14608e');
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI*2); ctx.fill();
    });
  }
  function tick(now) {
    frame = 0;
    if (!paused && visible && !document.hidden) {
      rotation += Math.min(now - (last || now), 50) * .00017;
      last = now; draw(); frame = requestAnimationFrame(tick);
    }
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    button.textContent = paused ? 'Play animation' : 'Pause animation';
    button.setAttribute('aria-pressed', String(paused));
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const box = canvas.getBoundingClientRect(); width = box.width; height = box.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }).observe(canvas);
  new IntersectionObserver(entries => {visible = entries[0].isIntersecting; sync();}).observe(scene);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {paused = reduced.matches; sync();});
  button.addEventListener('click', () => {paused = !paused; sync();});
  button.hidden = false; scene.classList.add('motion-ready'); sync();
}
