class PanquireHomeReviews extends HTMLElement {
  connectedCallback() {
    if (window.Shopify?.designMode) {
      this.initialize();
      return;
    }

    // Keep the native scroll layout until the carousel is close to the viewport.
    this.observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) this.initialize();
    }, { rootMargin: '600px 0px' });
    this.observer.observe(this);
    this.addEventListener('focusin', this.initialize, { once: true });
  }

  initialize = () => {
    this.observer?.disconnect();
    this.removeEventListener('focusin', this.initialize);
    const track = this.querySelector('.pq-home-reviews__track');
    const controls = this.querySelector('.pq-home-reviews__controls');
    const cards = track ? [...track.children] : [];
    if (!controls || cards.length < 2) return;

    this.events?.abort();
    this.events = new AbortController();
    const options = { signal: this.events.signal };
    const rtl = getComputedStyle(track).direction === 'rtl';
    let current = 0;
    let touchStart;

    const show = (index) => {
      current = (index + cards.length) % cards.length;
      const previous = (current - 1 + cards.length) % cards.length;
      const next = (current + 1) % cards.length;
      cards.forEach((card, position) => {
        card.dataset.position = position === current ? 'active' : position === previous ? 'previous' : position === next ? 'next' : 'hidden';
        card.setAttribute('aria-hidden', String(position !== current));
      });
    };

    show(0);
    this.dataset.ready = '';
    controls.hidden = false;
    controls.addEventListener('click', (event) => {
      const button = event.target.closest('[data-step]');
      if (button) show(current + Number(button.dataset.step));
    }, options);
    track.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1));
    }, options);
    track.addEventListener('touchstart', (event) => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { ...options, passive: true });
    track.addEventListener('touchend', (event) => {
      const end = event.changedTouches[0];
      if (!touchStart || !end) return;
      const x = end.clientX - touchStart.clientX;
      const y = end.clientY - touchStart.clientY;
      if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) show(current + (x < 0 ? 1 : -1) * (rtl ? -1 : 1));
      touchStart = null;
    }, { ...options, passive: true });
    this.addEventListener('shopify:block:select', (event) => {
      const index = cards.indexOf(event.target.closest('.pq-home-reviews__card'));
      if (index >= 0) show(index);
    }, options);
  };

  disconnectedCallback() {
    this.observer?.disconnect();
    this.removeEventListener('focusin', this.initialize);
    this.events?.abort();
  }
}

if (!customElements.get('pq-home-reviews')) {
  customElements.define('pq-home-reviews', PanquireHomeReviews);
}
