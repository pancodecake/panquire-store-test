/** Gives each rich text table its own horizontal scroll area. */
class RTEFormatter extends HTMLElement {
  connectedCallback() {
    for (const table of this.querySelectorAll('table')) {
      if (table.closest('rte-formatter') !== this || table.parentElement?.classList.contains('rte-table-wrapper')) continue;

      const wrapper = document.createElement('div');
      wrapper.className = 'rte-table-wrapper';
      table.before(wrapper);
      wrapper.append(table);
    }
  }
}

if (!customElements.get('rte-formatter')) {
  customElements.define('rte-formatter', RTEFormatter);
}
