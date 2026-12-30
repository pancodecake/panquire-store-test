class VideoStrip extends HTMLElement {
  connectedCallback() {
    const row = this.firstElementChild;
    const dialog = this.nextElementSibling;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const options = { signal: events.signal };
    let frame, last, width, pitch, count, visible;
    let offset = 0;
    const originals = [...row.children];

    // Wrap each card only while it is completely outside the viewport.
    function draw(time) {
      offset = (offset + Math.min(time - last, 64) * 0.026) % (pitch * count);
      last = time;
      for (let i = 0; i < count; i++) {
        const card = row.children[i];
        let x = i * pitch - offset;
        if (x < -pitch) x += count * pitch;
        const edge = Math.max(0, 1 - Math.min(x + pitch / 2, width - x - pitch / 2) / Math.min(width / 3, pitch));
        const bend = Math.min(1, edge) ** 2;
        const angle = (x + pitch / 2 < width / 2 ? 1 : -1) * bend * 24;
        card.style.transform = 'translate3d(' + (x - i * pitch) + 'px,0,0) perspective(950px) rotateY(' + angle + 'deg) scaleY(' + (1 - bend * 0.1) + ')';
      }
      frame = requestAnimationFrame(draw);
    }

    const update = () => {
      cancelAnimationFrame(frame);
      const moving = !motion.matches && !this.matches(':focus-within') && originals.length > 1;
      this.toggleAttribute('moving', moving);
      if (!moving) {
        originals.forEach(card => card.style.removeProperty('transform'));
        row.querySelectorAll('[aria-hidden]').forEach(copy => copy.remove());
        return;
      }
      this.scrollLeft = 0;
      width = this.clientWidth;
      pitch = originals[1].offsetLeft - originals[0].offsetLeft;
      if (!pitch) return;
      count = Math.max(1, Math.ceil((width + pitch) / (pitch * originals.length))) * originals.length;
      while (row.children.length > count) row.lastElementChild.remove();
      while (row.children.length < count) {
        const copy = originals[row.children.length % originals.length].cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a').forEach(link => link.tabIndex = -1);
        row.append(copy);
      }
      last = performance.now();
      if (visible && !dialog.open) draw(last);
    };
    this.addEventListener('mousedown', e => {
      if (e.target.closest('a')) e.preventDefault();
    }, options);
    this.addEventListener('focusin', e => {
      update();
      e.target.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, options);
    this.addEventListener('focusout', () => queueMicrotask(update), options);
    this.addEventListener('click', e => {
      const link = e.target.closest('[data-youtube]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const player = document.createElement('iframe');
      player.title = link.getAttribute('aria-label');
      player.allow = 'autoplay; fullscreen; picture-in-picture';
      player.src = 'https://www.youtube.com/embed/' + encodeURIComponent(link.dataset.youtube) + '?autoplay=1&playsinline=1';
      dialog.append(player);
      dialog.showModal();
      update();
    }, options);
    dialog.addEventListener('click', () => dialog.close(), options);
    dialog.addEventListener('close', () => {
      dialog.querySelector('iframe')?.remove();
      update();
    }, options);
    motion.addEventListener('change', update, options);
    const resize = new ResizeObserver(update);
    resize.observe(this);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(this);
    this.cleanup = () => {
      events.abort();
      resize.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }

  disconnectedCallback() {
    this.cleanup?.();
  }
}
customElements.define('pq-video-strip', VideoStrip);
