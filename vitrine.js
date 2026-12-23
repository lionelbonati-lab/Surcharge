/* Le câble se remplit avec la page, et chaque accumulateur s'allume quand sa section arrive. */
(() => {
  const jus = document.querySelector('.cable i');
  const page = document.querySelector('main');
  let prevu = false;
  const suit = () => {
    prevu = false;
    const r = page.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.62 - r.top) / r.height));
    jus.style.transform = `scaleY(${p})`;
  };
  const demande = () => { if (!prevu) { prevu = true; requestAnimationFrame(suit); } };
  addEventListener('scroll', demande, { passive: true });
  addEventListener('resize', demande);
  suit();
  const io = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < 0)),
    { rootMargin: '0px 0px -38% 0px' });
  document.querySelectorAll('.accu').forEach(a => io.observe(a));
})();
