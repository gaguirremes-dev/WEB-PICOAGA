/* ============================================================
   PICOAGA — main.js  v2
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* !! CAMBIAR: número real de WhatsApp de PICOAGA (solo dígitos, sin +) */
const WA_NUM = '51958934335';
const WA = `https://wa.me/${WA_NUM}?text=`;

/* ── WhatsApp bento card clicks ──────────────────────────── */
document.querySelectorAll('[data-wa]').forEach(el => {
  el.addEventListener('click', () =>
    window.open(WA + el.dataset.wa, '_blank', 'noopener,noreferrer')
  );
});

/* ── Nav scroll ─────────────────────────────────────────── */
const nav = document.getElementById('nav');
const syncNav = () => nav.classList.toggle('scrolled', window.scrollY > 60);
window.addEventListener('scroll', syncNav, { passive: true });
syncNav();

/* ── Mobile menu ─────────────────────────────────────────── */
const mMenu  = document.getElementById('mobile-menu');
const mBtn   = document.getElementById('nav-mobile-btn');
const mClose = document.getElementById('mobile-close');
mBtn.addEventListener('click',   () => mMenu.classList.add('open'));
mClose.addEventListener('click', () => mMenu.classList.remove('open'));
mMenu.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => mMenu.classList.remove('open'))
);

/* ── Floating WhatsApp FAB ────────────────────────────────── */
const waFab = document.getElementById('wa-fab');
window.addEventListener('scroll', () => {
  waFab.classList.toggle('show', window.scrollY > window.innerHeight * 0.55);
}, { passive: true });

/* ── Video autoplay ────────────────────────────────────────── */
const vid = document.getElementById('hero-video');
if (vid) {
  vid.muted = true;
  vid.play().catch(() =>
    document.addEventListener('click', () => vid.play(), { once: true })
  );
}

/* ============================================================
   HERO — Animated headline + fade-in (original style)
   ============================================================ */
(function buildHeading() {
  const el = document.getElementById('hero-h1');
  if (!el) return;
  const text = 'Construyendo el mañana\ncon visión y precisión.';
  const lines = text.split('\n');
  const wordDelay = 90;
  const initialDelay = 200;
  let wordIndex = 0;

  lines.forEach((line) => {
    const lineWrap = document.createElement('span');
    lineWrap.className = 'block';
    const words = line.split(' ');
    words.forEach((word, wi) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'char';
      wordSpan.textContent = word;
      wordSpan.style.transitionDelay = (initialDelay + wordIndex * wordDelay) + 'ms';
      lineWrap.appendChild(wordSpan);
      if (wi < words.length - 1) {
        lineWrap.appendChild(document.createTextNode(' '));
      }
      wordIndex++;
    });
    el.appendChild(lineWrap);
  });

  setTimeout(() => {
    el.querySelectorAll('.char').forEach(c => c.classList.add('visible'));
  }, initialDelay + 10);

  /* Fade-in elements driven by data-delay */
  document.querySelectorAll('.fade-in').forEach(el => {
    const delay = parseInt(el.getAttribute('data-delay')) || 0;
    setTimeout(() => el.classList.add('visible'), delay);
  });
})();

/* ============================================================
   CANVAS — 3D rotating icosahedron wireframe + blueprint grid
   ============================================================ */
