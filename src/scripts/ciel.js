// Un jardin de roses sous la « sombre lune », en pixel art : dessiné en basse
// résolution puis agrandi sans lissage. Les positions dépendent de l'horloge,
// donc la scène continue d'une page à l'autre.
//
// Les couleurs restent sombres exprès : le texte se lit directement sur la scène.

// Une palette par moment de la journée. `sky` va du haut vers l'horizon,
// `cloud` de la lumière vers l'ombre.
const NIGHT = { sky: ['#07050c', '#110b1b', '#25162a'], cloud: ['#43334b', '#30243a', '#21182b', '#171020'], far: '#150d1d', near: '#08050c', stars: 1 };
const DAY = { sky: ['#17141f', '#2a2433', '#4c4050'], cloud: ['#62566a', '#4b4153', '#393140', '#2a2431'], far: '#241d2c', near: '#0e0a13', stars: 0 };
const KEYS = [
  [0, NIGHT],
  [5, NIGHT],
  [6.75, { sky: ['#120d1c', '#2a1a30', '#593647'], cloud: ['#74505f', '#573a4c', '#3a2738', '#241826'], far: '#231527', near: '#0d0812', stars: 0.25 }],
  [9, DAY],
  [16, DAY],
  [18.25, { sky: ['#12080f', '#34101c', '#7c2b22'], cloud: ['#93442f', '#6b2626', '#43161f', '#280d17'], far: '#260b14', near: '#0d0509', stars: 0.1 }],
  [19.75, { sky: ['#110b20', '#2d1838', '#5f3052'], cloud: ['#7d4a66', '#5a3154', '#3b2143', '#251633'], far: '#22122f', near: '#0c0714', stars: 0.5 }],
  [21.5, NIGHT],
  [24, NIGHT],
];
const ROSE = ['#cf7485', '#9c3b53', '#6b2139', '#411328', '#230a18'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const LEAF = [[62, 74, 60], [38, 49, 41], [20, 27, 25]];
const STEM = [44, 54, 44];
const BONE = [243, 228, 208];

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
  const one = (x, y) => mix(rgb(x), rgb(y), t);
  const list = (k) => a[k].map((c, n) => one(c, b[k][n]));
  return { sky: list('sky'), cloud: list('cloud'), far: one(a.far, b.far), near: one(a.near, b.near), stars: a.stars + (b.stars - a.stars) * t };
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

// Une rose vue de trois quarts : des couronnes de pétales, de l'extérieur vers le cœur.
const RINGS = [[5, 0.6, 0.46], [5, 0.45, 0.4], [4, 0.3, 0.33], [3, 0.17, 0.25], [2, 0.07, 0.17]];
function paintRose(g, cx, cy, r, seed, fade = 0) {
  const q = random(seed);
  let turn = q() * 6.28;
  RINGS.forEach(([n, dist, rad], k) => {
    turn += 0.7;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + (q() - 0.5) * 0.25;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      const px = ux * dist * r;
      const py = uy * dist * r * 0.82;
      const ra = rad * r * (0.94 + q() * 0.16);
      for (let y = Math.floor(py - ra * 1.2); y <= py + ra * 1.2; y++) {
        for (let x = Math.floor(px - ra * 1.2); x <= px + ra * 1.2; x++) {
          const out = ((x - px) * ux + (y - py) * uy) / (ra * 0.86);
          const side = (-(x - px) * uy + (y - py) * ux) / (ra * 1.14);
          const d = out * out + side * side;
          if (d > 1) continue;
          // Le bord du pétale accroche la lumière de la lune, sa base reste dans l'ombre.
          let v = 0.66 - out * 0.34 + k * 0.05 + (uy > 0 ? 0.08 : -0.06) + y / r * 0.1;
          if (d > 0.74 && out > 0.1) v -= 0.24;
          const tone = clamp(Math.floor((v + (bayer(x + 64, y + 64) - 0.5) * 0.16) * 5), 0, 4);
          g.fillStyle = css(mix(ROSE[tone], [12, 8, 16], fade));
          g.fillRect(Math.round(cx) + x, Math.round(cy) + y, 1, 1);
        }
      }
    }
  });
}

