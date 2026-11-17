// The fox's voucher. Chase the fox in Robe Town all the way to the right-hand edge and she trots off,
// leaving a gift: 20% off the rent of one rental, once. It's kept in this browser (like the bag and the
// orders while Robe is in testing), applied at checkout in the web shop (shop.js), then used up.
// town-life.js calls RobeVoucher.foxGift() when she leaves.

(function () {
  "use strict";
  const KEY = "robeFoxVoucher", PERCENT = 20;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && v.code ? v : null; } catch (e) { return null; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const money = (n) => (Math.round(n * 100) % 100 ? n.toFixed(2) : String(Math.round(n)));
  const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const inShop = () => !!document.getElementById("shop-main");

  function code() {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    const r = new Uint32Array(4);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(r) : r.forEach((_, i) => { r[i] = Math.random() * 1e9; });
    r.forEach((n) => { s += abc[n % abc.length]; });
    return "FOX-" + s;
  }

  const api = {
    PERCENT,
    money,
    /** The voucher, if the fox has left one (used or not). */
    get: read,
    /** The voucher, if there is one still to use. */
    usable() { const v = read(); return v && !v.used ? v : null; },
    /** 20% of the rent (never of deposits or cleaning), to the penny. */
    discount(rent) { return Math.round(rent * PERCENT) / 100; },
    /** Spend it on an order: once only. */
    redeem(orderId) {
      const v = read();
      if (!v || v.used) return false;
      write(Object.assign(v, { used: true, usedOn: orderId, usedAt: new Date().toISOString() }));
      return true;
    },
    /** The fox has left: the first time, she leaves the voucher; after that, a reminder if it's unused. */
    foxGift() {
      let v = read();
      if (!v) {
        v = { code: code(), percent: PERCENT, issued: new Date().toISOString(), used: false };
        write(v);
        show(v);
      } else if (!v.used) toast(`You already have the fox's voucher: ${PERCENT}% off one rental, code ${v.code}.`);
    },
    show,
  };

  let open = null;
  function show(v) {
    if (open) return;
    const back = document.activeElement;
    const scrim = document.createElement("div");
    scrim.className = "voucher-scrim";
    const href = inShop() ? "#/bag" : "shop.html#/bag";
    scrim.innerHTML = `
      <div class="voucher" role="dialog" aria-modal="true" aria-labelledby="voucher-title" aria-describedby="voucher-desc">
        <button class="voucher-close" type="button" aria-label="Close">×</button>
        <svg class="voucher-stamp" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="3"/>
          <circle cx="32" cy="32" r="22.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 3"/>
          <ellipse cx="32" cy="38" rx="8.5" ry="7" fill="currentColor"/>
          <ellipse cx="21.5" cy="28" rx="3.6" ry="4.6" fill="currentColor" transform="rotate(-18 21.5 28)"/>
          <ellipse cx="28" cy="22" rx="3.6" ry="4.8" fill="currentColor" transform="rotate(-6 28 22)"/>
          <ellipse cx="36" cy="22" rx="3.6" ry="4.8" fill="currentColor" transform="rotate(6 36 22)"/>
          <ellipse cx="42.5" cy="28" rx="3.6" ry="4.6" fill="currentColor" transform="rotate(18 42.5 28)"/>
        </svg>
        <p class="voucher-kicker">A gift from the fox</p>
        <h2 id="voucher-title"><span class="voucher-big">${v.percent}% off</span> <span class="voucher-what">one rental</span></h2>
        <p id="voucher-desc" class="voucher-desc">You chased her all the way to the edge of Robe Town, so she left you this. It takes ${v.percent}% off the rent of your next rental, once.</p>
        <div class="voucher-tear" aria-hidden="true"></div>
        <div class="voucher-code"><span class="voucher-code-label">Your code</span><strong>${v.code}</strong>
          <button class="voucher-copy" type="button">Copy</button></div>
        <a class="voucher-go" href="${href}">Shop with it</a>
        <p class="voucher-small">One use · off the rent, not deposits or cleaning · applied at checkout</p>
      </div>
      <div class="voucher-confetti" aria-hidden="true"></div>`;
    document.body.appendChild(scrim);
    open = scrim;
    if (!still) {
      const box = scrim.querySelector(".voucher-confetti");
      const colours = ["#5B2A86", "#FF8FB8", "#E0629A", "#F2C46B", "#FFF7EC", "#C9A8F0"];  // Robe's plum, blush, rose, gold, cream, lilac
      for (let i = 0; i < 34; i++) {
        const c = document.createElement("i");
        const a = (i / 34) * Math.PI * 2 + Math.random() * 0.3, d = 160 + Math.random() * 220;
        c.style.cssText = `--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * 0.8 - 60).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;`
          + `background:${colours[i % colours.length]};animation-delay:${(0.12 + Math.random() * 0.12).toFixed(2)}s;${i % 3 ? "" : "border-radius:50%;"}`;
        box.appendChild(c);
      }
    }
    const close = () => {
      if (!open) return;
      scrim.classList.add("closing");
      document.removeEventListener("keydown", onKey, true);
      setTimeout(() => scrim.remove(), still ? 0 : 220);
      open = null;
      if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {}
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (e.key === "Tab") {  // keep focus inside the voucher while it's open
        const f = [...scrim.querySelectorAll("button, a[href]")];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey, true);
    scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });
    scrim.querySelector(".voucher-close").addEventListener("click", close);
    scrim.querySelector(".voucher-go").addEventListener("click", () => setTimeout(close, 0));
    const copy = scrim.querySelector(".voucher-copy");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(v.code); copy.textContent = "Copied"; }
      catch (e) {
        const r = document.createRange(); r.selectNodeContents(scrim.querySelector(".voucher-code strong"));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); copy.textContent = "Selected";
      }
    });
    setTimeout(() => scrim.querySelector(".voucher-go").focus({ preventScroll: true }), still ? 0 : 380);
  }

  function toast(text) {
    const t = document.createElement("div");
    t.className = "voucher-toast";
    t.setAttribute("role", "status");
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("gone"), 4200);
    setTimeout(() => t.remove(), 4700);
  }

  window.RobeVoucher = api;
})();
