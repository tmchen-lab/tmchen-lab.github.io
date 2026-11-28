// Generates the colour art plates for the research themes in assets/art/.
// Run: node tools/art.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "assets", "art");
mkdirSync(out, { recursive: true });

const f = (n) => +n.toFixed(2);
const PLATE = "#090d1a";

// Film grain + vignette shared by all plates.
const grainDefs = (w, h, id = "g") => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <radialGradient id="glowA" cx="18%" cy="20%" r="60%"><stop offset="0" stop-color="#1f6f8b" stop-opacity=".45"/><stop offset="1" stop-color="#1f6f8b" stop-opacity="0"/></radialGradient>
  <radialGradient id="glowB" cx="85%" cy="85%" r="60%"><stop offset="0" stop-color="#7a2a6e" stop-opacity=".45"/><stop offset="1" stop-color="#7a2a6e" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx="50%" cy="48%" r="70%">
    <stop offset="55%" stop-color="${PLATE}" stop-opacity="0"/>
    <stop offset="100%" stop-color="${PLATE}" stop-opacity=".92"/>
  </radialGradient>`;
const finish = (w, h) =>
  `<rect width="${w}" height="${h}" fill="url(#vig)"/><rect width="${w}" height="${h}" fill="#fff" filter="url(#g)"/>`;
const svg = (w, h, title, body, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">
<title>${title}</title>
<defs>${grainDefs(w, h)}${defs}</defs>
<rect width="${w}" height="${h}" fill="${PLATE}"/><rect width="${w}" height="${h}" fill="url(#glowA)"/><rect width="${w}" height="${h}" fill="url(#glowB)"/>
${body}
${finish(w, h)}
</svg>\n`;

/* ---------- Plate: twisted hexagonal lattices (moiré) ---------- */
function moire() {
  const W = 800, H = 560, cx = W / 2, cy = H / 2, s = 15, L = 1000;
  const layer = (rot, op, col) => {
    let d = "";
    for (const base of [0, 60, 120]) {
      const a = ((base + rot) * Math.PI) / 180;
      const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
      for (let k = -40; k <= 40; k++) {
        const ox = cx + nx * k * s, oy = cy + ny * k * s;
        d += `M${f(ox - ux * L)} ${f(oy - uy * L)}L${f(ox + ux * L)} ${f(oy + uy * L)}`;
      }
    }
    return `<path d="${d}" stroke="${col}" stroke-width="1.1" stroke-opacity="${op}" fill="none"/>`;
  };
  return svg(W, H, "Two hexagonal lattices twisted by a small angle, forming a moiré pattern",
    `<g clip-path="url(#c)">${layer(0, 0.85, "#5fd4ea")}${layer(4.2, 0.85, "#ff6b9a")}</g>`,
    `<clipPath id="c"><rect width="${W}" height="${H}"/></clipPath>`);
}

// Colour ramp used across the plates: deep violet, coral, gold.
const RAMP = [[110, 92, 255], [255, 107, 138], [255, 196, 107]];
function mix(t) {
  const k = Math.min(RAMP.length - 2, Math.floor(t * (RAMP.length - 1))), u = t * (RAMP.length - 1) - k;
  const c = RAMP[k].map((v, i) => Math.round(v + (RAMP[k + 1][i] - v) * u));
  return `rgb(${c.join(",")})`;
}

/* ---------- Plate: corrugated sheet (patterned strain) ---------- */
function corrugation() {
  const W = 800, H = 560, N = 50;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ridge = (u) => { const p = u - Math.floor(u); return ss(0.04, 0.24, p) - ss(0.5, 0.7, p); };
  let body = "";
  for (let i = 0; i < N; i++) {
    const depth = i / (N - 1);
    const base = 78 + i * 9.4;
    const A = 22 + 20 * depth;
    let d = "";
    for (let x = -10; x <= W + 10; x += 4) {
      const u = x * 0.0036 + i * 0.006 + 0.1;
      const y = base - A * ridge(u) + Math.sin(x * 0.01 + i * 0.3) * 1.2;
      d += (x === -10 ? "M" : "L") + f(x) + " " + f(y);
    }
    const op = (0.45 + 0.55 * depth).toFixed(2);
    const col = mix(depth);
    body += `<path d="${d}L${W + 10} ${H + 10}L-10 ${H + 10}Z" fill="${PLATE}" stroke="${col}" stroke-width=".9" stroke-opacity="${op}"/>`;
  }
  return svg(W, H, "A sheet folded into periodic ridges, drawn as contour lines", body);
}

