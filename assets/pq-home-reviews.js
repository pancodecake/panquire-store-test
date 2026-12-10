class PanquireHomeReviews extends HTMLElement {
  connectedCallback() {
    const track = this.querySelector('.pq-home-reviews__track');
    const controls = this.querySelector('.pq-home-reviews__controls');
    if (!track || !controls || track.children.length < 2) return;

    this.events?.abort();
    this.events = new AbortController();
    controls.hidden = false;
    controls.addEventListener('click', (event) => {
      const button = event.target.closest('[data-step]');
      if (!button) return;

      const cards = [...track.children];
      const bounds = track.getBoundingClientRect();
      const midpoint = bounds.left + bounds.width / 2;
      const offset = (card) => {
        const rect = card.getBoundingClientRect();
        return rect.left + rect.width / 2 - midpoint;
      };
      const nearest = cards.reduce((best, card, index) =>
        Math.abs(offset(card)) < Math.abs(offset(cards[best])) ? index : best, 0);
      const next = (nearest + Number(button.dataset.step) + cards.length) % cards.length;
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: offset(cards[next]), behavior: reducedMotion ? 'instant' : 'smooth' });
    }, { signal: this.events.signal });
  }

  disconnectedCallback() {
    this.events?.abort();
  }
}

if (!customElements.get('pq-home-reviews')) {
  customElements.define('pq-home-reviews', PanquireHomeReviews);
}