(function heroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, rafId, mouseX = 0, mouseY = 0;

  /* ── Icosahedron geometry ────────────────────────── */
  const phi = (1 + Math.sqrt(5)) / 2;
  const RAW = [
    [-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],
    [0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],
    [phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]
  ];
  const EDGES = [
    [0,1],[0,5],[0,7],[0,10],[0,11],
    [1,5],[1,7],[1,8],[1,9],
    [2,3],[2,4],[2,10],[2,11],
    [3,4],[3,8],[3,9],
    [4,5],[4,11],[5,9],
    [6,7],[6,8],[6,10],
    [7,8],[8,9],[10,11]
  ];
  /* Normalise to unit sphere */
  let verts = RAW.map(([x,y,z]) => {
    const l = Math.hypot(x,y,z);
    return [x/l, y/l, z/l];
  });

  /* 3D rotation helpers */
  const rotY = (v, a) => {
    const s=Math.sin(a), c=Math.cos(a);
    return v.map(([x,y,z]) => [c*x+s*z, y, -s*x+c*z]);
  };
  const rotX = (v, a) => {
    const s=Math.sin(a), c=Math.cos(a);
    return v.map(([x,y,z]) => [x, c*y-s*z, s*y+c*z]);
  };
  const project = ([x,y,z], cx, cy, scale) => {
    const fov = 360;
    const d = fov / (fov + z * scale);
    return [x * scale * d + cx, y * scale * d + cy, z];
  };

  /* ── Floating particles ──────────────────────────── */
  const PARTS = Array.from({ length: 55 }, () => ({
    x: Math.random(), y: Math.random(),
    vx: (Math.random()-0.5)*0.0002,
    vy: (Math.random()-0.5)*0.0002,
    r: Math.random()*1.2+0.3,
    accent: Math.random() < 0.18,
  }));
  const MAXD = 0.12; /* max connection distance as fraction of W */

  /* ── Scan line ──────────────────────────────────── */
  let scanY = 0;
  const SCAN_SPEED = 0.0006;

  let angle = 0;
  const ICO_SCALE  = () => Math.min(W, H) * 0.28;
  const ICO_CX     = () => W * 0.78;
  const ICO_CY     = () => H * 0.44;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);

    /* ── Blueprint grid ─────────────────────────── */
    const G = 54;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(70,110,180,0.04)';
    for (let x = 0; x < W; x += G) {
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
    }
    for (let y = 0; y < H; y += G) {
      ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
    }
    /* diagonal rule lines */
    ctx.strokeStyle = 'rgba(255,106,0,0.025)';
    for (let d = -H; d < W+H; d += 200) {
      ctx.beginPath(); ctx.moveTo(d,0); ctx.lineTo(d+H*0.6,H); ctx.stroke();
    }

    /* ── Scan line ──────────────────────────────── */
    scanY = (scanY + SCAN_SPEED) % 1;
    const sy = scanY * H;
    const grad = ctx.createLinearGradient(0, sy-40, 0, sy+2);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, 'rgba(255,106,0,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, sy-40, W, 42);

    /* ── Particles ──────────────────────────────── */
    PARTS.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
    });
    for (let i = 0; i < PARTS.length; i++) {
      const a = PARTS[i];
      for (let j = i+1; j < PARTS.length; j++) {
        const b = PARTS[j];
        const dx = (a.x-b.x), dy = (a.y-b.y);
        const dd = Math.hypot(dx,dy);
        if (dd > MAXD) continue;
        const alpha = (1 - dd/MAXD) * 0.18;
        ctx.strokeStyle = (a.accent||b.accent)
          ? `rgba(255,106,0,${alpha*1.5})`
          : `rgba(80,130,210,${alpha})`;
        ctx.lineWidth = (a.accent||b.accent) ? 0.9 : 0.5;
        ctx.beginPath();
        ctx.moveTo(a.x*W, a.y*H);
        ctx.lineTo(b.x*W, b.y*H);
        ctx.stroke();
      }
    }
    PARTS.forEach(p => {
      const ax = p.x*W, ay = p.y*H;
      const col = p.accent ? [255,106,0] : [80,130,210];
      const al  = p.accent ? 0.7 : 0.25;
      if (p.accent) {
        const g = ctx.createRadialGradient(ax,ay,0, ax,ay,p.r*5);
        g.addColorStop(0, `rgba(255,106,0,0.18)`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ax,ay,p.r*5,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${al})`;
      ctx.beginPath(); ctx.arc(ax,ay,p.r,0,Math.PI*2); ctx.fill();
    });

    /* ── 3D Icosahedron ─────────────────────────── */
    /* Slight mouse parallax */
    const mx = (mouseX / W - 0.5) * 0.3;
    const my = (mouseY / H - 0.5) * 0.3;
    const rotated = rotX(rotY(verts, angle + mx), angle * 0.4 + my);
    const cx = ICO_CX(), cy = ICO_CY(), sc = ICO_SCALE();
    const proj = rotated.map(v => project(v, cx, cy, sc));

    /* Edges */
    EDGES.forEach(([i,j]) => {
      const a = proj[i], b = proj[j];
      const depth = (a[2]+b[2])/2;
      const alpha = 0.08 + (depth+1)*0.2;
      ctx.strokeStyle = `rgba(255,106,0,${Math.min(alpha,0.5)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
      ctx.stroke();
    });

    /* Vertices */
    proj.forEach(([x,y,z]) => {
      const a = 0.15 + (z+1)*0.25;
      const r = 1.2 + (z+1)*0.8;
      ctx.fillStyle = `rgba(255,106,0,${Math.min(a,0.7)})`;
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    });

    /* Second smaller shape: cube wireframe (blueprint aesthetic) */
    const CUBE_V = [
      [-1,-1,-1],[ 1,-1,-1],[ 1, 1,-1],[-1, 1,-1],
      [-1,-1, 1],[ 1,-1, 1],[ 1, 1, 1],[-1, 1, 1]
    ];
    const CUBE_E = [
      [0,1],[1,2],[2,3],[3,0],
      [4,5],[5,6],[6,7],[7,4],
      [0,4],[1,5],[2,6],[3,7]
    ];
    const csc = sc * 0.38;
    const ccx = W * 0.14, ccy = H * 0.28;
    const cRot = rotX(rotY(CUBE_V, -angle*0.6), angle*0.35);
    const cProj = cRot.map(v => project(v, ccx, ccy, csc));
    CUBE_E.forEach(([i,j]) => {
      const a = cProj[i], b = cProj[j];
      const d = (a[2]+b[2])/2;
      ctx.strokeStyle = `rgba(80,130,220,${0.06+(d+1)*0.08})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
      ctx.stroke();
    });

    angle += 0.0038;
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
  let rsz;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(rafId);
    clearTimeout(rsz);
    rsz = setTimeout(() => { resize(); tick(); }, 120);
  });
  resize();
  tick();
})();

/* ============================================================
   GSAP — scroll animations
   ============================================================ */

/* Stats counter */
ScrollTrigger.create({
  trigger: '#stats', start: 'top 80%', once: true,
  onEnter() {
    document.querySelectorAll('.s-counter').forEach(el => {
      const end = +el.dataset.val;
      gsap.to({ n: 0 }, {
        n: end, duration: 2.2, ease: 'power2.out',
        onUpdate() { el.textContent = Math.round(this.targets()[0].n); },
      });
    });
  },
});

/* Stats items */
gsap.set('.stat-item', { opacity: 0, y: 30 });
ScrollTrigger.batch('.stat-item', {
  start: 'top 85%', once: true,
  onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out' }),
});

/* Bento cards */
gsap.set('.bc', { opacity: 0, y: 60 });
ScrollTrigger.batch('.bc', {
  start: 'top 88%', once: true,
  onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 0.9, stagger: 0.2, ease: 'power3.out' }),
});

/* Service cards */
gsap.set('.srv-card', { opacity: 0, y: 40 });
ScrollTrigger.batch('.srv-card', {
  start: 'top 88%', once: true,
  onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 0.75, stagger: 0.18, ease: 'power3.out' }),
});

/* Por qué cards */
gsap.set('.pq-card', { opacity: 0, scale: 0.92 });
ScrollTrigger.batch('.pq-card', {
  start: 'top 90%', once: true,
  onEnter: b => gsap.to(b, { opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(1.4)' }),
});

/* Section headers */
gsap.utils.toArray('.s-tag, .s-title, .s-desc').forEach(el => {
  gsap.from(el, {
    opacity: 0, y: 26, duration: 0.7, ease: 'power2.out',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
  });
});

/* CTA */
gsap.from('#cta .cta-inner > *', {
  opacity: 0, y: 32, duration: 0.7, stagger: 0.14, ease: 'power3.out',
  scrollTrigger: { trigger: '#cta', start: 'top 78%', once: true },
});

/* Bento image parallax */
document.querySelectorAll('.bc-img').forEach(img => {
  gsap.to(img, {
    yPercent: -14, ease: 'none',
    scrollTrigger: {
      trigger: img.closest('.bc'),
      start: 'top bottom', end: 'bottom top',
      scrub: 1.8,
    },
  });
});

/* CTA geo shapes rotation */
gsap.to('#cta-geo-l', { rotation: 360, duration: 90, repeat: -1, ease: 'none', transformOrigin: '50% 50%' });
gsap.to('#cta-geo-r', { rotation: -360, duration: 70, repeat: -1, ease: 'none', transformOrigin: '50% 50%' });

/* Footer */
gsap.from('.foot-grid > *', {
  opacity: 0, y: 24, duration: 0.65, stagger: 0.12, ease: 'power2.out',
  scrollTrigger: { trigger: 'footer', start: 'top 92%', once: true },
});

/* ============================================================
   PROCESO — CSS 3D circular carousel, auto-rotation (no scroll)
   CSS spins .proceso-scene 360° in 16s linear infinite.
   JS only syncs the step dots every 4s (16s / 4 cards).
   ============================================================ */
(function procesoCarousel() {
  const dots = document.querySelectorAll('#proceso-dots .pd-dot');
  if (!dots.length) return;

  /* Dots sync: 16s / 3 cards ≈ 5333ms per step */
  let step = 0;
  setInterval(function () {
    step = (step + 1) % 3;
    dots.forEach(function (d, i) { d.classList.toggle('active', i === step); });
  }, 5333);
})();
/* ============================================================
   PROYECTOS — Marquee perpetuo (sin ScrollTrigger, sin pin)
   Clona las cards para crear un bucle visual infinito y fluido.
   RAF avanza el track pixel a pixel → sin saltos, sin distorsión.
   ============================================================ */
(function proyectosMarquee() {
  var wrap  = document.querySelector('.proy-track-wrap');
  var track = document.getElementById('proy-track');
  if (!track || !wrap) return;

  var origCards = Array.from(track.querySelectorAll('.proy-card'));
  if (!origCards.length) return;

  /* Duplicar las cards para el bucle infinito */
  origCards.forEach(function (card) {
    track.appendChild(card.cloneNode(true));
  });

  var SPEED   = 0.9;   /* px por frame ≈ 54 px/s a 60fps */
  var x       = 0;
  var paused  = false;
  var setW    = 0;     /* ancho del set original (N cards + N gaps) */

  function calcSetWidth() {
    var cardW  = origCards[0].offsetWidth;
    var gapPx  = parseFloat(getComputedStyle(track).columnGap) || 28;
    /* setW = N × (cardW + gap): punto exacto de wrap transparente */
    setW = origCards.length * (cardW + gapPx);
  }

  /* Pausa al pasar el mouse / tocar */
  wrap.addEventListener('mouseenter', function () { paused = true;  });
  wrap.addEventListener('mouseleave', function () { paused = false; });
  wrap.addEventListener('touchstart',  function () { paused = true;  }, { passive: true });
  wrap.addEventListener('touchend',    function () { paused = false; }, { passive: true });

  /* RAF loop: avance continuo y transparente */
  function tick() {
    if (!paused) {
      x -= SPEED;
      if (x <= -setW) x += setW;   /* salto invisible: clones ≡ originales */
      track.style.transform = 'translateX(' + x + 'px)';
    }
    requestAnimationFrame(tick);
  }

  /* Recalcula en resize sin interrumpir el flujo */
  var rsz;
  window.addEventListener('resize', function () {
    clearTimeout(rsz);
    rsz = setTimeout(function () {
      calcSetWidth();
      if (x < -setW) x = x % setW;
    }, 150);
  });

  calcSetWidth();
  tick();
})();