/* ---------- Plate: zigzag Wigner chain ---------- */
function zigzag() {
  const W = 800, H = 560, cy = 280;
  const spread = (x) => 0.55 + 0.9 * (x / W);
  let body = "";
  for (let k = 1; k <= 14; k++) {
    for (const sgn of [-1, 1]) {
      let d = "";
      for (let x = 0; x <= W; x += 8) {
        const y = cy + sgn * Math.sqrt(k) * 22 * spread(x);
        d += (x === 0 ? "M" : "L") + f(x) + " " + f(y);
      }
      body += `<path d="${d}" fill="none" stroke="#5fd4ea" stroke-width=".8" stroke-opacity="${(0.55 - k * 0.03).toFixed(3)}"/>`;
    }
  }
  const amp = (x) => 30 * (0.5 + 0.5 * Math.tanh((x - 430) / 70));
  let halos = "", cores = "";
  for (let j = 0; j < 23; j++) {
    const x = 46 + j * 32.5;
    const y = cy + (j % 2 ? 1 : -1) * amp(x);
    halos += `<circle cx="${f(x)}" cy="${f(y)}" r="13"/>`;
    cores += `<circle cx="${f(x)}" cy="${f(y)}" r="3.1"/>`;
  }
  body += `<g fill="#ff7a6b" opacity=".75" filter="url(#blur)">${halos}</g><g fill="#ffe3b0">${cores}</g>`;
  return svg(W, H, "Electrons in a quantum wire rearranging from a single line into a zigzag", body,
    `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>`);
}

/* ---------- Plate: precessing spin, as a chronophotograph ---------- */
function spin() {
  // Long exposure: the spin vector is recorded at many instants along its path,
  // so the stems sweep out a twisted ribbon (a helicoid) around the travel axis.
  const W = 800, H = 560, cy = 284, L = 118;
  const n = 150, x0 = 64, x1 = 736;
  let stems = "", tipsBack = "", tipsFront = "";
  const tip = (j) => {
    const x = x0 + ((x1 - x0) * j) / (n - 1);
    const phi = j * 0.072;
    return { x, phi, tx: x + L * Math.sin(phi) * 0.24, ty: cy - L * Math.cos(phi), z: Math.sin(phi) };
  };
  for (let j = 0; j < n; j++) {
    const { x, tx, ty, z } = tip(j);
    const op = (0.1 + 0.42 * (0.5 + 0.5 * z)).toFixed(3);
    stems += `<path d="M${f(x)} ${cy}L${f(tx)} ${f(ty)}" stroke="${mix(j / (n - 1))}" stroke-opacity="${(+op * 1.5).toFixed(3)}" stroke-width=".8"/>`;
  }
  // Tip trace split by depth so the near half reads brighter than the far half.
  for (let j = 1; j < n; j++) {
    const a = tip(j - 1), b = tip(j);
    const seg = `M${f(a.tx)} ${f(a.ty)}L${f(b.tx)} ${f(b.ty)}`;
    if (b.z >= 0) tipsFront += seg; else tipsBack += seg;
  }
  const last = tip(n - 1);
  const ang = Math.atan2(last.ty - cy, last.tx - last.x), hl = 13, hw = 5;
  const bx = last.tx - hl * Math.cos(ang), by = last.ty - hl * Math.sin(ang);
  const px = -Math.sin(ang) * hw, py = Math.cos(ang) * hw;
  const body = `<path d="M30 ${cy}H770" stroke="#5fd4ea" stroke-opacity=".45" stroke-width=".8"/>
${stems}
<path d="${tipsBack}" fill="none" stroke="#e7e8ea" stroke-opacity=".28" stroke-width="1"/>
<path d="${tipsFront}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.4"/>
<path d="M${f(last.x)} ${cy}L${f(bx)} ${f(by)}" stroke="#fff" stroke-width="1.8"/>
<path d="M${f(last.tx)} ${f(last.ty)}L${f(bx + px)} ${f(by + py)}L${f(bx - px)} ${f(by - py)}Z" fill="#fff"/>`;
  return svg(W, H, "A spin precessing as it travels along a channel, recorded as a long exposure", body);
}

