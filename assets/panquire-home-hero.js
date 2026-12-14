class PanquireHeroVideo extends HTMLElement {
  async connectedCallback() {
    const video = this.querySelector('video');
    const poster = this.querySelector('img');
    if (!video || !poster) return;

    this.listeners?.abort();
    this.listeners = new AbortController();
    const { signal } = this.listeners;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    let inView = false;

    const updatePlayback = () => {
      const lowData = connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType);
      if (inView && !motion.matches && !lowData) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    video.muted = true;
    video.addEventListener('playing', () => this.setAttribute('data-playing', ''), { signal });
    motion.addEventListener('change', () => {
      if (motion.matches) this.removeAttribute('data-playing');
      updatePlayback();
    }, { signal });
    connection?.addEventListener('change', updatePlayback, { signal });

    // Let the high-priority poster paint before starting the video download.
    await poster.decode().catch(() => {});
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (signal.aborted) return;

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    });
    observer.observe(this);
    signal.addEventListener('abort', () => {
      observer.disconnect();
      video.pause();
    }, { once: true });
  }

  disconnectedCallback() {
    this.listeners?.abort();
  }
}

customElements.define('pq-hero-video', PanquireHeroVideo);
