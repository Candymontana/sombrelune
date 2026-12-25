// Ciel en pixel art, dessiné en basse résolution puis agrandi sans lissage.
// Les positions dépendent de l'horloge : le ciel continue d'une page à l'autre.

// Une palette par moment de la journée. `sky` va du haut vers l'horizon,
// `cloud` de la lumière vers l'ombre.
const NIGHT = { sky: ['#070a1f', '#10143a', '#262257'], cloud: ['#565390', '#3b3a72', '#29295a', '#1c1d48'], far: '#15163c', near: '#0a0b22', lit: 1, stars: 1 };
const DUSK = { sky: ['#34246f', '#7d43ac', '#e06ac0'], cloud: ['#ffd166', '#ff9a8a', '#9a5fd0', '#5a58c8'], far: '#43308c', near: '#1d1650', lit: 1, stars: 0.35 };
const DAY = { sky: ['#1f4f7a', '#2a6592', '#68a6c9'], cloud: ['#ffffff', '#dbe8f2', '#a9c4dc', '#7ba2c4'], far: '#3f6f97', near: '#17395a', lit: 0, stars: 0 };
const KEYS = [
  [0, NIGHT],
  [5, NIGHT],
  [6.75, { sky: ['#2b2f66', '#6d4684', '#e08f88'], cloud: ['#ffd9b8', '#f2a19c', '#b06a9a', '#6b4a8a'], far: '#5a4580', near: '#221c48', lit: 0.4, stars: 0.2 }],
  [9, DAY],
  [16, DAY],
  [18.25, { sky: ['#2a1230', '#86302f', '#f07a1c'], cloud: ['#ffc04a', '#f07a1c', '#a83a1c', '#4a1a22'], far: '#5a1d25', near: '#1c0b16', lit: 0.6, stars: 0 }],
  [19.75, DUSK],
  [21.5, NIGHT],
  [24, NIGHT],
];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c) => `rgb(${c.join(',')})`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paletteAt(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= hour) i++;
  const [h0, a] = KEYS[i];
  const [h1, b] = KEYS[i + 1];
  const t = (hour - h0) / (h1 - h0);
  const list = (k) => a[k].map((c, n) => mix(rgb(c), rgb(b[k][n]), t));
  return {
    sky: list('sky'),
    cloud: list('cloud'),
    far: mix(rgb(a.far), rgb(b.far), t),
    near: mix(rgb(a.near), rgb(b.near), t),
    lit: a.lit + (b.lit - a.lit) * t,
    stars: a.stars + (b.stars - a.stars) * t,
  };
}

/** Phase de la lune, de 0 (nouvelle) à 1, 0.5 étant la pleine lune. */
export function moonPhase(date = new Date()) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  return (((days / 29.530588) % 1) + 1) % 1;
}

function layer(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

// Un nuage : des boules posées sur une base plate, éclairées d'en haut à gauche.
function cloudShape(seed, w) {
  const r = random(seed);
  const h = Math.round(w * 0.42);
  const balls = [];
  const n = 7 + Math.floor(w / 14);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const arch = Math.sin(Math.PI * u) ** 0.8;
    const rad = w * (0.05 + 0.13 * arch * (0.6 + r() * 0.6));
    balls.push([w * (0.08 + 0.84 * u), h - rad * 0.55 - arch * h * 0.42 * r(), rad]);
  }
  const tones = new Int8Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let light = -9;
      for (const [cx, cy, rad] of balls) {
        const dx = (x - cx) / rad;
        const dy = (y - cy) / rad;
        if (dx * dx + dy * dy <= 1) light = Math.max(light, -0.45 * dx - 0.75 * dy);
      }
      if (light === -9) continue;
      const v = 0.42 - light * 0.55 + (y / h) * 0.5 + (bayer(x, y) - 0.5) * 0.24;
      tones[y * w + x] = y >= h - 2 ? 3 : clamp(Math.floor(v * 3.4), 0, 3);
    }
  }
  return { w, h, tones };
}

function paintCloud(shape, colors) {
  const c = layer(shape.w, shape.h);
  const g = c.getContext('2d');
  const img = g.createImageData(shape.w, shape.h);
  shape.tones.forEach((t, i) => {
    if (t >= 0) img.data.set([...colors[t], 255], i * 4);
  });
  g.putImageData(img, 0, 0);
  return c;
}