/* ---------- Plate: a qubit's state on the Bloch sphere ---------- */
function bloch() {
  // A Rabi drive: the state vector spirals from the north pole to the south pole,
  // drawn as a glowing trace over a wireframe sphere.
  const W = 800, H = 560, cx = 400, cy = 284, R = 205, tilt = 0.32;
  const P = (x, y, z) => ({ x: cx + x * R, y: cy - (z * Math.cos(tilt) - y * Math.sin(tilt)) * R, d: y * Math.cos(tilt) + z * Math.sin(tilt) });
  let wire = "";
  const ring = (fn, op) => {
    let d = "";
    for (let i = 0; i <= 120; i++) { const p = fn((i / 120) * 2 * Math.PI); d += (i ? "L" : "M") + f(p.x) + " " + f(p.y); }
    wire += `<path d="${d}" fill="none" stroke="#5fd4ea" stroke-width=".9" stroke-opacity="${op}"/>`;
  };
  for (const lat of [-60, -30, 0, 30, 60]) {
    const z = Math.sin((lat * Math.PI) / 180), r = Math.cos((lat * Math.PI) / 180);
    ring((t) => P(r * Math.cos(t), r * Math.sin(t), z), lat === 0 ? 0.6 : 0.28);
  }
  for (const lon of [0, 45, 90, 135]) {
    const a = (lon * Math.PI) / 180;
    ring((t) => P(Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)), 0.22);
  }
  const n = P(0, 0, 1.18), s2 = P(0, 0, -1.18);
  wire += `<path d="M${f(n.x)} ${f(n.y)}L${f(s2.x)} ${f(s2.y)}" stroke="#e7e8ea" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="3 5"/>`;
  let trace = "";
  const N = 420, turns = 7;
  let prev = null;
  for (let i = 0; i <= N; i++) {
    const u = i / N, th = Math.PI * u, ph = 2 * Math.PI * turns * u;
    const p = P(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th));
    if (prev) {
      const op = (0.25 + 0.7 * (0.5 + 0.5 * p.d)).toFixed(3);
      trace += `<path d="M${f(prev.x)} ${f(prev.y)}L${f(p.x)} ${f(p.y)}" stroke="${mix(u)}" stroke-opacity="${op}" stroke-width="${(1 + 1.2 * (0.5 + 0.5 * p.d)).toFixed(2)}"/>`;
    }
    prev = p;
  }
  const top = P(0, 0, 1), bot = P(0, 0, -1);
  const body = `${wire}<g stroke-linecap="round">${trace}</g>
<g filter="url(#blur)"><circle cx="${f(top.x)}" cy="${f(top.y)}" r="14" fill="#6e5cff" opacity=".8"/><circle cx="${f(bot.x)}" cy="${f(bot.y)}" r="14" fill="#ffc46b" opacity=".8"/></g>
<circle cx="${f(top.x)}" cy="${f(top.y)}" r="4" fill="#fff"/><circle cx="${f(bot.x)}" cy="${f(bot.y)}" r="4" fill="#fff"/>`;
  return svg(W, H, "A qubit state spiralling from one pole of the Bloch sphere to the other", body,
    `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>`);
}

