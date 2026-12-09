(() => {
  const dialog = document.getElementById('panquire-demo-cart');
  const trigger = document.querySelector('[data-demo-cart-open]');
  if (!dialog || !trigger) return;
  let quantity = 1;
  const find = name => dialog.querySelector('[data-cart-' + name + ']');
  const money = amount => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount * quantity) + ' USD';
  const render = () => {
    find('count').textContent = quantity;
    find('quantity').value = quantity;
    find('minus').disabled = quantity <= 1;
    find('regular').textContent = money(3970);
    find('price').textContent = money(2699);
    find('subtotal').textContent = money(2699);
    find('filled').hidden = quantity === 0;
    find('empty').hidden = quantity !== 0;
  };
  const change = value => { quantity = Math.max(0, Math.min(99, value)); render(); };
  trigger.addEventListener('click', () => dialog.showModal());
  find('close').addEventListener('click', () => dialog.close());
  find('minus').addEventListener('click', () => change(quantity - 1));
  find('plus').addEventListener('click', () => change(quantity + 1));
  find('remove').addEventListener('click', () => { change(0); find('reset').focus(); });
  find('reset').addEventListener('click', () => { change(1); find('plus').focus(); });
  if (new URLSearchParams(location.search).get('cart') === 'open') dialog.showModal();
})();