export function startSky(canvas) {
  const g = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W, H, scene, back, sprites, front, windows;
  let forced = null;
  let paused = false;
  let frozenAt = 0;
  let scared = -99;
  let pointer = null;

  const hourNow = () => {
    const d = new Date();
    return forced ?? d.getHours() + d.getMinutes() / 60;
  };

  function layout() {
    const px = innerWidth < 700 ? 3 : 4;
    W = Math.ceil(innerWidth / px);
    H = Math.ceil(innerHeight / px);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * px}px`;
    canvas.style.height = `${H * px}px`;

    const r = random(7);
    const tall = H > W;
    const unit = clamp(W, 130, 420);
    // Les gros nuages restent bas : le haut du ciel est réservé au texte.
    const defs = [
      [0.95, 0.05, 0.62, 0.35, 1], [0.5, 0.6, 0.58, 0.5, 1], [0.7, 0.8, 0.7, 0.8, 1], [0.34, 0.35, 0.76, 1.1, 1],
      [0.2, 0.15, 0.13, 0.25, 0], [0.26, 0.72, 0.22, 0.3, 0], [0.16, 0.45, 0.33, 0.4, 0],
    ];
    const clouds = defs.map(([size, at, y, speed, low], i) => {
      const shape = cloudShape(31 + i * 17, Math.round(unit * size * (low ? (tall ? 0.75 : 0.42) : 0.42)));
      return { shape, at, y: Math.round(H * y), speed, low };
    });

    const stars = Array.from({ length: Math.round((W * H) / 420) }, () => ({
      x: Math.floor(r() * W), y: Math.floor(r() * r() * H * 0.8), a: 0.35 + r() * 0.65, s: r() * 6.28, big: r() > 0.93,
    }));

    const row = (seed, min, max, wMin, wMax) => {
      const q = random(seed);
      const list = [];
      for (let x = -4; x < W; ) {
        const w = Math.round(wMin + q() * (wMax - wMin));
        list.push({ x, w, h: Math.round(H * (min + q() * (max - min))), top: Math.floor(q() * 4), seed: Math.floor(q() * 1e6) });
        x += w + (q() > 0.75 ? 2 : 0);
      }
      return list;
    };
    scene = { clouds, stars, tall, far: row(3, 0.07, 0.17, 12, 26), near: row(11, 0.025, 0.085, 16, 40) };
    repaint();
  }

  function paintSky(p, hour) {
    back = layer(W, H);
    const b = back.getContext('2d');
    const img = b.createImageData(W, H);
    const steps = 22;
    const bands = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      return t < 0.55 ? mix(p.sky[0], p.sky[1], t / 0.55) : mix(p.sky[1], p.sky[2], (t - 0.55) / 0.45);
    });
    for (let y = 0; y < H; y++) {
      const v = clamp(y / (H * 0.92), 0, 0.9999) * steps;
      for (let x = 0; x < W; x++) {
        const c = bands[Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)];
        const i = (y * W + x) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
    }
    b.putImageData(img, 0, 0);

    const day = hour >= 6 && hour < 19;
    const run = day ? (hour - 6) / 13 : ((hour + 24 - 19) % 24) / 11;
    const rad = Math.round(clamp(W * 0.045, 11, 17));
    // L'astre reste à droite, hors de la zone des titres.
    const cx = Math.round(W * (scene.tall ? 0.7 + 0.12 * run : 0.8 + 0.1 * run));
    const arc = Math.sin(Math.PI * run);
    const cy = Math.round(H * (scene.tall ? 0.72 - 0.16 * arc : 0.74 - 0.48 * arc));
    const phase = moonPhase();
    const edge = Math.cos(2 * Math.PI * phase);
    const sun = mix([255, 214, 110], [255, 244, 200], arc);
    const shade = mix(p.sky[1], [120, 116, 180], 0.35);
    for (let y = -rad; y <= rad; y++) {
      for (let x = -rad; x <= rad; x++) {
        if (x * x + y * y > rad * rad + 1) continue;
        let c = sun;
        if (!day) {
          const half = Math.sqrt(Math.max(0, rad * rad - y * y));
          const bright = phase < 0.5 ? x > edge * half : x < -edge * half;
          const crater = Math.hypot(x + rad * 0.3, y + rad * 0.25) < rad * 0.24 || Math.hypot(x - rad * 0.35, y - rad * 0.3) < rad * 0.18 || Math.hypot(x + rad * 0.1, y - rad * 0.55) < rad * 0.13;
          c = bright ? (crater ? [214, 200, 150] : [250, 238, 190]) : crater ? mix(shade, [0, 0, 0], 0.18) : shade;
        }
        b.fillStyle = css(c);
        b.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }

  function paintCity(p) {
    front = layer(W, H);
    const f = front.getContext('2d');
    windows = [];
    const draw = (row, color, lights) => {
      for (const b of row) {
        const y = H - b.h;
        f.fillStyle = css(color);
        f.fillRect(b.x, y, b.w, b.h);
        if (b.top === 1) f.fillRect(b.x + 3, y - 3, b.w - 6, 3);
        if (b.top === 2) { f.fillRect(b.x + (b.w >> 1), y - 9, 1, 9); f.fillRect(b.x + (b.w >> 1) - 2, y - 2, 5, 2); }
        if (b.top === 3) for (let s = 1; s < 5; s++) f.fillRect(b.x + s * 2, y - s, Math.max(0, b.w - s * 4), 1);
        const q = random(b.seed);
        for (let wy = y + 3; wy < H - 2; wy += 4) {
          for (let wx = b.x + 2; wx < b.x + b.w - 3; wx += 4) {
            windows.push({ x: wx, y: wy, row, off: css(mix(color, [255, 255, 255], 0.06)) });
            const on = q() < 0.34 * lights;
            const c = on ? (q() > 0.25 ? [255, 206, 112] : [120, 224, 220]) : mix(color, [255, 255, 255], 0.06);
            f.fillStyle = css(c);
            f.fillRect(wx, wy, 2, 2);
          }
        }
      }
    };
    draw(scene.far, p.far, p.lit * 0.7);

    // Poteau et fils électriques
    const wood = css(mix(p.near, [70, 36, 40], 0.35));
    const px = Math.round(W * (scene.tall ? 0.14 : 0.1));
    const top = Math.round(H * 0.72);
    f.fillStyle = wood;
    const wire = (y0, y1, x0, x1, sag) => {
      for (let x = x0; x < x1; x++) {
        const t = (x - x0) / (x1 - x0);
        f.fillRect(x, Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), 1, 1);
      }
    };
    [-9, 0, 9].forEach((o, i) => {
      wire(top + 3, H * 0.66 + i * 5, px + o, W, H * 0.07);
      wire(H * 0.7 + i * 5, top + 3, 0, px + o, H * 0.02);
      f.fillRect(px + o, top + 2, 1, 3);
    });
    f.fillRect(px - 1, top - 4, 3, H - top + 4);
    f.fillRect(px - 11, top + 5, 23, 2);
    f.fillRect(px + 3, top + 13, 4, 7);
    draw(scene.near, p.near, p.lit);
    // On ne garde que les fenêtres visibles, pour en allumer ou en éteindre une de temps en temps.
    windows = windows.filter((w) => w.row === scene.near
      || (Math.abs(w.x - px) > 14 && !scene.near.some((b) => w.x + 2 > b.x - 1 && w.x < b.x + b.w + 1 && w.y > H - b.h - 12)));
    scene.lit = p.lit;
    scene.bird = css(mix(p.near, [0, 0, 0], 0.35));
    scene.wireY = (x) => {
      const t = (x - (px - 9)) / (W - (px - 9));
      return Math.round(top + 3 + (H * 0.66 - top - 3) * t + H * 0.07 * 4 * t * (1 - t));
    };
  }

  function repaint() {
    const hour = hourNow() % 24;
    const p = paletteAt(hour);
    scene.starAlpha = p.stars;
    paintSky(p, hour);
    paintCity(p);
    const wisps = p.cloud.map((c) => mix(c, p.sky[1], 0.84));
    sprites = scene.clouds.map((c) => paintCloud(c.shape, c.low ? p.cloud : wisps));
    frame();
  }

  function blinkWindow() {
    if (scene.lit < 0.1 || !windows.length) return;
    const w = windows[Math.floor(Math.random() * windows.length)];
    const f = front.getContext('2d');
    f.fillStyle = Math.random() < 0.34 * scene.lit ? 'rgb(255,206,112)' : w.off;
    f.fillRect(w.x, w.y, 2, 2);
  }

  // Une étoile filante traverse le ciel environ toutes les 25 secondes, la nuit.
  function drawMeteor(t) {
    if (scene.starAlpha < 0.3) return;
    const n = Math.floor(t / 25);
    const age = t - n * 25;
    if (age > 0.9) return;
    const r = random(n);
    const x = W * (0.35 + r() * 0.6) - age * W * 0.22;
    const y = H * (0.04 + r() * 0.2) + age * W * 0.09;
    g.fillStyle = '#fff';
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = scene.starAlpha * (1 - i / 16) * (1 - age / 0.9);
      g.fillRect(Math.round(x + i), Math.round(y - i * 0.41), 1, 1);
    }
    g.globalAlpha = 1;
  }

  // Des oiseaux posés sur le fil : ils s'envolent si on approche, puis reviennent.
  function drawBirds(t) {
    const spots = scene.tall ? [0.42, 0.47, 0.6] : [0.4, 0.418, 0.45, 0.56, 0.575];
    if (pointer && t - scared > 22) {
      if (spots.some((s) => Math.hypot(pointer.x - s * W, pointer.y - scene.wireY(s * W)) < 14)) scared = t;
    }
    g.fillStyle = scene.bird;
    spots.forEach((s, i) => {
      const x0 = Math.round(s * W);
      const y0 = scene.wireY(x0);
      const gone = t - scared - i * 0.18;
      const back = 18 + i * 0.5;
      const away = gone < 0 ? 0 : gone < 7 ? gone : gone < back ? 99 : gone < back + 4 ? back + 4 - gone : 0;
      if (away === 99) return;
      if (away === 0) {
        const look = Math.floor(t / 3 + i * 1.7) % 4 === 0 ? -1 : 1;
        g.fillRect(x0, y0 - 3, 3, 2);
        g.fillRect(x0 + (look > 0 ? 2 : 0), y0 - 4, 1, 1);
        g.fillRect(x0 + (look > 0 ? 3 : -1), y0 - 3, 1, 1);
        g.fillRect(x0 + 1, y0 - 1, 1, 1);
        return;
      }
      const x = Math.round(x0 + away * (15 + i * 3));
      const y = Math.round(y0 - 3 - away * (11 + (i % 3) * 3));
      const up = Math.floor(t * 5 + i) % 2;
      g.fillRect(x, y, 1, 1);
      for (const d of [1, 2]) { g.fillRect(x - d, y + (up ? -d : d - 1), 1, 1); g.fillRect(x + d, y + (up ? -d : d - 1), 1, 1); }
    });
  }

  function frame() {
    const t = paused || calm.matches ? frozenAt || (frozenAt = Date.now() / 1000) : Date.now() / 1000;
    g.drawImage(back, 0, 0);
    if (scene.starAlpha > 0.02) {
      g.fillStyle = '#fff';
      for (const s of scene.stars) {
        g.globalAlpha = scene.starAlpha * s.a * (0.7 + 0.3 * Math.sin(t * 0.9 + s.s));
        g.fillRect(s.x, s.y, 1, 1);
        if (s.big) { g.globalAlpha *= 0.5; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
      }
      g.globalAlpha = 1;
    }
    drawMeteor(t);
    scene.clouds.forEach((c, i) => {
      const span = W + c.shape.w;
      const x = Math.floor((c.at * span + t * c.speed) % span) - c.shape.w;
      g.drawImage(sprites[i], x, c.y);
    });
    g.drawImage(front, 0, 0);
    drawBirds(t);
  }

  layout();
  let pending;
  addEventListener('resize', () => {
    clearTimeout(pending);
    // La barre d'adresse mobile fait varier la hauteur : on ignore ces petits écarts.
    pending = setTimeout(() => {
      const px = innerWidth < 700 ? 3 : 4;
      if (Math.ceil(innerWidth / px) !== W || Math.abs(Math.ceil(innerHeight / px) - H) > 40) layout();
    }, 150);
  });
  addEventListener('pointermove', (e) => { pointer = { x: (e.clientX / canvas.clientWidth) * W, y: (e.clientY / canvas.clientHeight) * H }; }, { passive: true });
  setInterval(() => { if (!document.hidden && !paused && !calm.matches) frame(); }, 100);
  setInterval(() => { if (!document.hidden && !paused && !calm.matches) blinkWindow(); }, 1800);
  setInterval(() => { if (!document.hidden) repaint(); }, 60000);

  return {
    setHour(h) { forced = h; repaint(); },
    setPaused(v) { paused = v; frozenAt = 0; frame(); },
    hour: hourNow,
  };
}
