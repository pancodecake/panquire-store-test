if (!customElements.get('pq-events-carousel')) {
  customElements.define('pq-events-carousel', class extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('.pq-home-events__track');
      this.button = this.querySelector('.pq-home-events__pause');

      if (this.track.children.length <= 4 || window.Shopify?.designMode) return;

      this.events = new AbortController();
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.motion.addEventListener('change', () => this.schedule(), { signal: this.events.signal });

      this.button.hidden = false;
      this.button.addEventListener('click', () => {
        this.paused = !this.paused;
        this.button.textContent = this.paused ? 'Resume fair photos' : 'Pause fair photos';
        this.schedule();
      }, { signal: this.events.signal });

      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.schedule();
      });
      this.observer.observe(this);
    }

    disconnectedCallback() {
      this.observer?.disconnect();
      this.events?.abort();
      this.visible = false;
      clearTimeout(this.timer);
      this.animation?.cancel();
    }

    get canPlay() {
      return this.visible && !this.paused && !this.motion.matches;
    }

    schedule() {
      clearTimeout(this.timer);
      if (!this.canPlay) {
        this.animation?.cancel();
      } else if (!this.advancing) {
        this.timer = setTimeout(() => this.advance(), 3800);
      }
    }

    async advance() {
      this.advancing = true;
      const columns = Number(getComputedStyle(this).getPropertyValue('--fair-columns'));
      const incoming = Array.from(this.track.children).slice(-columns);

      try {
        await Promise.allSettled(incoming.map(slide => {
          const photo = slide.querySelector('img');
          if (!photo) return;
          photo.loading = 'eager';
          return photo.decode();
        }));
        if (!this.canPlay) return;

        this.track.prepend(...incoming);
        const distance = this.track.children[columns].offsetTop;
        this.animation = this.track.animate(
          [{ transform: `translateY(-${distance}px)` }, { transform: 'translateY(0)' }],
          { duration: 720, easing: 'cubic-bezier(.22, .7, .3, 1)' }
        );
        await Promise.allSettled([this.animation.finished]);
      } finally {
        this.animation = null;
        this.advancing = false;
        this.schedule();
      }
    }
  });
}
