if (!customElements.get('pq-explore')) {
  customElements.define('pq-explore', class extends HTMLElement {
    connectedCallback() {
      const cards = [...this.querySelectorAll('.pq-explore__card')];
      if (cards.length < 2 || this.hasAttribute('data-ready')) return;
      this.setAttribute('data-ready', '');
      const bikes = this.querySelectorAll('.pq-explore__bike');
      const details = this.querySelectorAll('.pq-explore__info');
      const arrows = this.querySelector('.pq-explore__arrows');
      let current = 0;

      const select = index => {
        current = (index + cards.length) % cards.length;
        cards.forEach((card, i) => {
          const active = i === current;
          card.toggleAttribute('data-active', active);
          card.setAttribute('aria-pressed', String(active));
          details[i].hidden = !active;
          bikes[i].setAttribute('aria-hidden', String(!active));
        });
        this.querySelector('[role=status]').textContent = cards[current].innerText;
      };

      cards.forEach((card, i) => {
        card.setAttribute('role', 'button');
        card.setAttribute('aria-pressed', String(i === current));
        card.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          select(i);
        });
        card.addEventListener('keydown', event => {
          if (event.key === ' ') {
            event.preventDefault();
            select(i);
          }
        });
      });
      arrows.hidden = false;
      arrows.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => select(current + Number(button.dataset.step)));
      });
    }
  });
}