function paintLeaf(g, x, y, len, angle, fade = 0) {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  for (let j = -len; j <= len; j++) {
    for (let i = -len; i <= len; i++) {
      const t = (i * ux + j * uy) / len;
      const s = (-i * uy + j * ux) / len;
      if (t < 0 || t > 1 || Math.abs(s) > 0.3 * Math.sin(Math.PI * t ** 0.8)) continue;
      g.fillStyle = css(mix(LEAF[Math.abs(s) < 0.04 ? 2 : s < 0 ? 0 : 1], [8, 5, 12], fade));
      g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
    }
  }
}

// Tige courbe avec ses épines et ses feuilles, du sol vers la fleur.
function paintStem(g, from, bend, to, seed, { leaves = true, thick = 2, fade = 0 } = {}) {
  const q = random(seed);
  const at = (t) => [0, 1].map((n) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * bend[n] + t * t * to[n]);
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.ceil(length * 1.6);
  const color = css(mix(STEM, [8, 5, 12], fade));
  const buds = [];
  for (let i = 0; i <= steps; i++) {
    const [x, y] = at(i / steps).map(Math.round);
    g.fillStyle = color;
    g.fillRect(x, y, thick, thick);
    if (i % 11 === 6) {
      const d = (i / 11) % 2 < 1 ? 1 : -1;
      g.fillRect(x + (d > 0 ? thick : -1), y, 1, 2);
      g.fillRect(x + (d > 0 ? thick + 1 : -2), y, 1, 1);
    }
    if (leaves && i > 8 && i < steps * 0.8 && i % 24 === 14) buds.push([x, y, i % 48 === 14 ? -0.5 - q() * 0.4 : Math.PI + 0.5 + q() * 0.4]);
  }
  buds.forEach(([x, y, a]) => paintLeaf(g, x + 1, y, 9 + q() * 4, a, fade));
}

/**
 * @param canvas  le fond fixe
 * @param slot    l'élément de la page qui réserve la place de la lune (accueil)
 */
