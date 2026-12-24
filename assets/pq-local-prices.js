import { currencyForCountry } from './pq-country-currencies.js';

const priceSelector = '[data-pq-usd-cents]';
const quoteLifetime = 24 * 60 * 60 * 1000;
const maxQuoteAge = 7 * quoteLifetime;

function validRate(quote, currency) {
  const age = Date.now() - Date.parse(quote?.date);
  return quote?.base === 'USD' && quote.quote === currency &&
    Number.isFinite(quote.rate) && quote.rate > 0 && age >= 0 && age < maxQuoteAge;
}

async function exchangeRate(currency) {
  const key = 'panquire.fx.USD.' + currency;
  let cached;
  try {
    cached = JSON.parse(localStorage.getItem(key));
  } catch {
    // Conversion also works when storage is disabled.
  }

  if (validRate(cached?.quote, currency) && Date.now() - cached.checkedAt < quoteLifetime) {
    return cached.quote.rate;
  }

  try {
    const response = await fetch('https://api.frankfurter.dev/v2/rate/USD/' + currency, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error('Exchange rate unavailable');
    const quote = await response.json();
    if (!validRate(quote, currency)) throw new Error('Exchange rate expired');
    try {
      localStorage.setItem(key, JSON.stringify({ quote, checkedAt: Date.now() }));
    } catch {
      // A valid quote can still be used on this page.
    }
    return quote.rate;
  } catch {
    return validRate(cached?.quote, currency) ? cached.quote.rate : null;
  }
}

export function roundedLocalAmount(cents, rate) {
  const amount = cents * rate / 100;
  // Pick the power of ten closest to five USD in local currency.
  const denomination = 10 ** Math.max(0, Math.round(Math.log10(5 * rate)));
  // Use normal currency precision for smaller amounts.
  return Math.abs(amount) >= denomination * 10
    ? Math.round(amount / denomination) * denomination
    : amount;
}

async function showLocalPrices() {
  const market = document.querySelector('[data-pq-checkout-currency]');
  const currency = currencyForCountry(document.documentElement.dataset.country);
  if (market?.dataset.pqCheckoutCurrency !== 'USD' || currency === 'USD') return;

  const rate = await exchangeRate(currency);
  if (!rate) return;

  const locale = document.documentElement.lang || 'en';
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 0,
  });
  const symbol = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(0).find((part) => part.type === 'currency')?.value;

  const currencyLabel = market.querySelector('[data-pq-currency-symbol]');
  currencyLabel.textContent = symbol || currency;

  function renderPrice(price) {
    const rawAmount = price.dataset.pqUsdCents;
    const cents = Number(rawAmount);
    if (!rawAmount || !Number.isSafeInteger(cents)) return;
    const display = '≈ ' + formatter.format(roundedLocalAmount(cents, rate));
    if (price.textContent === display) return;
    price.textContent = display;
    price.classList.add('pq-local-estimate');
    if (price.hasAttribute('data-pq-estimate-only')) price.hidden = false;
  }

  document.querySelectorAll(priceSelector).forEach(renderPrice);
  // Shopify replaces prices and cart sections as customers change variants or quantities.
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.target.matches?.(priceSelector)) renderPrice(record.target);
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(priceSelector)) renderPrice(node);
        node.querySelectorAll(priceSelector).forEach(renderPrice);
      }
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-pq-usd-cents'],
  });
}

if (typeof document !== 'undefined') showLocalPrices();
