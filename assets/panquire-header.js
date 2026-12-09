(() => {
  const initialize = (scope = document) => {
    scope.querySelectorAll('.pq-model-menu').forEach((menu) => {
      if (menu.dataset.pqReady) return;
      menu.dataset.pqReady = 'true';
      const trigger = menu.querySelector('summary');
      const hover = matchMedia('(hover: hover) and (pointer: fine)');
      const desktopHover = () => hover.matches && Boolean(menu.closest('.pq-desktop-nav'));
      let timer;
      const open = () => {
        menu.parentElement.querySelectorAll(':scope > .pq-model-menu[open]').forEach((other) => {
          if (other !== menu) other.open = false;
        });
        clearTimeout(timer);
        menu.classList.remove('is-closing');
        menu.open = true;
      };
      const close = () => {
        clearTimeout(timer);
        menu.classList.add('is-closing');
        timer = setTimeout(() => { menu.open = false; menu.classList.remove('is-closing'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
      };
      menu.addEventListener('pointerenter', () => { if (desktopHover()) open(); });
      menu.addEventListener('pointerleave', () => { if (desktopHover() && !menu.contains(document.activeElement)) timer = setTimeout(close, 120); });
      menu.addEventListener('focusout', (event) => { if (!menu.contains(event.relatedTarget)) close(); });
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        if (menu.open && !(desktopHover() && event.detail > 0)) close();
        else open();
      });
      menu.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); trigger.focus(); close(); }
      });
    });
    scope.querySelectorAll('.pq-mobile-menu').forEach((menu) => {
      if (menu.dataset.pqReady) return;
      menu.dataset.pqReady = 'true';
      const trigger = menu.querySelector(':scope > summary');
      const panel = menu.querySelector(':scope > nav');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      let animation;
      const concealed = { opacity: '0', transform: 'translateY(-40px)', clipPath: 'inset(40px 0 -40px)' };
      const revealed = { opacity: '1', transform: 'translateY(0)', clipPath: 'inset(0 0 -40px)' };
      const setOpen = (open) => {
        const style = menu.open ? getComputedStyle(panel) : null;
        const from = style && animation ? { opacity: style.opacity, transform: style.transform, clipPath: style.clipPath } : menu.open ? revealed : concealed;
        if (animation) animation.cancel();
        menu.open = true;
        menu.classList.toggle('is-closing', !open);
        if (reduced.matches || !panel.animate) {
          menu.open = open;
          menu.classList.remove('is-closing');
          return;
        }
        animation = panel.animate([from, open ? revealed : concealed], {
          duration: open ? 220 : 160, easing: open ? 'cubic-bezier(.23,1,.32,1)' : 'ease', fill: 'both'
        });
        const current = animation;
        current.finished.then(() => {
          if (animation !== current) return;
          menu.open = open;
          menu.classList.remove('is-closing');
          current.cancel();
          animation = null;
        }).catch(() => {});
      };
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        setOpen(!menu.open || menu.classList.contains('is-closing'));
      });
      menu.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') { event.preventDefault(); trigger.focus(); setOpen(false); }
      });

    });
  };
  initialize();
  document.addEventListener('shopify:section:load', ({ target }) => initialize(target));
  document.addEventListener('pointerdown', ({ target }) => {
    for (const menu of document.querySelectorAll('.pq-mobile-menu[open]')) {
      if (!menu.contains(target)) menu.querySelector(':scope > summary').click();
    }
  });
})();