/* ---------- Plate: a quantum memory as an ellipsoid inside the Bloch sphere ---------- */
function ellipsoid() {
  // A channel maps the Bloch sphere onto an ellipsoid inside it: the more it shrinks,
  // the less quantum information survives. Wireframe sphere, glowing coloured ellipsoid.
  const W = 800, H = 560, cx = 400, cy = 284, R = 205, tilt = 0.32;
  const P = (x, y, z) => ({ x: cx + x * R, y: cy - (z * Math.cos(tilt) - y * Math.sin(tilt)) * R, d: y * Math.cos(tilt) + z * Math.sin(tilt) });
  const ring = (fn, stroke, op, w = 0.9, n = 120) => {
    let d = "";
    for (let i = 0; i <= n; i++) { const q = fn((i / n) * 2 * Math.PI); d += (i ? "L" : "M") + f(q.x) + " " + f(q.y); }
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-opacity="${op}"/>`;
  };
  let sphere = "";
  for (const lat of [-60, -30, 0, 30, 60]) {
    const z = Math.sin((lat * Math.PI) / 180), r = Math.cos((lat * Math.PI) / 180);
    sphere += ring((t) => P(r * Math.cos(t), r * Math.sin(t), z), "#5fd4ea", lat === 0 ? 0.5 : 0.22);
  }
  for (const lon of [0, 45, 90, 135]) {
    const a = (lon * Math.PI) / 180;
    sphere += ring((t) => P(Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)), "#5fd4ea", 0.18);
  }
  const ax = [P(-1.15, 0, 0), P(1.15, 0, 0), P(0, -1.15, 0), P(0, 1.15, 0), P(0, 0, -1.15), P(0, 0, 1.15)];
  let axes = "";
  for (let i = 0; i < 6; i += 2) axes += `<path d="M${f(ax[i].x)} ${f(ax[i].y)}L${f(ax[i + 1].x)} ${f(ax[i + 1].y)}" stroke="#e7e8ea" stroke-opacity=".3" stroke-width=".8" stroke-dasharray="3 5"/>`;
  // Ellipsoid: semi-axes a, b, c, tipped about two axes and nudged off-centre.
  const a = 0.74, b = 0.56, c = 0.5, r1 = 0.5, r2 = -0.35, off = [0.06, 0, 0.1];
  const E = (u, v) => {
    let x = a * Math.cos(v) * Math.cos(u), y = b * Math.cos(v) * Math.sin(u), z = c * Math.sin(v);
    [y, z] = [y * Math.cos(r1) - z * Math.sin(r1), y * Math.sin(r1) + z * Math.cos(r1)];
    [x, z] = [x * Math.cos(r2) - z * Math.sin(r2), x * Math.sin(r2) + z * Math.cos(r2)];
    return P(x + off[0], y + off[1], z + off[2]);
  };
  let shell = "";
  const nLat = 11, nLon = 16;
  for (let i = 1; i < nLat; i++) { const v = -Math.PI / 2 + (Math.PI * i) / nLat; shell += ring((u) => E(u, v), mix(i / nLat), 0.75, 1.1); }
  for (let j = 0; j < nLon; j++) { const u = (Math.PI * j) / nLon; shell += ring((v) => E(u, v), mix(0.5 + 0.5 * Math.cos(u)), 0.45, 0.9); }
  const o = P(off[0], off[1], off[2]);
  const body = `<g filter="url(#blur)"><ellipse cx="${f(o.x)}" cy="${f(o.y)}" rx="${f(R * 0.72)}" ry="${f(R * 0.42)}" transform="rotate(-14 ${f(o.x)} ${f(o.y)})" fill="#ff6b8a" opacity=".22"/></g>
${sphere}${axes}<g stroke-linecap="round">${shell}</g>
<circle cx="${f(o.x)}" cy="${f(o.y)}" r="3.5" fill="#fff"/>`;
  return svg(W, H, "A quantum memory pictured as an ellipsoid inside the Bloch sphere", body,
    `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>`);
}

const files = { "moire.svg": moire(), "corrugation.svg": corrugation(), "zigzag.svg": zigzag(), "spin.svg": spin(), "bloch.svg": bloch(), "ellipsoid.svg": ellipsoid() };
for (const [name, body] of Object.entries(files)) {
  writeFileSync(join(out, name), body);
  console.log(name, (body.length / 1024).toFixed(1) + " KB");
}
