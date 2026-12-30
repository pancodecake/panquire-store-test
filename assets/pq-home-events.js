if (!customElements.get('pq-events-carousel')) {
  customElements.define('pq-events-carousel', class extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('.pq-home-events__track');
      this.photos = Array.from(this.track.children);
      if (this.photos.length <= 4 || window.Shopify?.designMode) return;

      this.events = new AbortController();
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.motion.addEventListener('change', () => this.updateMotion(), { signal: this.events.signal });

      this.intersection = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.updateMotion();
      });
      this.resize = new ResizeObserver(() => this.updateMotion());
      this.intersection.observe(this);
      this.resize.observe(this);
    }

    disconnectedCallback() {
      this.intersection?.disconnect();
      this.resize?.disconnect();
      this.events?.abort();
      this.animation?.cancel();
      this.animation = null;
      this.copies?.forEach(copy => copy.remove());
      this.copies = null;
      this.visible = false;
    }

    updateMotion() {
      if (this.motion.matches) {
        this.animation?.cancel();
        this.animation = null;
        return;
      }
      if (!this.visible) {
        this.animation?.pause();
        return;
      }

      // An even number of frames keeps the repeated sequence aligned in the two-column layout.
      const count = this.photos.length;
      const loopEnd = count % 2 === 0 ? count : count * 2;
      if (!this.copies) {
        this.copies = Array.from({ length: loopEnd }, (_, index) => {
          const copy = this.photos[index % count].cloneNode(true);
          copy.setAttribute('aria-hidden', 'true');
          return copy;
        });
        this.track.append(...this.copies);
      }

      const start = this.photos[0].getBoundingClientRect().top;
      const distance = this.track.children[loopEnd].getBoundingClientRect().top - start;
      const pixelsPerSecond = 26;
      const duration = distance / pixelsPerSecond * 1000;
      if (duration <= 0) return;

      if (!this.animation || this.duration !== duration) {
        const phase = this.animation ? (this.animation.currentTime % this.duration) / this.duration : 0;
        this.animation?.cancel();
        this.animation = this.track.animate(
          [{ transform: `translateY(-${distance}px)` }, { transform: 'translateY(0)' }],
          { duration, iterations: Infinity, easing: 'linear' }
        );
        this.animation.currentTime = phase * duration;
        this.duration = duration;
      }
      if (this.animation.playState === 'paused') this.animation.play();
    }
  });
}
