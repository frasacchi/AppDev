// Robe Town, as in the apps (Town.kt / Town.swift): the illustrated city where the premium shops
// are buildings, now painted into a storybook winter (tools/painted-town). The town is drawn as
// its graded image (assets/town/painted/town-day.webp, town-night.webp) with its sky cut away, so
// it stands inside a painted world drawn in the town's own units: a back layer (sky, hills, the
// river and street running on to the page's edges) and a front layer (framing pines, and the
// snowdrift that spills off the bottom of the scene). Everything shares one viewBox, so walking
// up to a door moves the camera through the whole world, not just a framed picture.
// Every door is drawn open onto its lit shop floor; each door's two leaves are their own images
// laid over the doorway, closed. Tap a shop and the camera walks up to its door (a sharp close-up
// takes over from the town as it nears), the leaves swing open, and the camera steps inside as
// the shop's colour washes in; then its shop opens. town-life.js adds the animals and the snow.

(function () {
  "use strict";

  // The scene runs from Harrods to Liberty: the town's drawing is 0..1200, Liberty stands at 1200..1470.
  const W = 1470, H = 1000, TOWN = [0, 0, 1200, 1000], LIBERTY = [1200, 420, 270, 460];
  // The painted world around the town, in the town's units (tools/painted-town/paint_world.py).
  const WORLD = [-1500, -420, 4200, 1670];
  // The walk in (Town.kt): up to the door, the door opening, the step inside.
  const APPROACH_MS = 800, OPEN_MS = 650, STEP_IN_MS = 420;
  const DOOR_FILL = 0.42, STEP_IN = 1.8, DOOR_SWING = 78;
  const CLOSEUP = [200, 220], LEAF_MARGIN = 4;
  // The Robe bus, cut out of the drawing so it can drive (its box, and the middle of its wheelbase on the road).
  const BUS = [244, 858, 150, 100], BUS_BASE = [318, 952];
  const BUS_AWAY = 1900, BUS_LEAVE_MS = 1150, BUS_RETURN_MS = 1100;
  const ART = "assets/town/painted/";
  // The images' version, so a browser never keeps an old drawing.
  const V = "?v=17";
  const SHOPS = {
    harrods: { name: "Harrods", owner: "Harrods", tagline: "Knightsbridge · London", rect: [24, 432, 444, 438], door: [128, 798, 44, 64], wash: "#F6F1E4",
      about: "Occasionwear and tailoring from the Harrods rental edit. Every piece is checked in and pressed by Harrods before it's sent." },
    zara: { name: "Zara", owner: "Zara", tagline: "New collection", rect: [488, 556, 248, 314], door: [592, 802, 40, 60], wash: "#FFFFFF",
      about: "Rent this season's pieces from Zara. Clean lines, sharp tailoring, returned straight to the store." },
    selfridges: { name: "Selfridges", owner: "Selfridges", tagline: "Oxford Street · London", rect: [756, 520, 420, 350], door: [950, 800, 60, 62], wash: "#FFFBE6",
      about: "Statement pieces from the Selfridges rental edit, from the store of the yellow bags. Checked, steamed and wrapped in yellow before they're sent." },
    liberty: { name: "Liberty", owner: "Liberty", tagline: "Regent Street · London", rect: [1206, 428, 260, 442], door: [1321, 810, 30, 60], wash: "#F1EAF6",
      about: "Prints, silks and designer pieces from the Liberty rental edit, from the Tudor house just off Regent Street. Every piece is checked and pressed by Liberty before it's sent." },
  };
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const night = () => document.documentElement.dataset.theme === "dark";
  const time = () => (night() ? "night" : "day");
  const SVGNS = "http://www.w3.org/2000/svg";

  function svgImage(href, [x, y, width, height], cls) {
    const image = document.createElementNS(SVGNS, "image");
    Object.entries({ href, x, y, width, height, preserveAspectRatio: "none" }).forEach(([k, v]) => image.setAttribute(k, v));
    if (cls) image.setAttribute("class", cls);
    return image;
  }
  /** An SVG of the whole town (the painted world behind it, then its image), to add doors to or crop. */
  function townSvg(t) {
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.appendChild(svgImage(`${ART}world-back-${t}.webp${V}`, WORLD, "town-world town-world-back"));
    svg.appendChild(svgImage(`${ART}town-${t}.webp${V}`, TOWN, "town-picture"));
    // the skyline building past the drawing's left edge, and Tower Bridge, drawn in perspective across the river (bridge.py)
    svg.appendChild(svgImage(`${ART}edge-left-${t}.webp${V}`, [-20, 296, 20, 108], "town-picture"));
    svg.appendChild(svgImage(`${ART}bridge-${t}.webp${V}`, [850, 236, 530, 264], "town-picture"));
    svg.appendChild(svgImage(`${ART}liberty-${t}.webp${V}`, LIBERTY, "town-picture"));
    return svg;
  }
  /** A shop page's header: the whole building and a little street, 3 : 2, inside the town (make_town.py's building_view). */
  function buildingView(key) {
    const [x, y, w, h] = SHOPS[key].rect;
    const m = 26;
    const vw = Math.max(w + 2 * m, (h + 2 * m) * 1.5), vh = vw / 1.5;
    // centred on the building: the painted world carries on past the town's edges, so the frame can too
    const vx = Math.min(Math.max(x + w / 2 - vw / 2, WORLD[0]), WORLD[0] + WORLD[2] - vw);
    const vy = Math.min(Math.max(y + h / 2 - vh / 2, 0), H - vh);
    return [vx, vy, vw, vh];
  }

  /** The close-up image's place around a shop's door: centred on it, inside the town. */
  function closeup(key) {
    const [x, y, w, h] = SHOPS[key].door;
    return [Math.min(Math.max(x + w / 2 - CLOSEUP[0] / 2, 0), W - CLOSEUP[0]), Math.min(Math.max(y + h / 2 - CLOSEUP[1] / 2, 0), H - CLOSEUP[1]), CLOSEUP[0], CLOSEUP[1]];
  }
  /** A door leaf's image (side 0 left, 1 right): the leaf and LEAF_MARGIN around it. */
  function leafBox(key, side) {
    const [x, y, w, h] = SHOPS[key].door;
    return [x + side * w / 2 - LEAF_MARGIN, y - LEAF_MARGIN, w / 2 + 2 * LEAF_MARGIN, h + 2 * LEAF_MARGIN];
  }
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  /** Runs `frame(e)` with eased progress e over `ms`, then resolves. */
  function tween(ms, ease, frame) {
    return new Promise((resolve) => {
      const start = performance.now();
      (function step(now) {
        const t = Math.min(1, (now - start) / ms);
        frame(ease(t));
        if (t < 1) requestAnimationFrame(step); else resolve();
      })(start);
    });
  }
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /** The town, drawn into `root`. `onEnter(key)` runs once the camera has stepped into a shop;
   *  `onBus()` once the Robe bus has pulled away (to every piece on the rail). Hovering a shop (or the bus)
   *  lights its outline: town-outlines.js holds each one, traced from the drawing (tools/painted-town/glow.py). */
  function mount(root, onEnter, onBus) {
    root.classList.add("town");
    const frame = document.createElement("div");
    frame.className = "town-frame";
    root.replaceChildren(frame);
    let busy = false, life = null;
    function draw() {
      const t = time();
      const svg = townSvg(t);
      svg.setAttribute("class", "town-svg");
      svg.setAttribute("role", "group");
      svg.setAttribute("aria-label", "Robe Town: the shops on Robe, in a snowy painted town");
      // Where the door close-up goes while walking up to a door; then each shop's door, closed.
      const near = document.createElementNS(SVGNS, "g");
      near.setAttribute("class", "town-near");
      svg.appendChild(near);
      Object.keys(SHOPS).forEach((key) => {
        [0, 1].forEach((side) => {
          const leaf = svgImage(`${ART}${key}-leaf-${side ? "r" : "l"}-${t}.webp${V}`, leafBox(key, side), `town-leaf town-leaf-${key}`);
          leaf.dataset.side = side;
          svg.appendChild(leaf);
        });
      });
      // Hovering a shop lights its outline: a glow around its perimeter, lights marching along it,
      // and the rest of the town dimmed under a veil that leaves the shop's silhouette clear.
      const outlines = window.RobeTownOutlines || {};
      const uid = Math.random().toString(36).slice(2, 7);
      const defs = document.createElementNS(SVGNS, "defs");
      Object.keys(outlines).forEach((key) => {
        const mask = document.createElementNS(SVGNS, "mask");
        Object.entries({ id: `town-veil-${key}-${uid}`, maskUnits: "userSpaceOnUse", x: WORLD[0], y: WORLD[1], width: WORLD[2], height: WORLD[3] }).forEach(([k, v]) => mask.setAttribute(k, v));
        const white = document.createElementNS(SVGNS, "rect");
        Object.entries({ x: WORLD[0], y: WORLD[1], width: WORLD[2], height: WORLD[3], fill: "#fff" }).forEach(([k, v]) => white.setAttribute(k, v));
        mask.append(white, svgImage(`${ART}sil-${key}.webp${V}`, outlines[key].sil));
        defs.appendChild(mask);
      });
      svg.prepend(defs);
      const veil = document.createElementNS(SVGNS, "rect");
      Object.entries({ x: WORLD[0], y: WORLD[1], width: WORLD[2], height: WORLD[3], class: "town-veil" }).forEach(([k, v]) => veil.setAttribute(k, v));
      const light = (key, target) => {
        svg.querySelectorAll(".town-glow.on, .town-door.on, .town-bus.on").forEach((e) => e.classList.remove("on"));
        if (!key || !outlines[key] || svg.classList.contains("walking") || svg.classList.contains("riding")) { veil.classList.remove("on"); return; }
        veil.setAttribute("mask", `url(#town-veil-${key}-${uid})`);
        veil.classList.add("on");
        target.classList.add("on");
        const glow = svg.querySelector(`.town-glow[data-key="${key}"]`);
        if (glow) glow.classList.add("on");
      };
      const lights = (target, key) => {
        target.addEventListener("pointerenter", () => light(key, target));
        target.addEventListener("pointerleave", () => light(null));
        target.addEventListener("focus", () => light(key, target));
        target.addEventListener("blur", () => light(null));
      };
      // The Robe bus at its stop: tap it and it pulls away, off to every piece on the rail.
      const bus = document.createElementNS(SVGNS, "a");
      bus.setAttribute("href", "#");
      bus.setAttribute("class", "town-bus");
      bus.setAttribute("aria-label", "The Robe bus. Ride to every piece on the rail.");
      bus.innerHTML = '<g class="bus-puffs"></g><g class="bus-drive"><g class="bus-hover"><g class="bus-body">'
        + `<rect class="bus-hit" x="250" y="864" width="136" height="90" rx="10" fill="transparent"/></g></g></g>`
        + `<g transform="translate(${BUS_BASE[0]} ${BUS[1] + 2})"><g class="town-pin">`
        + '<ellipse cy="-2" rx="9" ry="2.6" class="pin-shadow"/><path d="M0 -6 C-8 -16 -11 -20 -11 -25 a11 11 0 0 1 22 0 c0 5 -3 9 -11 19 Z" class="pin-body"/>'
        + '<circle cy="-25" r="4.2" class="pin-eye"/><path d="M-6 -31 a8 8 0 0 1 6 -4" class="pin-shine"/></g></g>';
      bus.querySelector(".bus-body").prepend(svgImage(`${ART}bus-${t}.webp${V}`, BUS));
      if (outlines.bus) {
        const glow = svgImage(`${ART}glow-bus.webp${V}`, outlines.bus.glow, "town-glow");
        glow.dataset.key = "bus";
        bus.querySelector(".bus-body").insertBefore(glow, bus.querySelector(".bus-hit"));
      }
      lights(bus, "bus");
      bus.addEventListener("click", (e) => { e.preventDefault(); ride(svg); });
      svg.appendChild(bus);
      // The framing pines and the snowdrift, in front of the town but never in the way of a door.
      svg.appendChild(svgImage(`${ART}world-front-${t}.webp${V}`, WORLD, "town-world town-world-front"));
      svg.appendChild(veil);
      Object.keys(SHOPS).forEach((key) => {
        if (!outlines[key]) return;
        const glow = svgImage(`${ART}glow-${key}.webp${V}`, outlines[key].glow, "town-glow");
        glow.dataset.key = key;
        svg.appendChild(glow);
      });
      Object.entries(SHOPS).forEach(([key, shop]) => {
        const [x, y, w, h] = shop.rect;
        const a = document.createElementNS(SVGNS, "a");
        a.setAttribute("href", "#");
        a.setAttribute("class", "town-door");
        a.setAttribute("aria-label", `${shop.name}, ${shop.tagline}. Walk in.`);
        // The tap area is the building's own outline (a rectangle if its outline is missing).
        const hit = document.createElementNS(SVGNS, outlines[key] ? "path" : "rect");
        if (outlines[key]) hit.setAttribute("d", outlines[key].d);
        else Object.entries({ x, y, width: w, height: h, rx: 14 }).forEach(([k, v]) => hit.setAttribute(k, v));
        hit.setAttribute("class", "town-hit");
        hit.setAttribute("pathLength", "1000");
        a.appendChild(hit);
        lights(a, key);
        // A pin bobbing over the shop, painted to match. The bob is CSS, which would replace an SVG
        // transform on the same element, so the pin's place is on a group of its own around it.
        const place = document.createElementNS(SVGNS, "g");
        place.setAttribute("transform", `translate(${x + w / 2} ${y - 6})`);
        const pin = document.createElementNS(SVGNS, "g");
        pin.setAttribute("class", "town-pin");
        place.appendChild(pin);
        pin.innerHTML = '<ellipse cy="-2" rx="9" ry="2.6" class="pin-shadow"/>'
          + '<path d="M0 -6 C-8 -16 -11 -20 -11 -25 a11 11 0 0 1 22 0 c0 5 -3 9 -11 19 Z" class="pin-body"/>'
          + '<circle cy="-25" r="4.2" class="pin-eye"/><path d="M-6 -31 a8 8 0 0 1 6 -4" class="pin-shine"/>';
        a.appendChild(place);
        a.addEventListener("click", (e) => { e.preventDefault(); enter(svg, key); });
        svg.appendChild(a);
      });
      const wash = document.createElementNS(SVGNS, "rect");
      Object.entries({ x: WORLD[0], y: WORLD[1], width: WORLD[2], height: WORLD[3], class: "town-wash", opacity: 0 }).forEach(([k, v]) => wash.setAttribute(k, v));
      svg.appendChild(wash);
      const stage = document.createElement("div");
      stage.className = "town-stage";
      stage.appendChild(svg);
      frame.replaceChildren(stage);
      if (life) life.destroy();
      life = window.RobeTownLife ? window.RobeTownLife.mount(stage, { night: t === "night", reduceMotion }) : null;
    }
    async function ride(svg) {
      if (busy) return;
      busy = true;
      const drive = svg.querySelector(".bus-drive"), body = svg.querySelector(".bus-body"), puffs = svg.querySelector(".bus-puffs");
      const go = () => (onBus ? onBus() : (location.href = "shop.html#/search"));
      if (reduceMotion) { go(); setTimeout(() => { busy = false; }, 700); return; }
      svg.classList.add("riding");
      svg.querySelector(".town-veil").classList.remove("on");
      const [bx, by] = BUS_BASE;
      // squash and lean about the middle of the wheelbase, on the road
      const pose = (sx, sy, lean, lift = 0) => `translate(${bx} ${(by - lift).toFixed(2)}) skewX(${lean.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-bx} ${-by})`;
      const live = [];
      const puff = (x) => {
        const c = document.createElementNS(SVGNS, "circle");
        c.setAttribute("class", "bus-puff");
        puffs.appendChild(c);
        live.push({ el: c, x, y: 936 + Math.random() * 6, born: performance.now() });
      };
      const drawPuffs = () => {
        const now = performance.now();
        for (let i = live.length - 1; i >= 0; i--) {
          const p = live[i], k = (now - p.born) / 650;
          if (k >= 1) { p.el.remove(); live.splice(i, 1); continue; }
          p.el.setAttribute("cx", (p.x - 26 * k).toFixed(1));
          p.el.setAttribute("cy", (p.y - 14 * k).toFixed(1));
          p.el.setAttribute("r", (3 + 9 * k).toFixed(1));
          p.el.setAttribute("opacity", (0.85 * (1 - k)).toFixed(2));
        }
      };
      // Anticipation: it rocks back on its springs.
      await tween(200, easeOut, (e) => body.setAttribute("transform", pose(1 + 0.05 * e, 1 - 0.07 * e, 5 * e)));
      // Off it goes, leaning back as it gathers speed, puffing.
      let left = false, lastPuff = 0;
      await tween(BUS_LEAVE_MS, easeIn, (e) => {
        const x = e * BUS_AWAY, now = performance.now();
        drive.setAttribute("transform", `translate(${x.toFixed(1)} 0)`);
        const settle = Math.max(0, 1 - e * 4);
        body.setAttribute("transform", pose(1 + 0.05 * settle + 0.06 * e, 1 - 0.07 * settle - 0.03 * e, 5 * settle - 7 * Math.min(1, e * 2.5), Math.abs(Math.sin(e * 22)) * 1.4));
        if (now - lastPuff > 70 && e < 0.6) { lastPuff = now; puff(250 + x); }
        drawPuffs();
        if (x > 720 && !left) { left = true; go(); }
      });
      // On a page that stays (the shop), it comes round again from the other side and pulls in.
      drive.setAttribute("transform", `translate(${-BUS_AWAY} 0)`);
      await tween(BUS_RETURN_MS, easeOut, (e) => {
        drive.setAttribute("transform", `translate(${(-BUS_AWAY * (1 - e)).toFixed(1)} 0)`);
        body.setAttribute("transform", pose(1, 1, 6 * (1 - e) * (1 - e)));
        drawPuffs();
      });
      // braking: a squash forward, a little rock back, still
      await tween(420, (t) => t, (e) => {
        const w = Math.sin(e * Math.PI * 2) * (1 - e);
        body.setAttribute("transform", pose(1 + 0.04 * w, 1 - 0.05 * w, -6 * w));
      });
      body.removeAttribute("transform");
      live.forEach((p) => p.el.remove());
      svg.classList.remove("riding");
      busy = false;
    }
    async function enter(svg, key) {
      if (busy) return;
      busy = true;
      const shop = SHOPS[key];
      const [dx, dy, dw, dh] = shop.door;
      const doorX = dx + dw / 2, doorY = dy + dh / 2;
      const wash = svg.querySelector(".town-wash");
      wash.setAttribute("fill", shop.wash);
      const done = () => {
        onEnter(key);
        // Back here, the camera has stepped out again and the doors are shut.
        setTimeout(() => {
          svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
          wash.setAttribute("opacity", 0);
          svg.querySelector(".town-near").replaceChildren();
          svg.querySelectorAll(".town-leaf").forEach((leaf) => leaf.removeAttribute("transform"));
          svg.classList.remove("walking");
          frame.classList.remove("walking");
          if (life) life.walking(false);
          busy = false;
        }, 700);
      };
      if (reduceMotion) { done(); return; }
      svg.classList.add("walking");
      frame.classList.add("walking");
      svg.querySelector(".town-veil").classList.remove("on");
      if (life) life.walking(true);
      // The sharp close-up around the door, over the town and under the doors.
      svg.querySelector(".town-near").replaceChildren(svgImage(`${ART}${key}-door-${time()}.webp${V}`, closeup(key)));
      const doorZoom = DOOR_FILL * H / dh;
      // The camera, zoomed `zoom` times about the door, the door `pan` of the way to the middle of the view.
      const camera = (zoom, pan) => {
        const w = W / zoom, h = H / zoom;
        const cx = doorX - (doorX - W / 2) * (1 - pan) / zoom, cy = doorY - (doorY - H / 2) * (1 - pan) / zoom;
        svg.setAttribute("viewBox", [cx - w / 2, cy - h / 2, w, h].map((v) => v.toFixed(2)).join(" "));
      };
      // Up to the door, evenly in scale.
      await tween(APPROACH_MS, easeInOut, (e) => camera(Math.pow(doorZoom, e), e));
      // The leaves swing in on their hinges (squeezed toward the hinge as they turn away).
      const leaves = [...svg.querySelectorAll(`.town-leaf-${key}`)];
      const opening = tween(OPEN_MS, easeOut, (e) => {
        const turn = Math.cos((e * DOOR_SWING * Math.PI) / 180);
        leaves.forEach((leaf) => {
          const hinge = leaf.dataset.side === "1" ? dx + dw : dx;
          leaf.setAttribute("transform", `translate(${hinge} 0) scale(${turn.toFixed(3)} 1) translate(${-hinge} 0)`);
        });
      });
      await wait(OPEN_MS * 0.55);
      // Then a step inside, as the shop's colour washes in.
      await tween(STEP_IN_MS, easeIn, (e) => {
        camera(doorZoom * Math.pow(STEP_IN, e), 1);
        wash.setAttribute("opacity", e.toFixed(3));
      });
      await opening;
      done();
    }
    draw();
    // Day or night follows the page's theme.
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  /** A shop's building in the town, for the top of its page. */
  function building(key) {
    const box = document.createElement("div");
    box.className = "town-building";
    const svg = townSvg(time());
    svg.setAttribute("viewBox", buildingView(key).join(" "));
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `The ${SHOPS[key].name} building`);
    box.appendChild(svg);
    return box;
  }

  window.RobeTown = { SHOPS, WORLD, mount, building };
})();
