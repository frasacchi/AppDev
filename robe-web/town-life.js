// Life in Robe Town (town.js mounts it on the town's stage): hand-inked animals over the painted
// town, after classic cel animation. A fox in a Robe-pink scarf sits on the snowdrift by Harrods,
// watching the pointer, blinking and flicking an ear, its tail swaying with follow-through; tap
// her and she leaps away from your touch (turning in the air if she must), lands in a puff of snow,
// trots a little way leaving paw prints, and sits again; never past the edge of what's on screen.
// Chase her all the way to the right-hand edge and she winks, trots off, and leaves a gift (voucher.js);
// a while later she comes back from the left. A robin hops along the title ribbon; birds cross the sky by day; snow and the last
// amber leaves drift through the scene. Everything is drawn in the town's own units, rests when
// the town is off screen or walking into a shop, and stands still with Reduce Motion.

(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Where everyone lives, in town units (the scene is 0..1470 x 0..1000, Harrods to Liberty).
  const FOX = { x: 44, y: 1004, scale: 1.12 };
  const RIBBON_TOP = 22, RIBBON_SPAN = [600, 724];

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- The fox, drawn facing the town; her origin is between her feet on the snow ----------
  const FOX_ART = `
  <ellipse class="lf-shadow" cx="-16" cy="1" rx="74" ry="8"/>
  <g class="fx-hop">
    <path class="fx-tail lf-fur lf-line"/>
    <path class="fx-tailtip lf-cream lf-line-thin"/>
    <g class="fx-body">
      <g class="fx-leg-far"><path class="lf-fur-shade lf-line" d="M6 -46 C7 -30 8 -14 8 -4 C8 1 18 1 19 -2 C19 -6 16 -8 15 -10 C15 -22 15 -36 17 -48 Z"/>
      <path class="lf-dark" d="M7.4 -18 C8 -10 8 -6 8 -4 C8 1 18 1 19 -2 C19 -6 16 -8 15 -10 L15 -18 Z"/></g>
      <path class="lf-fur lf-line" d="M-44 0 C-60 -2 -66 -30 -56 -50 C-48 -66 -30 -76 -14 -84 C-6 -90 2 -96 8 -100 L28 -98 C32 -84 34 -66 32 -50 C31 -36 28 -18 26 0 Z"/>
      <path class="lf-fur lf-line" d="M-52 -4 C-64 -22 -56 -52 -34 -56 C-14 -59 -4 -42 -6 -24 C-8 -9 -20 -1 -36 -1 C-42 -1 -48 -2 -52 -4 Z"/>
      <path class="lf-line-thin" d="M-40 -44 C-30 -48 -20 -46 -14 -38"/>
      <path class="fx-hind lf-dark lf-line-thin" d="M-34 0 C-38 -6 -24 -10 -12 -8 C-4 -7 -1 -1 -6 1 Z"/>
      <path class="lf-cream lf-line-thin" d="M8 -100 C18 -94 28 -82 31 -66 C32 -56 29 -48 25 -42 L21 -46 L19 -39 L15 -45 L12 -38 L9 -46 C5 -60 3 -80 5 -96 Z"/>
      <g class="fx-leg-near"><path class="lf-fur lf-line" d="M16 -48 C18 -30 20 -14 20 -4 C20 1 32 1 34 -2 C34 -6 30 -8 28 -10 C28 -22 28 -36 30 -52 Z"/>
      <path class="lf-dark" d="M19.4 -19 C20 -12 20 -6 20 -4 C20 1 32 1 34 -2 C34 -6 30 -8 28 -10 L28 -19 Z"/>
      <path class="lf-line-thin" d="M24 -2 v-3 M28 -2 v-3"/></g>
      <path class="lf-rim" d="M-54 -46 C-46 -62 -30 -74 -12 -84"/>
    </g>
    <g class="fx-head">
      <g class="fx-ear-far"><path class="lf-fur-shade lf-line" d="M2 -136 C-4 -150 -8 -164 -6 -174 C2 -170 12 -158 18 -146 Z"/><path class="lf-dark" d="M-6 -174 C-5 -168 -4 -166 -2 -164 C1 -168 2 -170 2 -171 C-1 -173 -4 -174 -6 -174 Z"/></g>
      <g class="fx-ear-near"><path class="lf-fur lf-line" d="M18 -144 C20 -158 24 -172 30 -180 C36 -170 40 -154 38 -138 Z"/><path class="lf-inner" d="M22 -146 C24 -158 27 -167 30 -173 C33 -165 35 -154 34 -142 Z"/><path class="lf-dark" d="M26.6 -175 C28 -178 29 -179 30 -180 C32 -177 33.5 -174.5 34.4 -172 C32 -173.2 29 -174.6 26.6 -175 Z"/><path class="lf-line-thin" d="M26 -150 l3 -6 M30 -148 l2 -7"/></g>
      <path class="lf-fur lf-line" d="M-6 -118 C-8 -136 6 -148 22 -146 C34 -144 42 -136 44 -128 C50 -124 58 -118 66 -114 C71 -111 69 -105 62 -104 C52 -102 40 -100 32 -96 C26 -93 20 -90 14 -92 L10 -88 L8 -94 L2 -90 L2 -97 L-6 -96 L-2 -102 L-10 -104 C-6 -108 -4 -112 -6 -118 Z"/>
      <path class="lf-cream" d="M20 -115 C30 -113 44 -111 58 -108 C64 -106 64 -104 60 -103.4 C50 -102 40 -100 32 -96 C26 -93 20 -90 14 -92 L10 -88 L8 -94 L2 -90 L2 -97 L-6 -96 L-2 -102 L-10 -104 C-2 -106 8 -112 20 -115 Z"/>
      <path class="lf-line-thin" d="M-10 -104 L-2 -102 L-6 -96 L2 -97 L2 -90 L8 -94 L10 -88 L14 -92"/>
      <path class="lf-rim" d="M-4 -126 C-2 -138 8 -146 20 -146"/>
      <path class="lf-line-thin" d="M8 -146 c2 -5 6 -7 9 -6 c-2 2 -3 4 -2 6"/>
      <g class="fx-eye fx-eye-near"><ellipse class="lf-white" cx="26" cy="-124" rx="6.6" ry="5.4" transform="rotate(-12 26 -124)"/><g class="fx-look"><circle class="lf-iris" cx="27.5" cy="-123.4" r="4"/><circle class="lf-pupil" cx="28" cy="-123.4" r="2.1"/><circle class="lf-glint" cx="29.4" cy="-125.2" r="1.1"/></g><ellipse class="fx-lid lf-fur" rx="8.4" ry="6.8" cx="26"/><ellipse class="lf-sclera-line" cx="26" cy="-124" rx="6.6" ry="5.4" transform="rotate(-12 26 -124)"/></g>
      <g class="fx-eye fx-eye-far"><ellipse class="lf-white" cx="45" cy="-126.4" rx="4.4" ry="4.6"/><g class="fx-look"><circle class="lf-iris" cx="46" cy="-126" r="3"/><circle class="lf-pupil" cx="46.4" cy="-126" r="1.6"/><circle class="lf-glint" cx="47.4" cy="-127.4" r="0.8"/></g><ellipse class="fx-lid lf-fur" rx="6" ry="6" cx="45"/><ellipse class="lf-sclera-line" cx="45" cy="-126.4" rx="4.4" ry="4.6"/></g>
      <path class="fx-brow lf-line" d="M17 -133 C23 -137 31 -137 35 -132"/>
      <path class="fx-brow lf-line" d="M40 -134 C44 -136.5 48 -136 51 -132.4"/>
      <ellipse class="lf-nose" cx="66" cy="-111.6" rx="4.6" ry="3.4"/><ellipse class="lf-glint" cx="67.2" cy="-112.8" rx="1.4" ry="0.9"/>
      <path class="lf-line-thin" d="M62 -104.4 C55 -101.4 47 -101.4 40 -104.6 c-2 -1 -3 -3 -2 -5"/>
      <path class="lf-blush" d="M30 -110 a6 3 0 1 0 0.1 0"/>
      <path class="lf-line-thin" d="M52 -108 l10 -2 M53 -105.5 l10 1"/>
    </g>
    <g class="fx-scarf">
      <path class="lf-scarf lf-line" d="M2 -100 C8 -92 22 -90 32 -96 L34 -88 C22 -82 8 -84 0 -92 Z"/>
      <path class="lf-scarf-stripe" d="M5 -96 C12 -91 22 -90 31 -94 M3 -92.5 C10 -87.6 22 -86.6 33 -90.6"/>
      <path class="fx-scarf-end lf-scarf lf-line"/>
    </g>
  </g>`;

  function tailOutline(t, sway, tipOnly) {
    // The spine: from her haunch out to the left and down onto the snow, the tip turning up;
    // a wave runs along it, so the tip follows the base a beat late.
    const N = 14, L = 98, base = [-38, -24];
    let x = base[0], y = base[1];
    const pts = [[x, y]], ang = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const rest = 198 - 52 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + (u > 0.78 ? (u - 0.78) * 120 : 0);
      const a = (rest + sway * (2 + 9 * u) * Math.sin(TAU * t / 3.6 - u * 2.1)) * Math.PI / 180;
      ang.push(a);
      x += Math.cos(a) * L / N; y += Math.sin(a) * L / N;
      pts.push([x, y]);
    }
    const width = (u) => (8 + 10 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.12))) * (u > 0.9 ? 1 - (u - 0.9) * 4 : 1);
    const left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const a = ang[Math.min(i, N - 1)];
      const nx = -Math.sin(a), ny = Math.cos(a);
      const w = width(u) * (i % 2 ? 1.06 : 0.96);
      left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    const from = tipOnly ? Math.round(N * 0.66) : 0;
    const side = (arr) => arr.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1));
    const l = side(left.slice(from)), r = side(right.slice(from).reverse());
    const tip = pts[N], aEnd = ang[N - 1];
    const cap = [(tip[0] + Math.cos(aEnd) * 7).toFixed(1), (tip[1] + Math.sin(aEnd) * 7).toFixed(1)];
    return "M" + l[0] + " L" + l.slice(1).join(" L") + " Q" + cap.join(" ") + " " + r[0] + " L" + r.slice(1).join(" L") + (tipOnly ? " Q" + ((left[from][0] + right[from][0]) / 2 + 3).toFixed(1) + " " + ((left[from][1] + right[from][1]) / 2).toFixed(1) + " " + l[0] : "") + " Z";
  }
  function scarfEnd(t, flutter) {
    const s = flutter * Math.sin(TAU * t / 1.7), s2 = flutter * Math.sin(TAU * t / 1.7 - 1.2);
    return `M28 -92 C${32 + s} -80 ${34 + s2 * 1.4} -68 ${31 + s2 * 2} -58 L${38 + s2 * 2} -60 C${41 + s2 * 1.4} -70 ${39 + s} -82 34 -94 Z`;
  }

  // ---------- A robin on the ribbon; origin at her feet ----------
  const ROBIN_ART = `
  <g class="rb-bob">
    <path class="rb-tail lf-robin-back lf-line-thin" d="M-7 -8 L-16 -14 L-15 -9 L-17 -6 Z"/>
    <ellipse class="lf-robin-back lf-line" cx="-1" cy="-9" rx="9" ry="7.6"/>
    <path class="lf-robin-breast" d="M1 -15 C7 -14 9 -8 6 -3 C3 -1 -1 -2 -2 -5 C0 -8 0 -12 1 -15 Z"/>
    <g class="rb-head"><circle class="lf-robin-back lf-line" cx="4" cy="-16" r="5.2"/><path class="lf-robin-breast" d="M3 -12 C6 -12 8.6 -14 9 -16 C8 -17 6 -16.6 4 -15.4 Z"/>
      <circle class="lf-pupil" cx="5.6" cy="-17.2" r="1.1"/><circle class="lf-glint" cx="6" cy="-17.6" r="0.4"/>
      <path class="rb-beak lf-beak" d="M8.6 -17 l4.2 1 l-4 1.2 Z"/></g>
    <path class="lf-line-thin" d="M-1 -1 v2 M2 -1 v2"/>
  </g>`;

  function mount(stage, opts) {
    const still = !!opts.reduceMotion;
    const isNight = !!opts.night;
    const svg = el("svg", { class: "town-life", viewBox: "0 0 1470 1000", "aria-hidden": "true" });
    stage.appendChild(svg);
    const sky = el("g", { class: "lf-sky" }, svg);
    const robin = el("g", { class: "lf-robin" }, svg); robin.innerHTML = ROBIN_ART;
    const prints = el("g", { class: "lf-prints" }, svg);
    const fox = el("g", { class: "lf-fox" }, svg); fox.innerHTML = FOX_ART;
    const puffs = el("g", { class: "lf-puffs" }, svg);
    const canvas = document.createElement("canvas");
    canvas.className = "town-weather";
    canvas.setAttribute("aria-hidden", "true");
    stage.appendChild(canvas);
    const q = (root, s) => root.querySelector(s);

    // --- fox parts
    const F = {
      hop: q(fox, ".fx-hop"), tail: q(fox, ".fx-tail"), tip: q(fox, ".fx-tailtip"), head: q(fox, ".fx-head"), body: q(fox, ".fx-body"),
      earN: q(fox, ".fx-ear-near"), earF: q(fox, ".fx-ear-far"), looks: [...fox.querySelectorAll(".fx-look")], scarf: q(fox, ".fx-scarf-end"),
      lids: [...fox.querySelectorAll(".fx-lid")], brows: [...fox.querySelectorAll(".fx-brow")],
      legF: q(fox, ".fx-leg-far"), legN: q(fox, ".fx-leg-near"), hind: q(fox, ".fx-hind"),
    };
    const EYES = [{ cy: -124, ry: 5.4 }, { cy: -126.4, ry: 4.6 }];
    // x: where she sits; facing: 1 towards the town's right, -1 to its left; turn: her drawn facing (it swings through 0 as she turns)
    const foxState = { x: FOX.x, facing: 1, turn: 1, act: null, pointer: null, look: [0, 0], lookTo: [0, 0], tilt: 0, lid: 0.3,
      blinkAt: 2, blink: -1, earAt: 4, ear: -1, earSide: 0, perk: 0, perkTo: 0 };
    // The leap and the trot: a crouch, the leap, the landing, the trot (at TROT units a second), settling.
    const CROUCH = 0.13, LEAP = 0.42, LAND = 0.14, SETTLE = 0.3, TROT = 105, STRIDE = 0.34;
    let foxReach = 150 * FOX.scale;  // from her middle to the tip of her tail or nose (measured once she's drawn)
    function foxBounds() {
      // the part of the town on screen, less her reach, so she never steps out of view (and stays near the town);
      // also the screen's own left and right edges, in town units
      let lo = -260, hi = 1730, L = -260 - foxReach, R = 1730 + foxReach;
      const m = svg.getScreenCTM();
      const frame = stage.parentElement || stage;
      if (m) {
        const inv = m.inverse(), r = frame.getBoundingClientRect();
        const left = Math.max(r.left, 0), right = Math.min(r.right, document.documentElement.clientWidth || window.innerWidth);
        const margin = 12 / Math.max(m.a, 0.05);  // about 12 screen pixels, whatever the scale
        L = new DOMPoint(left, 0).matrixTransform(inv).x; R = new DOMPoint(right, 0).matrixTransform(inv).x;
        lo = Math.max(lo, L + foxReach + margin);
        hi = Math.min(hi, R - foxReach - margin);
      }
      if (hi < lo) lo = hi = (lo + hi) / 2;
      return [lo, hi, L, R];
    }
    function keepFoxOnScreen() {
      if (foxState.act || foxState.away) return;
      const [lo, hi] = foxBounds();
      const x = clamp(foxState.x, lo, hi);
      if (x !== foxState.x) { foxState.x = x; drawFox(clock, 0.016); }
    }
    function startle(touchX) {
      const s = foxState;
      if (s.act) return;
      const [lo, hi] = foxBounds();
      // away from the touch; if there's no room that way, the other way
      let dir = touchX <= s.x ? 1 : -1;
      let room = dir > 0 ? hi - s.x : s.x - lo;
      // already at the right-hand edge and pushed again: she's off
      if (dir > 0 && room < 45) { leave(); return; }
      if (room < 45) { dir = -dir; room = dir > 0 ? hi - s.x : s.x - lo; }
      const dist = Math.max(0, Math.min(rnd(85, 150), room));
      const leap = Math.min(34, dist), mid = s.x + dir * leap, to = s.x + dir * dist;
      s.act = { kind: "startle", t0: clock, pre: 0, leap: true, settle: true, dir, from: s.x, mid, to, face0: s.facing,
        walk: Math.abs(to - mid) / TROT, landed: false, steps: 0,
        // chased all the way to the right-hand edge: she's off
        done: () => { if (dir > 0 && to >= foxBounds()[1] - 1.5) leave(); } };
    }
    // She looks back with a wink, trots off the right of the screen, and leaves the gift.
    function leave() {
      const s = foxState, R = foxBounds()[3];
      const to = R + foxReach + 40;
      s.act = { kind: "leave", t0: clock, pre: 0.95, leap: false, settle: false, dir: 1, from: s.x, mid: s.x, to, face0: s.facing,
        walk: (to - s.x) / 125, landed: true, steps: 0,
        done: () => { s.away = true; s.returnAt = clock + 6.5; if (window.RobeVoucher) window.RobeVoucher.foxGift(); } };
    }
    // ...and a while later she trots back in from the left, to her spot by Harrods.
    function comeBack() {
      const s = foxState, [lo, hi, L] = foxBounds();
      s.away = false; s.facing = 1; s.turn = 1;
      s.x = L - foxReach - 30;
      const to = clamp(FOX.x, lo, hi);
      s.act = { kind: "return", t0: clock, pre: 0, leap: false, settle: true, dir: 1, from: s.x, mid: s.x, to, face0: 1,
        walk: (to - s.x) / 120, landed: true, steps: 0, done: null };
    }
    function setLids(cover, wink = 0) {
      F.lids.forEach((lid, i) => {
        const e = EYES[i], ry = +lid.getAttribute("ry");
        const c = i === 0 ? Math.max(cover, wink) : cover;
        const bottom = e.cy - e.ry + c * 2 * e.ry;
        lid.setAttribute("cy", (bottom - ry).toFixed(2));
      });
    }
    // Lids clip to each eye: the lid is fur, laid over the eye and cut to its outline.
    F.lids.forEach((lid, i) => {
      const white = lid.parentNode.querySelector(".lf-white");
      const id = `fx-eye-clip-${i}-${Math.random().toString(36).slice(2, 7)}`;
      const cp = el("clipPath", { id }, svg);
      const shape = white.cloneNode(); shape.removeAttribute("class"); cp.appendChild(shape);
      lid.setAttribute("clip-path", `url(#${id})`);
      lid.parentNode.querySelector(".fx-look").setAttribute("clip-path", `url(#${id})`);
    });

    // --- robin
    const R = { bob: q(robin, ".rb-bob"), head: q(robin, ".rb-head"), tail: q(robin, ".rb-tail"), beak: q(robin, ".rb-beak") };
    const robinState = { x: 690, dir: -1, hop: -1, from: 690, to: 690, next: 1.5, tilt: 0, chirp: -1 };

    // --- birds crossing the sky by day
    const birds = [];
    let flockAt = 3;
    function newFlock(now) {
      const n = 3 + Math.floor(Math.random() * 3), y = rnd(120, 250), speed = rnd(70, 95);
      for (let i = 0; i < n; i++) {
        const p = el("path", { class: "lf-bird" }, sky);
        birds.push({ el: p, x: -420 - i * rnd(26, 44), y: y + rnd(-18, 18), v: speed * rnd(0.92, 1.08), ph: rnd(0, TAU), s: rnd(0.8, 1.15) });
      }
      flockAt = now + rnd(14, 24);
    }

    function drawFox(t, dt) {
      const s = foxState, A = s.act;
      // where she looks: at the pointer, in her own (maybe mirrored) frame; ahead of her while she's on the move
      if (A) { s.lookTo = [0.75, 0.05]; s.perkTo = 1; }
      else if (s.pointer) {
        const hx = s.x + 28 * FOX.scale * s.facing, hy = FOX.y - 122 * FOX.scale;
        const dx = s.pointer[0] - hx, dy = s.pointer[1] - hy, d = Math.hypot(dx, dy) || 1, reach = clamp(d / 240, 0, 1);
        s.lookTo = [(dx / d) * reach * s.facing, (dy / d) * reach];
        s.perkTo = d < 140 ? 1 : 0;
      } else s.perkTo = 0;
      s.look[0] = lerp(s.look[0], s.lookTo[0], 1 - Math.pow(0.001, dt));
      s.look[1] = lerp(s.look[1], s.lookTo[1], 1 - Math.pow(0.001, dt));
      s.tilt = lerp(s.tilt, s.look[1] * 3.2 + s.look[0] * 1.4, 1 - Math.pow(0.02, dt));
      s.perk = lerp(s.perk, s.perkTo, 1 - Math.pow(0.0005, dt));
      F.looks.forEach((g, i) => g.setAttribute("transform", `translate(${(s.look[0] * (i ? 1.2 : 1.6)).toFixed(2)} ${(s.look[1] * 1.3).toFixed(2)})`));
      // the action: a pause (the goodbye's look back and wink), a crouch and a leap (turning in the air),
      // the landing, the trot, settling
      if (s.away && !A && clock > s.returnAt) comeBack();
      let sx = 1, sy = 1, lift = 0, lean = 0, step = 0, walking = false, wink = 0;
      if (A) {
        const u = t - A.t0;
        const p0 = A.pre, p1 = p0 + (A.leap ? CROUCH : 0), p2 = p1 + (A.leap ? LEAP : 0), p3 = p2 + (A.leap ? LAND : 0), p4 = p3 + A.walk, p5 = p4 + (A.settle ? SETTLE : 0);
        if (u < p0) {
          const k = u / p0;
          s.turn = A.face0 + (1 - A.face0) * easeInOut(clamp(k / 0.3, 0, 1));
          if (k > 0.3) s.facing = 1;
          s.lookTo = [0, 0.1];
          wink = Math.sin(Math.PI * clamp((k - 0.38) / 0.36, 0, 1));
        } else if (u < p1) { const k = easeOut((u - p0) / CROUCH); sx = 1 + 0.09 * k; sy = 1 - 0.15 * k; }
        else if (u < p2) {
          const k = (u - p1) / LEAP, st = Math.cos(Math.PI * k);
          lift = 40 * Math.sin(Math.PI * k);
          s.x = A.from + (A.mid - A.from) * easeInOut(k);
          sx = 1 - 0.07 * st; sy = 1 + 0.13 * st;
          s.turn = A.face0 + (A.dir - A.face0) * easeInOut(clamp((k - 0.2) / 0.6, 0, 1));
        } else if (u < p3) {
          if (!A.landed) { A.landed = true; s.facing = A.dir; s.turn = A.dir; s.x = A.mid; burst(s.x); }
          const k = Math.sin(Math.PI * (u - p2) / LAND); sx = 1 + 0.1 * k; sy = 1 - 0.14 * k;
        } else if (u < p4) {
          walking = true; s.facing = A.dir; s.turn = A.dir;
          const k = (u - p3) / A.walk;
          s.x = A.mid + (A.to - A.mid) * (k < 0.15 ? 0.5 * k * k / 0.15 : k > 0.85 ? 1 - 0.5 * (1 - k) * (1 - k) / 0.15 : (k - 0.075) / 0.85);
          step = (u - p3) * TAU / STRIDE;
          lift = 2.6 * Math.abs(Math.sin(step));
          lean = 3.5;
          const n = Math.floor(step / Math.PI);
          if (n > A.steps) { A.steps = n; print(s.x - A.dir * 8 * FOX.scale, n % 2); }
        } else if (u < p5) {
          s.x = A.to;
          const k = (u - p4) / SETTLE, w = Math.sin(TAU * k) * (1 - k); sx = 1 - 0.03 * w; sy = 1 + 0.045 * w;
        } else { s.x = A.to; s.act = null; if (A.done) A.done(); }
      }
      F.legF.setAttribute("transform", walking ? `rotate(${(16 * Math.sin(step)).toFixed(2)} 11 -46)` : "");
      F.legN.setAttribute("transform", walking ? `rotate(${(-16 * Math.sin(step)).toFixed(2)} 23 -50)` : "");
      F.hind.setAttribute("transform", walking ? `translate(${(3.5 * Math.sin(step + 1.2)).toFixed(2)} ${(-1.5 * Math.max(0, Math.sin(step + 1.2))).toFixed(2)})` : "");
      // breathing, and the head riding on it
      const breath = Math.sin(TAU * t / 3.3);
      F.body.setAttribute("transform", `translate(0 ${(-0.6 * breath).toFixed(2)})`);
      F.head.setAttribute("transform", `translate(0 ${(-0.9 * breath).toFixed(2)}) rotate(${(s.tilt - 2.5 * s.perk).toFixed(2)} 14 -98)`);
      // blinks: now and then, sometimes twice (not mid-leap)
      let cover = s.lid - 0.18 * s.perk;
      if (s.blink < 0 && t > s.blinkAt && !A) s.blink = t;
      if (s.blink >= 0) {
        const u = (t - s.blink) / 0.16;
        if (u >= 1) { s.blink = -1; s.blinkAt = t + (Math.random() < 0.2 ? 0.22 : rnd(2.4, 5.8)); }
        else cover = lerp(cover, 1, Math.sin(Math.PI * u));
      }
      setLids(Math.max(0, cover), wink);
      F.brows.forEach((b) => b.setAttribute("transform", `translate(0 ${(-1.8 * s.perk).toFixed(2)})`));
      // an ear flick: quick out, a little overshoot back
      let flick = 0;
      if (s.ear < 0 && t > s.earAt) { s.ear = t; s.earSide = Math.random() < 0.6 ? 0 : 1; }
      if (s.ear >= 0) {
        const u = (t - s.ear) / 0.42;
        if (u >= 1) { s.ear = -1; s.earAt = t + rnd(3.5, 8); }
        else flick = u < 0.25 ? -14 * easeOut(u / 0.25) : -14 + 17 * easeOut((u - 0.25) / 0.45) - (u > 0.7 ? 3 * easeOut((u - 0.7) / 0.3) : 0);
      }
      const back = walking ? 8 : 0;  // ears laid back a little at the trot
      F.earN.setAttribute("transform", `rotate(${((s.earSide === 0 ? flick : 0) - 6 * s.perk + back).toFixed(2)} 28 -142)`);
      F.earF.setAttribute("transform", `rotate(${((s.earSide === 1 ? -flick : 0) - 4 * s.perk + back).toFixed(2)} 10 -141)`);
      // the tail streams out behind her at the trot; the scarf's end flutters
      const sway = 1 + 1.4 * s.perk + (walking ? 1.8 : 0);
      F.tail.setAttribute("d", tailOutline(t, sway, false));
      F.tip.setAttribute("d", tailOutline(t, sway, true));
      F.scarf.setAttribute("d", scarfEnd(t, 1.2 + (A ? 3 : 0)));
      F.hop.setAttribute("transform", `translate(0 ${(-lift).toFixed(2)}) rotate(${lean.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
      const turn = Math.abs(s.turn) < 0.06 ? 0.06 * Math.sign(s.turn || 1) : s.turn;
      fox.setAttribute("transform", `translate(${s.x.toFixed(1)} ${FOX.y}) scale(${(FOX.scale * turn).toFixed(3)} ${FOX.scale})`);
    }
    // paw prints in the snow behind her, fading
    const steps = [];
    function print(x, alt) {
      const e = el("ellipse", { class: "lf-print", cx: x.toFixed(1), cy: (FOX.y + 5 + (alt ? 3 : -2)).toFixed(1), rx: 4.4, ry: 2.2 }, prints);
      steps.push({ el: e, born: clock });
    }
    function drawPrints() {
      for (let i = steps.length - 1; i >= 0; i--) {
        const k = (clock - steps[i].born) / 3.2;
        if (k >= 1) { steps[i].el.remove(); steps.splice(i, 1); } else steps[i].el.setAttribute("opacity", (0.7 * (1 - k)).toFixed(2));
      }
    }
    // snow kicked up where she lands
    const motes = [];
    function burst(x) {
      for (let i = 0; i < 10; i++) {
        const c = el("circle", { class: "lf-mote", r: rnd(1.6, 3.8).toFixed(1) }, puffs);
        motes.push({ el: c, x: x + rnd(-34, 26), y: FOX.y - 2, vx: rnd(-70, 70), vy: rnd(-100, -40), life: 0, max: rnd(0.5, 0.9) });
      }
    }
    function drawMotes(dt) {
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.life += dt; m.vy += 220 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
        const k = m.life / m.max;
        if (k >= 1) { m.el.remove(); motes.splice(i, 1); continue; }
        m.el.setAttribute("cx", m.x.toFixed(1)); m.el.setAttribute("cy", m.y.toFixed(1)); m.el.setAttribute("opacity", (1 - k).toFixed(2));
      }
    }

    function drawRobin(t, dt) {
      const s = robinState;
      if (s.hop < 0 && t > s.next) {
        s.from = s.x;
        s.to = clamp(s.x + rnd(14, 36) * (Math.random() < 0.5 ? -1 : 1), RIBBON_SPAN[0], RIBBON_SPAN[1]);
        if (s.to !== s.from) s.dir = s.to > s.from ? 1 : -1;
        s.hop = t;
      }
      let lift = 0, sq = 1;
      if (s.hop >= 0) {
        const u = (t - s.hop) / 0.32;
        if (u >= 1) { s.hop = -1; s.x = s.to; s.next = t + rnd(0.8, 3.2); if (Math.random() < 0.35) s.chirp = t; }
        else { s.x = lerp(s.from, s.to, easeInOut(u)); lift = 9 * Math.sin(Math.PI * u); sq = u < 0.15 || u > 0.85 ? 0.9 : 1.05; }
      }
      const tilt = Math.sin(t * 1.7) > 0.7 ? 14 : 0;
      s.tilt = lerp(s.tilt, tilt, 1 - Math.pow(0.0001, dt));
      R.head.setAttribute("transform", `rotate(${(-s.tilt).toFixed(1)} 2 -12)`);
      R.tail.setAttribute("transform", `rotate(${(8 * Math.max(0, Math.sin(t * 5.3)) ** 6).toFixed(1)} -7 -8)`);
      const open = s.chirp >= 0 && t - s.chirp < 0.5 ? Math.abs(Math.sin((t - s.chirp) * 30)) : 0;
      R.beak.setAttribute("d", `M8.6 -17 l4.2 ${(1 - open * 1.4).toFixed(2)} l-4 ${(1.2 + open * 1.6).toFixed(2)} Z`);
      R.bob.setAttribute("transform", `translate(0 ${(-lift).toFixed(2)}) scale(1 ${sq})`);
      robin.setAttribute("transform", `translate(${s.x.toFixed(1)} ${RIBBON_TOP}) scale(${0.92 * s.dir} 0.92)`);
    }

    function drawBirds(t, dt) {
      if (isNight) return;
      if (t > flockAt) newFlock(t);
      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i];
        b.x += b.v * dt;
        const flap = Math.sin(t * 9 + b.ph);
        const y = b.y + Math.sin(t * 1.3 + b.ph) * 6;
        const k = 5 * b.s;
        b.el.setAttribute("d", `M${(b.x - 2 * k).toFixed(1)} ${(y + flap * 0.6 * k).toFixed(1)} Q${(b.x - k).toFixed(1)} ${(y - flap * 1.3 * k).toFixed(1)} ${b.x.toFixed(1)} ${y.toFixed(1)} Q${(b.x + k).toFixed(1)} ${(y - flap * 1.3 * k).toFixed(1)} ${(b.x + 2 * k).toFixed(1)} ${(y + flap * 0.6 * k).toFixed(1)}`);
        if (b.x > 1700) { b.el.remove(); birds.splice(i, 1); }
      }
    }

    // ---------- Weather: snow, and the last few leaves of autumn ----------
    const ctx = canvas.getContext("2d");
    let flakes = [], leaves = [], cw = 0, ch = 0, dpr = 1;
    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cw = canvas.clientWidth; ch = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      const n = Math.round(clamp((cw * ch) / 9000, 26, 120));
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * cw, y: Math.random() * ch, z: Math.random(), ph: rnd(0, TAU) }));
      leaves = Array.from({ length: cw > 700 ? (isNight ? 3 : 6) : 3 }, () => newLeaf(true));
    }
    function newLeaf(anywhere) {
      return { x: rnd(0, cw), y: anywhere ? rnd(0, ch) : rnd(-60, -20), r: rnd(0, TAU), vr: rnd(-2, 2), s: rnd(6, 10), ph: rnd(0, TAU), hue: Math.random() };
    }
    const LEAF_COLOURS = isNight ? ["#8C5F4E", "#7A5548", "#9A6A4F"] : ["#C9852F", "#B9682C", "#D9A441", "#A6532A"];
    function drawWeather(t, dt) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const wind = 14 + 10 * Math.sin(t * 0.21);
      ctx.fillStyle = isNight ? "rgba(226,230,255,0.85)" : "rgba(255,255,255,0.9)";
      for (const f of flakes) {
        const size = 0.8 + f.z * 2.4;
        f.y += (14 + f.z * 34) * dt;
        f.x += (wind * (0.4 + f.z) + Math.sin(t * 1.1 + f.ph) * 9) * dt;
        if (f.y > ch + 4) { f.y = -4; f.x = Math.random() * cw; }
        if (f.x > cw + 4) f.x = -4;
        ctx.globalAlpha = 0.35 + f.z * 0.6;
        ctx.beginPath(); ctx.arc(f.x, f.y, size, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = isNight ? 0.75 : 0.95;
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i];
        l.y += (22 + 8 * Math.sin(t + l.ph)) * dt;
        l.x += (wind * 1.3 + Math.sin(t * 1.6 + l.ph) * 26) * dt;
        l.r += l.vr * dt;
        if (l.y > ch + 20 || l.x > cw + 30) { leaves[i] = newLeaf(false); continue; }
        const flip = Math.cos(t * 2.4 + l.ph);
        ctx.save();
        ctx.translate(l.x, l.y); ctx.rotate(l.r); ctx.scale(1, Math.max(0.15, Math.abs(flip)));
        ctx.fillStyle = LEAF_COLOURS[Math.floor(l.hue * LEAF_COLOURS.length)];
        ctx.beginPath();
        ctx.moveTo(-l.s, 0); ctx.quadraticCurveTo(-l.s * 0.2, -l.s * 0.62, l.s, 0); ctx.quadraticCurveTo(-l.s * 0.2, l.s * 0.62, -l.s, 0);
        ctx.fill();
        ctx.strokeStyle = "rgba(74,50,38,0.55)"; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-l.s * 1.25, 0); ctx.lineTo(l.s * 0.8, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // ---------- The pointer, and taps on the fox ----------
    function toTown(clientX, clientY) {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
      return [p.x, p.y];
    }
    function onPointer(e) {
      const p = toTown(e.clientX, e.clientY);
      if (p) foxState.pointer = p;
    }
    // Touch her and she's off: away from where she was touched, never off the screen.
    fox.addEventListener("pointerdown", (e) => {
      if (still || foxState.away) return;
      const p = toTown(e.clientX, e.clientY);
      startle(p ? p[0] : foxState.x - 1);
      schedule();
    });

    // ---------- The loop: only while the town is on screen ----------
    let clock = 0, last = 0, raf = 0, visible = false, walking = false, alive = true;
    function frame(now) {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now; clock += dt;
      drawFox(clock, dt); drawRobin(clock, dt); drawBirds(clock, dt); drawMotes(dt); drawPrints();
      drawWeather(clock, dt);
      schedule();
    }
    function schedule() {
      if (!raf && alive && visible && !walking && !still && !document.hidden) raf = requestAnimationFrame(frame);
      if (!visible || walking || document.hidden) last = 0;
    }
    // At rest (Reduce Motion, or before the first frame): everyone in place.
    foxState.blinkAt = 1e9; foxState.earAt = 1e9;
    drawFox(0, 0.016); drawRobin(0, 0);
    foxState.blinkAt = 2; foxState.earAt = 4;
    // her reach, from her drawn size (tail and nose), so the edge of the screen is kept clear of all of her
    try { const bb = fox.querySelector(".fx-hop").getBBox(); foxReach = Math.max(-bb.x, bb.x + bb.width) * FOX.scale; } catch (e) {}
    keepFoxOnScreen();
    const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; if (visible) keepFoxOnScreen(); schedule(); }, { rootMargin: "120px" }) : null;
    const onResize = () => keepFoxOnScreen();
    window.addEventListener("resize", onResize, { passive: true });
    if (io) io.observe(stage); else visible = true;
    const onVis = () => schedule();
    document.addEventListener("visibilitychange", onVis);
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => { sizeCanvas(); keepFoxOnScreen(); if (still) drawWeather(0, 0); }) : null;
    if (ro) ro.observe(canvas); else sizeCanvas();
    if (window.matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", onPointer, { passive: true });
    schedule();

    return {
      walking(on) { walking = on; schedule(); },
      destroy() {
        alive = false;
        if (raf) cancelAnimationFrame(raf);
        if (io) io.disconnect(); if (ro) ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("resize", onResize);
        svg.remove(); canvas.remove();
      },
    };
  }

  window.RobeTownLife = { mount };
})();
