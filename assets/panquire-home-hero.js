class PanquireHeroVideo extends HTMLElement {
  connectedCallback() {
    const video = this.querySelector('video');
    const button = this.querySelector('button');
    if (!video || !button) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const play = () => video.play().catch(() => {});
    const updateButton = () => {
      button.toggleAttribute('data-playing', !video.paused);
      button.setAttribute('aria-label', video.paused ? button.dataset.play : button.dataset.pause);
    };

    this.listeners = new AbortController();
    const options = { signal: this.listeners.signal };
    video.muted = true;
    video.addEventListener('play', updateButton, options);
    video.addEventListener('pause', updateButton, options);
    button.addEventListener('click', () => {
      if (video.paused) play();
      else video.pause();
    }, options);
    motion.addEventListener('change', () => {
      if (motion.matches) video.pause();
    }, options);

    updateButton();
    button.hidden = false;
    if (!motion.matches) play();
  }

  disconnectedCallback() {
    this.listeners?.abort();
  }
}

customElements.define('pq-hero-video', PanquireHeroVideo);
