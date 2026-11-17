// The gift: on a first visit the landing page arrives wrapped in Robe paper (plum, printed like gift wrap
// with rows of the site's doodles and rows of "unwrap me" in gold script), and you tear your way in.
// The paper is a flat sheet, like a paper cut-out: a fine grid (~9,000 particles) joined by springs (Verlet), stretched
// taut between the tape at its edges, so a tear gapes open by itself while untouched paper stays flat.
// Press and drag across it (a click or tap alone does nothing) and a thick, ragged band of paper tears out along your path, breaking off in chunks
// that fall away; flaps near a
// tear hang down; pieces torn right off fall away; a flap that folds over shows the paper's cream back.
// Torn edges show the paper's white core: a ragged fibrous fringe, its width varying along the tear.
// Once enough is torn, the tape lets go from the top down and the wrap drops off the page. Drawn flat in
// WebGL (no light or perspective), with a flat drop shadow under anything that's moved. "Open it for me"
// rips it for you in one sweep, bottom left to top right. The hero rises behind the paper from the first tear (motion.js listens for
// "robe:gift-tearing" and "robe:gift-opened"). Opened once, it stays opened (robeGiftOpened); ?gift shows it again.

(function () {
  "use strict";
  const root = document.documentElement;
  if (!root.classList.contains("gift-pending")) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const PLUM = "#3D1A5B", PLUM2 = "#5B2A86", BLUSH = "#FF8FB8", BLUSH_D = "#D9578F", GOLD = "#F2C46B", CREAM = "#FFF7EC";

  const wrap = document.createElement("div");
  wrap.className = "gift";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-labelledby", "gift-title");
  wrap.innerHTML = `<h2 id="gift-title" class="gift-sr">A gift from Robe. Tear the paper to open it.</h2>
    <canvas class="gift-paper" aria-hidden="true"></canvas>
    <button class="gift-open" type="button">Open it for me</button>`;
  document.body.prepend(wrap);
  let canvas = wrap.querySelector(".gift-paper");
  // ---------- drawing the paper ----------
  const ICONS = {
    hanger: new Path2D("M0 -9 C0 -14 7 -14 7 -9 C7 -6 3 -5 0 -3 L-13 6 H13 Z"),
    dress: new Path2D("M-5 -13 H5 L7 -7 L4 -5 L11 12 H-11 L-4 -5 L-7 -7 Z"),
    heart: new Path2D("M0 9 C-11 2 -11 -8 -5 -9 C-2 -10 0 -7 0 -5 C0 -7 2 -10 5 -9 C11 -8 11 2 0 9 Z"),
    spark: new Path2D("M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z"),
    tag: new Path2D("M-10 -6 H6 L11 0 L6 6 H-10 Z M-6 0 A1.6 1.6 0 1 0 -5.99 0"),
  };
  const fontH = () => getComputedStyle(root).getPropertyValue("--font-heading").trim() || "serif";
  const fontB = () => getComputedStyle(root).getPropertyValue("--font-body").trim() || "sans-serif";

  function drawPaper(c, W, H, k) {
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalCompositeOperation = "source-over";
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, PLUM2); g.addColorStop(0.55, PLUM); g.addColorStop(1, "#2E1247");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // soft folds in the paper
    for (let i = -2; i < 7; i++) {
      const x = (i / 5) * W;
      const f = c.createLinearGradient(x, 0, x + W * 0.18, H * 0.3);
      f.addColorStop(0, "rgba(255,255,255,0)"); f.addColorStop(0.5, "rgba(255,255,255,0.045)"); f.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = f; c.fillRect(0, 0, W, H);
    }
    // printed like real gift wrap: rows of the site's doodles, and between them rows of "unwrap me" in gold script
    const s = Math.max(64, Math.min(W, H) / 8);
    const names = ["dress", "spark", "hanger", "heart", "R", "tag"];
    const foil = (x0, x1) => { const fg = c.createLinearGradient(x0, 0, x1, 0); fg.addColorStop(0, "#E9B95A"); fg.addColorStop(0.5, "#FFE3A0"); fg.addColorStop(1, "#D9A44A"); return fg; };
    let n = 0;
    for (let y = s * 0.45, row = 0; y < H + s; y += s * 0.62, row++) {
      if (row % 2) {
        c.save();
        c.font = `italic 600 ${Math.round(s * 0.24)}px ${fontH()}`; c.textAlign = "center"; c.textBaseline = "middle";
        for (let x = (row % 4 === 1 ? 0 : s * 1.1) + s * 0.4, j = 0; x < W + s * 2; x += s * 2.2, j++) {
          c.save(); c.translate(x, y); c.rotate(-0.06);
          c.globalAlpha = 0.78; c.fillStyle = foil(-s * 0.6, s * 0.6);
          c.fillText("unwrap me", 0, 0);
          c.globalAlpha = 0.5; c.fillStyle = BLUSH; c.fill(new Path2D(`M${s * 1.05} -4 q1 3 4 4 q-3 1 -4 4 q-1 -3 -4 -4 q3 -1 4 -4 Z`));
          c.restore();
        }
        c.restore();
        continue;
      }
      for (let x = (row % 4 === 2 ? s * 0.5 : 0) + s * 0.25; x < W + s; x += s) {
        const name = names[n++ % names.length], kk = s / 84;
        c.save(); c.translate(x, y); c.rotate(((n * 37) % 30 - 15) * Math.PI / 180); c.scale(kk, kk);
        const col = n % 2 ? BLUSH : GOLD;
        c.globalAlpha = 0.5; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.2; c.lineJoin = "round"; c.lineCap = "round";
        if (name === "R") { c.font = `700 26px ${fontH()}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("R", 0, 1); }
        else if (name === "spark" || name === "heart") c.fill(ICONS[name]);
        else c.stroke(ICONS[name]);
        c.restore();
      }
    }
    c.globalAlpha = 1;
    // a little paper tooth
    c.globalAlpha = 0.05; c.fillStyle = "#FFFFFF";
    for (let i = 0; i < (W * H) / 260; i++) c.fillRect(Math.random() * W, Math.random() * H, 1, 1);
    c.globalAlpha = 1;
  }



  let opened = false, started = false, W = 0, H = 0;
  const done = () => {
    try { localStorage.setItem("robeGiftOpened", new Date().toISOString()); } catch (e) {}
    root.classList.remove("gift-pending");
    document.querySelectorAll("[data-gift-inert]").forEach((el) => { el.inert = false; el.removeAttribute("data-gift-inert"); });
    wrap.remove();
    window.dispatchEvent(new Event("robe:gift-opened"));
  };
  const firstTear = () => {
    if (started) return;
    started = true; wrap.classList.add("tearing");
    window.dispatchEvent(new Event("robe:gift-tearing"));
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  };
  function confetti(x, y) {
    if (still) return;
    const box = document.createElement("div");
    box.className = "gift-confetti"; box.style.left = `${x}px`; box.style.top = `${y}px`;
    const colours = ["#5B2A86", BLUSH, "#E0629A", GOLD, CREAM, "#C9A8F0"];  // Robe's plum, blush, rose, gold, cream, lilac
    for (let i = 0; i < 44; i++) {
      const c = document.createElement("i"), a = (i / 44) * Math.PI * 2 + Math.random() * 0.2, d = 150 + Math.random() * Math.max(W, H) * 0.38;
      c.style.cssText = `--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * 0.75 - 80).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;background:${colours[i % colours.length]};animation-delay:${(Math.random() * 0.15).toFixed(2)}s;${i % 3 ? "" : "border-radius:50%;"}`;
      box.appendChild(c);
    }
    wrap.appendChild(box);
  }

  // ---------- without WebGL, or with Reduce Motion: the wrap simply lifts away when touched ----------
  function simple() {
    const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh;
    const c2 = canvas.getContext("2d");
    const size = () => { const k = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * k; canvas.height = H * k; drawPaper(c2, W, H, k); };
    size(); window.addEventListener("resize", size);
    const go = () => {
      if (opened) return; opened = true; firstTear();
      wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" }).onfinish = done;
    };
    let from = null;
    canvas.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; });
    canvas.addEventListener("pointermove", (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 24) { from = null; go(); } });
    canvas.addEventListener("pointerup", () => { from = null; });
    return go;
  }

  // ---------- the sheet ----------
  function sheet(gl) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
    const tk = Math.min(dpr, maxT / Math.max(W, H), 2);
    const art = document.createElement("canvas");
    art.width = Math.round(W * tk); art.height = Math.round(H * tk);
    drawPaper(art.getContext("2d"), W, H, tk);

    // particles on a slightly jittered grid (so tears wander like real paper), springs between them
    const S = Math.max(9, Math.min(14, Math.sqrt((W * H) / 9000)));  // ~9,000 points, however big the screen
    const C = Math.ceil(W / S) + 1, R = Math.ceil(H / S) + 1, N = C * R;
    const dx = W / (C - 1), dy = H / (R - 1);
    const pos = new Float32Array(N * 2), prev = new Float32Array(N * 2), rest = new Float32Array(N * 2), uv = new Float32Array(N * 2);
    const pinned = new Uint8Array(N), dead = new Uint8Array(N);
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const n = j * C + i, edge = i === 0 || j === 0 || i === C - 1 || j === R - 1;
      pos[n * 2] = i * dx + (edge ? 0 : (Math.random() - 0.5) * dx * 0.7);
      pos[n * 2 + 1] = j * dy + (edge ? 0 : (Math.random() - 0.5) * dy * 0.7);
      pinned[n] = edge ? 1 : 0;
    }
    const ca = [], cb = [], tris = [], right = [], down = [];
    const link = (a, b) => { ca.push(a); cb.push(b); return ca.length - 1; };
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const n = j * C + i;
      if (i < C - 1) right[n] = link(n, n + 1);
      if (j < R - 1) down[n] = link(n, n + C);
    }
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
      const a = j * C + i, b = a + 1, c = a + C, d = c + 1;
      if ((i + j) % 2) { const g = link(a, d); tris.push([a, b, d, right[a], down[b], g], [a, d, c, g, right[c], down[a]]); }
      else { const g = link(b, c); tris.push([a, b, c, right[a], g, down[a]], [b, d, c, down[b], right[c], g]); }
    }
    const M = ca.length, T = tris.length;
    const A = Int32Array.from(ca), B = Int32Array.from(cb), L = new Float32Array(M), alive = new Uint8Array(M).fill(1);
    // bending: across each pair of neighbouring springs in a line, so the paper can't crumple up
    const bA = [], bB = [], bS1 = [], bS2 = [];
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const n = j * C + i;
      if (i < C - 2) { bA.push(n); bB.push(n + 2); bS1.push(right[n]); bS2.push(right[n + 1]); }
      if (j < R - 2) { bA.push(n); bB.push(n + 2 * C); bS1.push(down[n]); bS2.push(down[n + C]); }
    }
    const NB = bA.length, BL = new Float32Array(NB);
    // taut: every spring a little short, so cuts gape open and untouched paper's pulls balance
    const TENSION = 0.9;
    for (let k = 0; k < M; k++) L[k] = Math.hypot(pos[B[k] * 2] - pos[A[k] * 2], pos[B[k] * 2 + 1] - pos[A[k] * 2 + 1]) * TENSION;
    for (let it = 0; it < 160; it++) for (let k = 0; k < M; k++) {
      const a = A[k], b = B[k], ex = pos[b * 2] - pos[a * 2], ey = pos[b * 2 + 1] - pos[a * 2 + 1], d = Math.hypot(ex, ey) || 1e-6;
      const wa = pinned[a] ? 0 : 1, wb = pinned[b] ? 0 : 1, w = wa + wb;
      if (!w) continue;
      const q = (d - L[k]) / d / w;
      pos[a * 2] += ex * q * wa; pos[a * 2 + 1] += ey * q * wa; pos[b * 2] -= ex * q * wb; pos[b * 2 + 1] -= ey * q * wb;
    }
    for (let n = 0; n < N * 2; n++) { prev[n] = rest[n] = pos[n]; }
    for (let n = 0; n < N; n++) { uv[n * 2] = pos[n * 2] / W; uv[n * 2 + 1] = pos[n * 2 + 1] / H; }
    for (let q = 0; q < NB; q++) BL[q] = Math.hypot(pos[bB[q] * 2] - pos[bA[q] * 2], pos[bB[q] * 2 + 1] - pos[bA[q] * 2 + 1]);
    // which triangles meet at each spring, and the springs at each particle
    const ct = new Int32Array(M * 2).fill(-1);
    tris.forEach((t, ti) => { for (const k of [t[3], t[4], t[5]]) ct[k * 2 + (ct[k * 2] < 0 ? 0 : 1)] = ti; });
    const deg = new Int32Array(N + 1);
    for (let k = 0; k < M; k++) { deg[A[k] + 1]++; deg[B[k] + 1]++; }
    for (let n = 0; n < N; n++) deg[n + 1] += deg[n];
    const adj = new Int32Array(M * 2), fill = deg.slice(0, N);
    for (let k = 0; k < M; k++) { adj[fill[A[k]]++] = k; adj[fill[B[k]]++] = k; }

    // ---------- topology: what's still taped on, and how near each particle is to a tear ----------
    const attached = new Uint8Array(N), near = new Float32Array(N), triAlive = new Uint8Array(T);
    let rims = [], dirty = true;
    const triCount = new Uint8Array(N);
    const live = () => { for (let t = 0; t < T; t++) { const q = tris[t]; triAlive[t] = alive[q[3]] && alive[q[4]] && alive[q[5]] && !dead[q[0]] && !dead[q[1]] && !dead[q[2]] ? 1 : 0; } };
    function topology() {
      dirty = false;
      live();
      // no splinters: a point of paper held on by a single triangle at its tip breaks off (smooth edges never qualify)
      for (let pass = 0; pass < 2; pass++) {
        triCount.fill(0);
        for (let t = 0; t < T; t++) if (triAlive[t]) { triCount[tris[t][0]]++; triCount[tris[t][1]]++; triCount[tris[t][2]]++; }
        let changed = false;
        for (let t = 0; t < T; t++) {
          if (!triAlive[t]) continue;
          const q = tris[t];
          for (let v = 0; v < 3; v++) {
            const n = q[v];
            if (triCount[n] !== 1 || pinned[n]) continue;
            const s1 = v === 0 ? q[3] : v === 1 ? q[3] : q[4], s2 = v === 0 ? q[5] : v === 1 ? q[4] : q[5];
            alive[s1] = 0; alive[s2] = 0; changed = true;
            let any = false;
            for (let e = deg[n]; e < deg[n + 1]; e++) if (alive[adj[e]]) { any = true; break; }
            if (!any) dead[n] = 1;
            break;
          }
        }
        if (!changed) break;
        live();
      }
      // no crumbs: scraps of only a few triangles, cut off from the rest, flutter away (aren't drawn)
      const comp = new Int32Array(T).fill(-1), stack = [];
      for (let t0 = 0; t0 < T; t0++) {
        if (!triAlive[t0] || comp[t0] >= 0) continue;
        const members = []; stack.push(t0); comp[t0] = t0;
        while (stack.length) {
          const t = stack.pop(); members.push(t);
          for (const k of [tris[t][3], tris[t][4], tris[t][5]]) {
            if (!alive[k]) continue;
            const o = ct[k * 2] === t ? ct[k * 2 + 1] : ct[k * 2];
            if (o >= 0 && triAlive[o] && comp[o] < 0) { comp[o] = t0; stack.push(o); }
          }
        }
        if (members.length < 8) for (const t of members) { const q = tris[t]; alive[q[3]] = alive[q[4]] = alive[q[5]] = 0; triAlive[t] = 0; }
      }
      rims = [];
      for (let k = 0; k < M; k++) {
        if (!alive[k] || (pinned[A[k]] && pinned[B[k]])) continue;
        const t0 = ct[k * 2], t1 = ct[k * 2 + 1];
        if ((t0 >= 0 && triAlive[t0] ? 1 : 0) + (t1 >= 0 && triAlive[t1] ? 1 : 0) === 1) rims.push(k);
      }
      attached.fill(0);
      const queue = new Int32Array(N); let h = 0, tl = 0;
      for (let n = 0; n < N; n++) if (pinned[n] && !dead[n]) { attached[n] = 1; queue[tl++] = n; }
      while (h < tl) { const n = queue[h++]; for (let e = deg[n]; e < deg[n + 1]; e++) { const k = adj[e]; if (!alive[k]) continue; const m = A[k] === n ? B[k] : A[k]; if (!attached[m] && !dead[m]) { attached[m] = 1; queue[tl++] = m; } } }
      const dist = new Int8Array(N).fill(99); h = tl = 0;
      for (const k of rims) for (const n of [A[k], B[k]]) if (dist[n] !== 0) { dist[n] = 0; queue[tl++] = n; }
      while (h < tl) { const n = queue[h++]; if (dist[n] >= 7) continue; for (let e = deg[n]; e < deg[n + 1]; e++) { const k = adj[e]; if (!alive[k]) continue; const m = A[k] === n ? B[k] : A[k]; if (dist[m] > dist[n] + 1) { dist[m] = dist[n] + 1; queue[tl++] = m; } } }
      for (let n = 0; n < N; n++) near[n] = attached[n] ? Math.max(0, 1 - dist[n] / 7) : 1;
    }

    // ---------- physics, flat ----------
    let grab = -1, grabT = [0, 0], released = false, releaseAt = 0, gone = 0, clock = 0, pinFree = null, pinch = [];
    const G = 2300, ITER = N > 12000 ? 5 : 6;
    const held = (n) => pinned[n] && (!released || clock - releaseAt < pinFree[n]);
    function pull() {
      for (const [n, w, ox, oy] of pinch) {
        if (dead[n]) continue;
        const tx = grabT[0] + ox * 0.75, ty = grabT[1] + oy * 0.75;
        pos[n * 2] += (tx - pos[n * 2]) * 0.55 * w; pos[n * 2 + 1] += (ty - pos[n * 2 + 1]) * 0.55 * w;
      }
    }
    function step(dt) {
      clock += dt;
      const g = G * dt * dt;
      for (let n = 0; n < N; n++) {
        if (dead[n] || held(n)) continue;
        const i2 = n * 2, x = pos[i2], y = pos[i2 + 1];
        const loose = released || !attached[n], f = loose ? 1 : near[n];
        const damp = loose ? 0.99 : f > 0 ? 0.985 : 0.95;
        let vx = (x - prev[i2]) * damp, vy = (y - prev[i2 + 1]) * damp;
        prev[i2] = x; prev[i2 + 1] = y;
        // gravity: full on paper torn loose, a little droop near a tear; loose paper sways as it falls
        vy += g * (loose ? 0.85 : 0.22 * f);
        if (loose) vx += Math.sin(clock * 5 + n * 0.37) * 0.05;
        pos[i2] = x + vx; pos[i2 + 1] = y + vy;
      }
      if (grab >= 0) pull();
      for (let it = 0; it < ITER; it++) {
        for (let k = 0; k < M; k++) {
          if (!alive[k]) continue;
          const a = A[k], b = B[k];
          if (dead[a] || dead[b]) continue;
          const ex = pos[b * 2] - pos[a * 2], ey = pos[b * 2 + 1] - pos[a * 2 + 1], d = Math.sqrt(ex * ex + ey * ey) || 1e-6;
          // stretched too far, it rips; at a tear's tip (where the stress gathers) it rips sooner
          const limit = (near[a] > 0.85 || near[b] > 0.85) && !released ? 1.75 : 2.2;
          if (d > L[k] * limit && !(pinned[a] && pinned[b])) { alive[k] = 0; dirty = true; firstTear(); continue; }
          const wa = held(a) ? 0 : 1, wb = held(b) ? 0 : 1, w = wa + wb;
          if (!w) continue;
          const s = (d - L[k]) / d / w;
          pos[a * 2] += ex * s * wa; pos[a * 2 + 1] += ey * s * wa; pos[b * 2] -= ex * s * wb; pos[b * 2 + 1] -= ey * s * wb;
        }
        for (let q = 0; q < NB; q++) {
          if (!alive[bS1[q]] || !alive[bS2[q]]) continue;
          const a = bA[q], b = bB[q];
          if (dead[a] || dead[b]) continue;
          const ex = pos[b * 2] - pos[a * 2], ey = pos[b * 2 + 1] - pos[a * 2 + 1], d = Math.sqrt(ex * ex + ey * ey) || 1e-6;
          if (d >= BL[q]) continue;  // it only pushes back against crumpling
          const wa = held(a) ? 0 : 1, wb = held(b) ? 0 : 1, w = wa + wb;
          if (!w) continue;
          const s = 0.28 * (d - BL[q]) / d / w;
          pos[a * 2] += ex * s * wa; pos[a * 2 + 1] += ey * s * wa; pos[b * 2] -= ex * s * wb; pos[b * 2 + 1] -= ey * s * wb;
        }
        if (grab >= 0) pull();
      }
      for (let n = 0; n < N; n++) if (!dead[n] && pos[n * 2 + 1] > H + 220 && (!attached[n] || released)) { dead[n] = 1; dirty = true; gone++; }
    }

    // ---------- tearing along the pointer's path ----------
    function crosses(ax, ay, bx, by, cx, cy, ex, ey) {
      const d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d2 = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax);
      const d3 = (ex - cx) * (ay - cy) - (ey - cy) * (ax - cx), d4 = (ex - cx) * (by - cy) - (ey - cy) * (bx - cx);
      return d1 * d2 < 0 && d3 * d4 < 0;
    }
    let tornLength = 0;
    // the brush: paper within a ragged radius of your path tears out, in chunks that fall away
    const R0 = Math.max(16, Math.min(32, Math.min(W, H) * 0.036));
    const jit = new Float32Array(N).map(() => 0.82 + Math.random() * 0.36);
    let trail = [], along = 0, sinceChunk = 0;
    const radius = (sAt) => R0 * (0.82 + 0.16 * Math.sin(sAt * 0.07) + 0.12 * Math.sin(sAt * 0.21 + 1.7));
    function dseg(px, py, a, b) {
      const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * ex + (py - a[1]) * ey) / ((ex * ex + ey * ey) || 1)));
      return Math.hypot(px - a[0] - ex * t, py - a[1] - ey * t);
    }
    const inside = (n) => { const x = pos[n * 2], y = pos[n * 2 + 1]; for (const [a, b, r] of trail) if (dseg(x, y, a, b) < r * jit[n]) return true; return false; };
    function brush(p0, p1) {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      along += len;
      const r = radius(along);
      trail.push([p0, p1, r]); if (trail.length > 3) trail.shift();
      const pad = r * 1.6;
      const minx = Math.min(p0[0], p1[0]) - pad, maxx = Math.max(p0[0], p1[0]) + pad, miny = Math.min(p0[1], p1[1]) - pad, maxy = Math.max(p0[1], p1[1]) + pad;
      let any = false;
      for (let k = 0; k < M; k++) {
        if (!alive[k] || (pinned[A[k]] && pinned[B[k]])) continue;
        const a2 = A[k] * 2, b2 = B[k] * 2;
        if (Math.max(pos[a2], pos[b2]) < minx || Math.min(pos[a2], pos[b2]) > maxx || Math.max(pos[a2 + 1], pos[b2 + 1]) < miny || Math.min(pos[a2 + 1], pos[b2 + 1]) > maxy) continue;
        if (inside(A[k]) !== inside(B[k])) { alive[k] = 0; any = true; }  // the brush's ragged edge
      }
      // every so often a crosswise tear, so the band breaks off in chunks
      sinceChunk += len;
      if (sinceChunk > S * 2.8 && len > 0) {
        sinceChunk = 0;
        const ex = (p1[0] - p0[0]) / len, ey = (p1[1] - p0[1]) / len, q0 = [p1[0] + ey * r * 1.5, p1[1] - ex * r * 1.5], q1 = [p1[0] - ey * r * 1.5, p1[1] + ex * r * 1.5];
        for (let k = 0; k < M; k++) {
          if (!alive[k]) continue;
          const a2 = A[k] * 2, b2 = B[k] * 2;
          if (crosses(q0[0], q0[1], q1[0], q1[1], pos[a2], pos[a2 + 1], pos[b2], pos[b2 + 1])) { alive[k] = 0; any = true; }
        }
      }
      if (any) { dirty = true; firstTear(); tornLength += Math.max(len, 1) * 1.6; }
    }
    function cut(p0, p1) {
      let any = false;
      const minx = Math.min(p0[0], p1[0]) - S * 1.5, maxx = Math.max(p0[0], p1[0]) + S * 1.5, miny = Math.min(p0[1], p1[1]) - S * 1.5, maxy = Math.max(p0[1], p1[1]) + S * 1.5;
      for (let k = 0; k < M; k++) {
        if (!alive[k] || (pinned[A[k]] && pinned[B[k]])) continue;
        const a2 = A[k] * 2, b2 = B[k] * 2;
        if (Math.max(pos[a2], pos[b2]) < minx || Math.min(pos[a2], pos[b2]) > maxx || Math.max(pos[a2 + 1], pos[b2 + 1]) < miny || Math.min(pos[a2 + 1], pos[b2 + 1]) > maxy) continue;
        if (crosses(p0[0], p0[1], p1[0], p1[1], pos[a2], pos[a2 + 1], pos[b2], pos[b2 + 1])) { alive[k] = 0; any = true; }
      }
      if (any) { dirty = true; firstTear(); tornLength += Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); }
    }
    function pinchAt(p) {
      pinch = [];
      const r = S * 2.4;
      for (let n = 0; n < N; n++) {
        if (dead[n] || pinned[n]) continue;
        const ox = pos[n * 2] - p[0], oy = pos[n * 2 + 1] - p[1], d = Math.hypot(ox, oy);
        if (d < r) pinch.push([n, (1 - d / r) ** 1.5, ox, oy]);
      }
      grab = pinch.length ? 0 : -1;
    }

    // ---------- drawing, flat: a drop shadow under what's moved, the paper (cream where it's folded over), torn edges ----------
    const vs = `attribute vec2 aPos; attribute vec2 aUV; uniform vec2 uSize; uniform vec2 uOff; varying vec2 vUV;
      void main() { vec2 p = aPos + uOff; gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0); vUV = aUV; }`;
    const fs = `precision mediump float; uniform sampler2D uTex; uniform float uMode; varying vec2 vUV;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        if (uMode > 0.5 && uMode < 1.5) { gl_FragColor = vec4(vec3(0.07, 0.02, 0.1) * 0.2, 0.2); return; }
        if (uMode > 1.5) {
          // the torn edge: the paper's white core, ragged where it gave, fine fibres sticking out
          float u = vUV.x, v = vUV.y;
          float a1 = hash(vec2(floor(u * 3.0), 1.0)), b1 = hash(vec2(floor(u * 3.0) + 1.0, 1.0));
          float a2 = hash(vec2(floor(u * 9.0), 4.0)), b2 = hash(vec2(floor(u * 9.0) + 1.0, 4.0));
          float edge = 0.38 + 0.42 * mix(a1, b1, smoothstep(0.0, 1.0, fract(u * 3.0))) + 0.18 * mix(a2, b2, fract(u * 9.0));
          edge += step(0.86, hash(vec2(floor(u * 26.0), 7.0))) * 0.32 * (1.0 - fract(u * 26.0) * 0.6);   // fibres
          float a = 1.0 - smoothstep(edge - 0.1, edge + 0.02, v);
          vec3 col = mix(vec3(1.0, 0.988, 0.962), vec3(0.92, 0.89, 0.85), v * 0.7) * (0.96 + 0.04 * hash(gl_FragCoord.xy));
          gl_FragColor = vec4(col * a, a);
          return;
        }
        gl_FragColor = gl_FrontFacing ? vec4(texture2D(uTex, vUV).rgb, 1.0) : vec4(0.97, 0.93, 0.88, 1.0);
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const loc = { pos: gl.getAttribLocation(prog, "aPos"), uv: gl.getAttribLocation(prog, "aUV"), size: gl.getUniformLocation(prog, "uSize"),
      off: gl.getUniformLocation(prog, "uOff"), mode: gl.getUniformLocation(prog, "uMode"), tex: gl.getUniformLocation(prog, "uTex") };
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(loc.tex, 0);
    gl.uniform2f(loc.size, W, H);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.frontFace(gl.CW);  // the grid runs clockwise on screen (y down): its printed side faces us
    const posBuf = gl.createBuffer(), uvBuf = gl.createBuffer(), idxBuf = gl.createBuffer(), shBuf = gl.createBuffer(), rimBuf = gl.createBuffer(), rimUV = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    let idx = new Uint16Array(0), nIdx = 0;
    const moved = new Uint16Array(T * 3), rp = new Float32Array(M * 12), ruv = new Float32Array(M * 12);
    const attrib = (buf, l) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); };
    function draw() {
      if (dirty) {
        topology();
        // paper still taped on first, loose pieces on top of it
        const fixed = [], loose = [];
        for (let t = 0; t < T; t++) if (triAlive[t]) (attached[tris[t][0]] && !released ? fixed : loose).push(tris[t][0], tris[t][1], tris[t][2]);
        idx = new Uint16Array(fixed.concat(loose)); nIdx = idx.length;
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.DYNAMIC_DRAW);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      attrib(posBuf, loc.pos); attrib(uvBuf, loc.uv);
      // a flat drop shadow, under paper that's moved from where it lay
      let ns = 0;
      for (let q = 0; q < nIdx; q += 3) {
        const a = idx[q];
        if (Math.abs(pos[a * 2] - rest[a * 2]) + Math.abs(pos[a * 2 + 1] - rest[a * 2 + 1]) > 4) { moved[ns++] = idx[q]; moved[ns++] = idx[q + 1]; moved[ns++] = idx[q + 2]; }
      }
      if (ns) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, moved.subarray(0, ns), gl.DYNAMIC_DRAW);
        gl.uniform1f(loc.mode, 1); gl.uniform2f(loc.off, 5, 9); gl.drawElements(gl.TRIANGLES, ns, gl.UNSIGNED_SHORT, 0);
      }
      gl.uniform2f(loc.off, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniform1f(loc.mode, 0); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      // the torn edges: a white fringe from each edge out into the hole, its width varying particle by particle
      if (rims.length) {
        const wv = (n) => 1.5 + ((n * 2654435761) % 1000) / 1000 * 5.5;
        let q = 0;
        for (const k of rims) {
          const a = A[k], b = B[k], a2 = a * 2, b2 = b * 2;
          const t = triAlive[ct[k * 2]] ? tris[ct[k * 2]] : tris[ct[k * 2 + 1]];
          const c = t[0] !== a && t[0] !== b ? t[0] : t[1] !== a && t[1] !== b ? t[1] : t[2];
          const ex = pos[b2] - pos[a2], ey = pos[b2 + 1] - pos[a2 + 1], el = Math.hypot(ex, ey) || 1;
          let nx = -ey / el, ny = ex / el;
          const mx = (pos[a2] + pos[b2]) / 2, my = (pos[a2 + 1] + pos[b2 + 1]) / 2;
          if ((pos[c * 2] - mx) * nx + (pos[c * 2 + 1] - my) * ny > 0) { nx = -nx; ny = -ny; }  // out, towards the hole
          const wa = wv(a), wb = wv(b), ua = (rest[a2] + rest[a2 + 1]) * 0.3, ub = (rest[b2] + rest[b2 + 1]) * 0.3;
          const ia = [pos[a2] - nx * 0.6, pos[a2 + 1] - ny * 0.6], ib = [pos[b2] - nx * 0.6, pos[b2 + 1] - ny * 0.6];
          const oa = [pos[a2] + nx * wa, pos[a2 + 1] + ny * wa], ob = [pos[b2] + nx * wb, pos[b2 + 1] + ny * wb];
          const o = q * 12;
          rp.set([ia[0], ia[1], oa[0], oa[1], ob[0], ob[1], ia[0], ia[1], ob[0], ob[1], ib[0], ib[1]], o);
          ruv.set([ua, 0, ua, 1, ub, 1, ua, 0, ub, 1, ub, 0], o);
          q++;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, rimBuf); gl.bufferData(gl.ARRAY_BUFFER, rp.subarray(0, q * 12), gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, rimUV); gl.bufferData(gl.ARRAY_BUFFER, ruv.subarray(0, q * 12), gl.DYNAMIC_DRAW);
        attrib(rimBuf, loc.pos); attrib(rimUV, loc.uv);
        gl.uniform1f(loc.mode, 2); gl.drawArrays(gl.TRIANGLES, 0, q * 6);
      }
    }

    // ---------- how much of the page is showing: when enough is, the tape gives ----------
    function covered() {
      let area = 0;
      for (let t = 0; t < T; t++) {
        if (!triAlive[t]) continue;
        const [a, b, c] = tris[t];
        const ax = pos[a * 2], ay = pos[a * 2 + 1], bx = pos[b * 2], by = pos[b * 2 + 1], cx = pos[c * 2], cy = pos[c * 2 + 1];
        if (Math.max(ay, by, cy) < 0 || Math.min(ay, by, cy) > H) continue;
        area += Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
      }
      return area / (W * H);
    }
    function release() {
      if (released) return;
      released = true; releaseAt = clock; grab = -1; pinch = []; opened = true; dirty = true;
      wrap.classList.add("opening"); wrap.dataset.released = String(Math.round(performance.now()));
      // the paper slackens, and the tape lets go from the top down: it drops and slides off the page
      for (let k = 0; k < M; k++) { const a2 = A[k] * 2, b2 = B[k] * 2; L[k] = Math.hypot(pos[b2] - pos[a2], pos[b2 + 1] - pos[a2 + 1]); }
      pinFree = new Float32Array(N);
      for (let n = 0; n < N; n++) {
        pinFree[n] = pinned[n] ? 0.04 + (pos[n * 2 + 1] / H) * 0.4 + Math.random() * 0.04 : 0;
        prev[n * 2 + 1] -= 0.6 + Math.random() * 1.2;
        prev[n * 2] -= (pos[n * 2] - W / 2) * 0.002;
      }
      confetti(W / 2, H * 0.42);
      wrap.querySelector(".gift-hint")?.remove(); wrap.querySelector(".gift-open")?.remove();
    }

    // ---------- the loop ----------
    let lastT = 0, frame = 0, acc = 0;
    function loop(now) {
      const dt = 1 / 120;
      acc += lastT ? Math.min(0.05, (now - lastT) / 1000) : dt * 2; lastT = now;
      let n = 0;
      while (acc >= dt && n < 5) { step(dt); acc -= dt; n++; }
      if (n === 5) acc = 0;
      draw();
      if (!released && started && ++frame % 6 === 0 && (covered() < 0.66 || tornLength > (W + H) * 1.05)) release();
      if (released && (clock - releaseAt > 2.2 || gone > N * 0.97)) { done(); return; }
      requestAnimationFrame(loop);
    }

    // ---------- pointer: grab the paper and pull; it rips along your path ----------
    let last = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (released) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      last = [e.clientX, e.clientY]; trail = []; sinceChunk = 0; dragging = false;  // nothing tears until you drag
    });
    let tip = null, drift = 0;  // where the tear has got to: it meanders either side of your path
    const wander = (from, p) => {
      const ex = p[0] - from[0], ey = p[1] - from[1], el = Math.hypot(ex, ey) || 1;
      drift = drift * 0.75 + (Math.random() - 0.5) * S * 0.9;
      drift = Math.max(-S * 1.4, Math.min(S * 1.4, drift));
      return [p[0] - (ey / el) * drift, p[1] + (ex / el) * drift];
    };
    let dragging = false;
    canvas.addEventListener("pointermove", (e) => {
      if (!last || released) return;
      const p = [e.clientX, e.clientY];
      const d = Math.hypot(p[0] - last[0], p[1] - last[1]);
      if (!dragging) { if (d < 8) return; dragging = true; }  // a click (or a wobble) does nothing: it takes a drag
      if (d < 3) return;
      const t = wander(tip || last, p);
      brush(tip || last, t); tip = t; last = p;
    });
    const up = () => { last = null; tip = null; dragging = false; grab = -1; pinch = []; };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("lostpointercapture", up);

    // Open it for me: one sweeping rip from the bottom left corner up to the top right, then the tape gives
    function auto() {
      if (released) return;
      const paths = [[[W * 0.03, H * 0.97], [W * 0.34, H * 0.6], [W * 0.66, H * 0.42], [W * 0.97, H * 0.03]]];
      let k = 0;
      const one = () => {
        if (released) return;
        if (k >= paths.length) { setTimeout(release, 260); return; }
        const pts = paths[k++], t0 = performance.now();
        last = pts[0]; trail = []; sinceChunk = 0;
        const go = () => {
          const t = Math.min(1, (performance.now() - t0) / 680);
          const seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - seg;
          const p = t >= 1 ? pts[pts.length - 1] : [pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u, pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u];
          const w = wander(last, p); brush(last, w); last = w;
          if (t < 1) requestAnimationFrame(go); else { up(); setTimeout(one, 160); }
        };
        go();
      };
      one();
    }
    requestAnimationFrame(loop);
    return auto;
  }

  // ---------- go ----------
  let openIt = null;
  const ready = () => {
    let gl = null;
    if (!still) { try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true }); } catch (e) {} }
    try { openIt = gl ? sheet(gl) : simple(); } catch (err) { console.warn("gift: falling back", err); openIt = simple(); }
    root.classList.add("gift-ready");
    [...document.body.children].forEach((el) => { if (el !== wrap && !el.inert) { el.inert = true; el.setAttribute("data-gift-inert", ""); } });
    setTimeout(() => wrap.querySelector(".gift-open")?.focus({ preventScroll: true }), 300);
  };
  wrap.querySelector(".gift-open").addEventListener("click", () => openIt && openIt());
  wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); openIt && openIt(); } });
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`italic 600 30px ${fontH()}`), document.fonts.load(`700 26px ${fontH()}`)]) : Promise.resolve();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 900))]).then(() => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true }); else ready();
  });
})();