export function startSky(canvas, slot = null) {
  const g = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W, H, px, scene, back, sprites, front;
  let forced = null;
  let paused = false;
  let frozenAt = 0;
  let scared = -99;
  let pointer = null;

  const scale = () => (innerWidth < 700 ? 3 : 4);
  const hourNow = () => {
    const d = new Date();
    return forced ?? d.getHours() + d.getMinutes() / 60;
  };

  function layout() {
    px = scale();
    W = Math.ceil(innerWidth / px);
    H = Math.ceil(innerHeight / px);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${W * px}px`;
    canvas.style.height = `${H * px}px`;

    const r = random(7);
    const tall = H > W;
    const unit = clamp(W, 150, 420);
    // taille, position de départ, hauteur, vitesse, éloignement (0 = proche)
    const clouds = [
      [0.44, 0.02, 0.58, 0.3, 0.1], [0.28, 0.5, 0.64, 0.45, 0], [0.34, 0.8, 0.6, 0.6, 0.25],
      [0.15, 0.3, 0.24, 0.3, 0.5], [0.13, 0.7, 0.1, 0.25, 0.7], [0.17, 0.95, 0.4, 0.4, 0.5],
    ].map(([size, at, y, speed, away], i) => ({ shape: cloudShape(31 + i * 17, Math.round(unit * size)), at, y: Math.round(H * y), speed, away }));
    const stars = Array.from({ length: Math.round((W * H) / 360) }, () => ({
      x: Math.floor(r() * W), y: Math.floor(r() * H * 0.78), a: 0.25 + r() * 0.55, s: r() * 6.28, big: r() > 0.95,
    }));
    const petals = Array.from({ length: tall ? 7 : 12 }, () => ({ x: r() * W, y: r() * (H + 20), fall: 2.2 + r() * 2.4, drift: 1 + r() * 2.5, s: r() * 6.28, tone: Math.floor(r() * 3) }));

    // Hors de l'accueil, la lune se tient loin des titres : à droite, ou derrière la cathédrale sur téléphone.
    let moon = { x: Math.round(W * (tall ? 0.66 : 0.87)), y: Math.round(H * (tall ? 0.79 : 0.5)), r: tall ? 17 : 19 };
    if (slot) {
      const box = slot.getBoundingClientRect();
      moon = { x: Math.round((box.left + box.width / 2) / px), y: Math.round((box.top + scrollY + box.height / 2) / px), r: Math.round(box.width / 2 / px) };
    }
    // À l'accueil, les nuages passent au-dessus ou au-dessous de la lune, jamais devant.
    if (slot) clouds.forEach((c, i) => {
      if (c.y > moon.y + moon.r || c.y + c.shape.h < moon.y - moon.r) return;
      c.y = i % 2 ? moon.y + moon.r + 3 : moon.y - moon.r - c.shape.h - 3;
    });
    scene = { clouds, stars, petals, tall, moon };
    repaint();
  }

  function paintSky(p, hour) {
    back = layer(W, H);
    const b = back.getContext('2d');
    const img = b.createImageData(W, H);
    const steps = 18;
    const bands = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      return t < 0.55 ? mix(p.sky[0], p.sky[1], t / 0.55) : mix(p.sky[1], p.sky[2], (t - 0.55) / 0.45);
    });
    const { x: mx, y: my, r: rad } = scene.moon;
    const day = hour >= 7 && hour < 18.5;
    const glow = mix(p.cloud[0], BONE, 0.12);
    for (let y = 0; y < H; y++) {
      const v = clamp(y / (H * 0.9), 0, 0.9999) * steps;
      for (let x = 0; x < W; x++) {
        let c = bands[Math.floor(v) + (v % 1 > bayer(x, y) ? 1 : 0)];
        const halo = 1 - (Math.hypot(x - mx, y - my) - rad) / (rad * 1.5);
        if (halo > 0) c = mix(c, glow, (Math.floor(halo * 5 + bayer(x, y)) / 5) * 0.5);
        const i = (y * W + x) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
    }
    b.putImageData(img, 0, 0);

    // La nuit, la lune a sa vraie phase. Le jour, c'est une éclipse : la sombre lune.
    const phase = moonPhase();
    const edge = Math.cos(2 * Math.PI * phase);
    const seas = [[-0.3, -0.35, 0.3], [0.12, -0.42, 0.2], [0.38, 0.05, 0.26], [-0.42, 0.18, 0.2], [0.02, 0.45, 0.24], [-0.1, 0.02, 0.15]];
    const dark = mix(p.sky[0], p.sky[1], 0.35);
    for (let y = -rad - 2; y <= rad + 2; y++) {
      for (let x = -rad - 2; x <= rad + 2; x++) {
        const d = Math.hypot(x, y);
        const grain = bayer(x + 64, y + 64) - 0.5;
        let c = null;
        if (day) {
          if (d < rad - 1.4) c = mix(p.sky[0], [0, 0, 0], 0.45);
          else if (d <= rad + 0.6) c = BONE;
          else if (d <= rad + 2 && grain > 0) c = mix(glow, BONE, 0.35);
        } else if (d <= rad + 0.3) {
          const half = Math.sqrt(Math.max(0, rad * rad - y * y));
          const lit = phase < 0.5 ? x > edge * half : x < -edge * half;
          const sea = Math.max(...seas.map(([sx, sy, sr]) => 1 - Math.hypot(x / rad - sx, y / rad - sy) / sr));
          const v = (sea > 0 ? 0.28 + sea * 0.35 : 0) + (d / rad) ** 4 * 0.22 + grain * 0.22;
          c = lit ? mix(BONE, [122, 92, 98], clamp(Math.round(v * 5) / 5, 0, 0.8)) : mix(dark, glow, sea > 0 ? 0.1 : 0.22);
        }
        if (c) { b.fillStyle = css(c); b.fillRect(mx + x, my + y, 1, 1); }
      }
    }
  }

  function paintGarden(p) {
    front = layer(W, H);
    const f = front.getContext('2d');
    const q = random(5);
    const ground = Math.round(H * 0.9);

    // Au loin : des toits pentus et une cathédrale.
    f.fillStyle = css(p.far);
    const gable = (x, w, h, roof) => {
      f.fillRect(x, ground - h, w, H - ground + h);
      for (let i = 0; i < roof; i++) { const s = Math.round((i / roof) * (w / 2)); f.fillRect(x + s, ground - h - i - 1, w - s * 2, 1); }
    };
    f.fillRect(0, ground - 1, W, H);
    const lights = [];
    for (let x = -3; x < W; ) {
      const w = 9 + Math.floor(q() * 12);
      const h = 2 + Math.floor(q() * 6);
      gable(x, w, h, Math.round(w * (0.55 + q() * 0.4)));
      if (q() > 0.55) lights.push([x + (w >> 1), ground - h + 1]);
      x += w + (q() > 0.7 ? 3 : -1);
    }
    const cx = Math.round(W * (scene.tall ? 0.66 : 0.66));
    const k = clamp(H / 190, 0.8, 1.3);
    gable(cx - 14, 28, Math.round(13 * k), Math.round(12 * k));
    for (const d of [-16, 11]) { gable(cx + d, 7, Math.round(22 * k), Math.round(19 * k)); f.fillRect(cx + d + 3, ground - Math.round(41 * k) - 4, 1, 5); f.fillRect(cx + d + 2, ground - Math.round(41 * k) - 2, 3, 1); }
    lights.push([cx - 1, ground - Math.round(12 * k)], [cx + 1, ground - Math.round(12 * k)]);
    f.fillStyle = css(mix(p.far, [214, 150, 92], 0.7));
    lights.forEach(([x, y]) => f.fillRect(x, y, 1, 3));

    // Poteau et fils, où se posent les corbeaux.
    const pole = Math.round(W * (scene.tall ? 0.2 : 0.3));
    const top = Math.round(H * 0.68);
    f.fillStyle = css(mix(p.near, p.far, 0.4));
    const wire = (y0, y1, x0, x1, sag) => {
      for (let x = Math.max(0, x0); x < x1; x++) { const t = (x - x0) / (x1 - x0); f.fillRect(x, Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), 1, 1); }
    };
    const arm = [-6, 6];
    arm.forEach((o, i) => { wire(top + 2, H * 0.6 + i * 5, pole + o, W, H * 0.06); wire(H * 0.62 + i * 5, top + 2, 0, pole + o, H * 0.03); });
    f.fillRect(pole, top - 3, 2, H - top);
    f.fillRect(pole - 7, top + 3, 16, 1);
    arm.forEach((o) => f.fillRect(pole + o, top + 2, 1, 2));
    scene.wireY = (x) => { const t = (x - (pole - 6)) / (W - (pole - 6)); return Math.round(top + 2 + (H * 0.6 - top - 2) * t + H * 0.06 * 4 * t * (1 - t)); };

    // Grille en fer forgé.
    const iron = Math.round(H * 0.945);
    f.fillStyle = css(p.near);
    scene.crow = css(mix(p.near, [0, 0, 0], 0.4));
    scene.train = { y: ground + 1, body: css(mix(p.near, p.far, 0.5)), light: css(mix(p.far, [226, 168, 108], 0.75)) };
    scene.fence = layer(W, H);
    const e = scene.fence.getContext('2d');
    e.fillStyle = css(p.near);
    for (let x = 1; x < W; x += 5) {
      const big = x % 40 === 1;
      e.fillRect(x, iron - (big ? 6 : 2), big ? 2 : 1, H);
      if (big) { e.fillRect(x - 1, iron - 5, 4, 1); e.fillRect(x, iron - 9, 2, 3); } else { e.fillRect(x - 1, iron - 1, 3, 1); e.fillRect(x, iron - 4, 1, 2); }
    }
    e.fillRect(0, iron + 3, W, 1);
    e.fillRect(0, H - 3, W, 3);

    // Les roses, au premier plan, de part et d'autre de la page.
    const R = Math.round(clamp(W * 0.062, 15, 27));
    const rose = (x, y, r, root, bend, seed, fade) => {
      paintStem(e, [root, H + 4], bend, [x, y], seed, { fade, thick: r > 12 ? 2 : 1 });
      for (const a of [0.5, 2.6]) paintLeaf(e, x, y + r * 0.45, r * 0.8, a, fade);
      paintRose(e, x, y, r, seed, fade);
    };
    const narrow = scene.tall;
    rose(W * 0.975, H * (narrow ? 0.9 : 0.72), R * 0.5, W * 1.0, [W * 1.02, H * 0.85], 21, 0.45);
    rose(W * (narrow ? 0.72 : 0.83), H * 0.965, R * 0.46, W * 0.8, [W * 0.8, H], 33, 0.4);
    rose(W * (narrow ? 0.9 : 0.91), H * (narrow ? 0.94 : 0.87), R, W * 0.95, [W * 0.96, H * 0.97], 8, 0);
    rose(W * 0.02, H * (narrow ? 0.92 : 0.8), R * 0.48, W * 0.0, [W * -0.02, H * 0.9], 14, 0.45);
    rose(W * (narrow ? 0.11 : 0.085), H * (narrow ? 0.965 : 0.93), R * 0.78, W * 0.05, [W * 0.05, H], 19, 0.1);
    if (!narrow) rose(W * 0.165, H * 0.975, R * 0.4, W * 0.14, [W * 0.14, H], 40, 0.4);
  }

  function repaint() {
    const hour = hourNow() % 24;
    const p = paletteAt(hour);
    scene.starAlpha = p.stars;
    paintSky(p, hour);
    paintGarden(p);
    sprites = scene.clouds.map((c) => paintCloud(c.shape, p.cloud.map((t) => mix(t, p.sky[1], c.away))));
    frame();
  }

  function drawMeteor(t) {
    if (scene.starAlpha < 0.4) return;
    const n = Math.floor(t / 40);
    const age = t - n * 40;
    if (age > 1) return;
    const r = random(n);
    const x = W * (0.35 + r() * 0.6) - age * W * 0.2;
    const y = H * (0.04 + r() * 0.15) + age * W * 0.08;
    g.fillStyle = '#f3e4d0';
    for (let i = 0; i < 16; i++) { g.globalAlpha = 0.8 * (1 - i / 16) * (1 - age); g.fillRect(Math.round(x + i), Math.round(y - i * 0.4), 1, 1); }
    g.globalAlpha = 1;
  }

  // Un train de nuit passe au loin, toutes les deux minutes.
  function drawTrain(t) {
    const length = 92;
    const x = Math.round(W - (t % 120) * 9);
    if (x < -length) return;
    const { y, body, light } = scene.train;
    for (let c = 0; c < 4; c++) {
      g.fillStyle = body;
      g.fillRect(x + c * 23, y, 22, 7);
      g.fillRect(x + c * 23 + 22, y + 5, 1, 1);
      g.fillStyle = light;
      for (let w = 0; w < 5; w++) g.fillRect(x + c * 23 + 2 + w * 4, y + 2, 2, 2);
    }
  }

  function drawPetals(t) {
    const span = H + 20;
    for (const p of scene.petals) {
      const y = Math.floor((p.y + t * p.fall) % span) - 10;
      const x = Math.floor((((p.x - t * p.drift + Math.sin(t * 0.5 + p.s) * 6) % (W + 8)) + W + 8) % (W + 8)) - 4;
      const turn = Math.floor(t * 0.8 + p.s) % 4;
      g.fillStyle = css(ROSE[p.tone + 1]);
      if (turn % 2) g.fillRect(x, y, 3, 2); else g.fillRect(x, y, 2, 3);
      g.fillStyle = css(ROSE[p.tone]);
      g.fillRect(turn > 1 ? x + 1 : x, y, 1, 1);
    }
  }

  // Les corbeaux s'envolent si on approche, puis reviennent.
  function drawCrows(t) {
    const spots = scene.tall ? [0.46, 0.53] : [0.44, 0.47, 0.54];
    if (pointer && t - scared > 24 && spots.some((s) => Math.hypot(pointer.x - s * W, pointer.y - scene.wireY(s * W)) < 14)) scared = t;
    g.fillStyle = scene.crow;
    spots.forEach((s, i) => {
      const x0 = Math.round(s * W);
      const y0 = scene.wireY(x0);
      const gone = t - scared - i * 0.25;
      const home = 19 + i * 0.6;
      const away = gone < 0 ? 0 : gone < 8 ? gone : gone < home ? 99 : gone < home + 5 ? home + 5 - gone : 0;
      if (away === 99) return;
      if (away === 0) {
        const d = Math.floor(t / 4 + i * 1.7) % 5 === 0 ? -1 : 1;
        g.fillRect(x0, y0 - 4, 4, 3);
        g.fillRect(d > 0 ? x0 + 3 : x0 - 1, y0 - 6, 2, 2);
        g.fillRect(d > 0 ? x0 + 5 : x0 - 2, y0 - 5, 1, 1);
        g.fillRect(d > 0 ? x0 - 2 : x0 + 4, y0 - 2, 2, 1);
        g.fillRect(x0 + 1, y0 - 1, 1, 1);
        return;
      }
      const x = Math.round(x0 - away * (12 + i * 3));
      const y = Math.round(y0 - 4 - away * (10 + (i % 3) * 3));
      const up = Math.floor(t * 4 + i) % 2;
      g.fillRect(x - 1, y, 3, 1);
      for (const d of [2, 3, 4]) { const lift = up ? 1 - d : d - 2; g.fillRect(x - d, y + lift, 1, 1); g.fillRect(x + d, y + lift, 1, 1); }
    });
  }

  function frame() {
    const t = paused || calm.matches ? frozenAt || (frozenAt = Date.now() / 1000) : Date.now() / 1000;
    g.drawImage(back, 0, 0);
    if (scene.starAlpha > 0.02) {
      g.fillStyle = '#f3e4d0';
      const { x: mx, y: my, r } = scene.moon;
      for (const s of scene.stars) {
        if (Math.hypot(s.x - mx, s.y - my) < r + 3) continue;
        g.globalAlpha = scene.starAlpha * s.a * (0.7 + 0.3 * Math.sin(t * 0.7 + s.s));
        g.fillRect(s.x, s.y, 1, 1);
        if (s.big) { g.globalAlpha *= 0.45; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
      }
      g.globalAlpha = 1;
    }
    drawMeteor(t);
    scene.clouds.forEach((c, i) => {
      const span = W + c.shape.w;
      g.drawImage(sprites[i], Math.floor((c.at * span + t * c.speed) % span) - c.shape.w, c.y);
    });
    g.drawImage(front, 0, 0);
    drawTrain(t);
    drawCrows(t);
    g.drawImage(scene.fence, 0, 0);
    drawPetals(t);
  }

  layout();
  // Les polices peuvent déplacer la place réservée à la lune.
  if (slot) document.fonts.ready.then(layout);
  let pending;
  addEventListener('resize', () => {
    clearTimeout(pending);
    // La barre d'adresse mobile fait varier la hauteur : on ignore ces petits écarts.
    pending = setTimeout(() => {
      if (Math.ceil(innerWidth / scale()) !== W || Math.abs(Math.ceil(innerHeight / px) - H) > 40) layout();
    }, 150);
  });
  addEventListener('pointermove', (e) => { pointer = { x: e.clientX / px, y: e.clientY / px }; }, { passive: true });
  setInterval(() => { if (!document.hidden && !paused && !calm.matches) frame(); }, 100);
  setInterval(() => { if (!document.hidden) repaint(); }, 60000);

  return {
    setHour(h) { forced = h; repaint(); },
    setPaused(v) { paused = v; frozenAt = 0; frame(); },
    hour: hourNow,
  };
}
