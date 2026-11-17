// Comic pages: slam each panel in as it scrolls into view, a beat apart.
(function () {
  var cards = document.querySelectorAll('.comic .story-card');
  if (!('IntersectionObserver' in window)) { cards.forEach(function (c) { c.classList.add('comic-in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.setProperty('--slam', (n++ * 110) + 'ms');
      e.target.classList.add('comic-in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.25 });
  cards.forEach(function (c) { io.observe(c); });
})();
