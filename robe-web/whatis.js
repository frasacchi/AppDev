// How it works and Why Robe: each drawn scene plays while it's on screen (styles.css .story-card.play)
// and rests when it isn't; the map's parcel sets off along its route the first time it's seen.
// Everything stands still with Reduce Motion.
(function () {
  "use strict";
  const cards = document.querySelectorAll(".story-card");
  if (!cards.length) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const travel = (card) => {
    const motion = card.querySelector("animateMotion");
    if (motion && !still) { try { motion.beginElement(); } catch (e) {} }
  };
  if (still || !("IntersectionObserver" in window)) {
    cards.forEach((card) => {
      card.classList.add("in", "play");
      const parcel = card.querySelector(".parcel");
      if (parcel && still) parcel.setAttribute("transform", "translate(73.5 155)");
      if (!still) travel(card);
    });
    return;
  }
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const card = e.target;
      if (e.isIntersecting) {
        if (!card.classList.contains("in")) { card.classList.add("in"); setTimeout(() => travel(card), 350); }
        card.classList.add("play");
      } else card.classList.remove("play");
    });
  }, { threshold: 0.25 });
  cards.forEach((card) => watch.observe(card));
})();
