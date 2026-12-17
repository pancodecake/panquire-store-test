(() => {
  const formatters = new Map();
  const locale = document.documentElement.lang || 'en-US';
  const decimal = new Intl.NumberFormat(locale).formatToParts(1.1).find(part => part.type === 'decimal')?.value;
  const units = {
    'km/h': [1 / 1.609344, 'mph', 1],
    kph: [1 / 1.609344, 'mph', 1],
    km: [1 / 1.609344, 'miles', 1],
    kg: [1 / 0.45359237, 'lb', 1],
    mm: [1 / 25.4, 'in', 2],
    cm: [1 / 2.54, 'in', 2],
    m: [1 / 0.3048, 'ft', 2],
    nm: [0.7375621493, 'lb-ft', 1],
    w: [1 / 745.699872, 'hp', 1],
    kw: [1000 / 745.699872, 'hp', 1]
  };

  const amount = String.raw`(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)*)`;
  const separator = String.raw`\s*(?:×|x|–|—|-|to|/)\s*`;
  const metric = String.raw`km\s*/\s*h|kph|km|kg|mm|cm|m|n\s*[·⋅.]?\s*m|kw|w`;
  const imperial = String.raw`mph|mi(?:les?)?|lbs?\.?|lb[ -]ft|in(?:ches)?|ft|yd|hp`;
  const expression = new RegExp(
    String.raw`(?<![\p{L}\d.,])(${amount}(?:${separator}${amount})*)[\t \u00a0\u202f]*-?(\s*)(${metric})(?![\p{L}\d])(?:\s*\(((?:(?:about|approx\.?|approximately)\s+)?)(${amount})\s*(${imperial})\))?`,
    'giu'
  );

  function readNumber(value) {
    const compact = value.replace(/[ \u00a0\u202f]/g, '');
    const dot = compact.lastIndexOf('.');
    const comma = compact.lastIndexOf(',');
    if (dot >= 0 && comma >= 0) {
      return Number(dot > comma ? compact.replaceAll(',', '') : compact.replaceAll('.', '').replace(',', '.'));
    }
    if (/^\d{1,3}(,\d{3})+$/.test(compact)) return Number(compact.replaceAll(',', ''));
    if (decimal === ',' && /^\d{1,3}(\.\d{3})+$/.test(compact)) return Number(compact.replaceAll('.', ''));
    return Number(compact.replace(',', '.'));
  }

  function format(value, maximumFractionDigits) {
    if (!formatters.has(maximumFractionDigits)) {
      formatters.set(maximumFractionDigits, new Intl.NumberFormat(locale, { maximumFractionDigits }));
    }
    return formatters.get(maximumFractionDigits).format(value);
  }

  function convertText(text) {
    return text.replace(expression, (match, values, _space, unit, qualifier, alternate, alternateUnit) => {
      const key = unit.toLowerCase().replace(/[\s·⋅.]/g, '');
      const [factor, label, digits] = units[key];
      const readings = values.split(new RegExp(separator, 'i')).map(readNumber);
      if (readings.some(value => !Number.isFinite(value))) return match;
      // Keep an existing parenthetical US equivalent when it agrees with the source.
      const alias = alternateUnit?.toLowerCase().replace(/[. -]/g, '');
      const equivalent = { mph: 'mph', mile: 'miles', miles: 'miles', mi: 'miles', lb: 'lb', lbs: 'lb', lbft: 'lb-ft', in: 'in', inches: 'in', ft: 'ft', hp: 'hp' };
      const value = readings[0] * factor;
      if (readings.length === 1 && equivalent[alias] === label && Math.abs(readNumber(alternate) - value) <= 0.51) {
        return qualifier + format(readNumber(alternate), digits) + ' ' + label;
      }
      const converted = values.replace(new RegExp(amount, 'g'), number => format(readNumber(number) * factor, digits));
      const suffix = alternate === undefined ? '' : ` (${qualifier}${alternate} ${alternateUnit})`;
      return converted + ' ' + (label === 'miles' && readings.length === 1 && format(value, digits) === format(1, digits) ? 'mile' : label) + suffix;
    });
  }

  // Preserve merchant HTML and the SI values consumed by scripts and structured data.
  const excluded = 'script, style, template, noscript, textarea, select, pre, code, [contenteditable]';
  const displayAttributes = ['title', 'aria-label', 'alt'];
  const attributeSelector = displayAttributes.map(attribute => `[${attribute}]`).join(',');
  function updateText(node) {
    if (node.parentElement?.closest(excluded)) return;
    const converted = convertText(node.data);
    if (converted !== node.data) node.data = converted;
  }

  function updateAttributes(element) {
    if (element.closest(excluded)) return;
    for (const attribute of displayAttributes) {
      const original = element.getAttribute(attribute);
      if (original === null) continue;
      const converted = convertText(original);
      if (converted !== original) element.setAttribute(attribute, converted);
    }
  }

  function updateSubtree(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      updateText(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.closest(excluded)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, entry => {
      if (entry.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      return entry.matches(excluded) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    });
    while (walker.nextNode()) {
      const entry = walker.currentNode;
      const converted = convertText(entry.data);
      if (converted !== entry.data) entry.data = converted;
    }
    updateAttributes(node);
    node.querySelectorAll(attributeSelector).forEach(updateAttributes);
  }

  updateSubtree(document.body);
  // Shopify replaces section and cart markup in place after buyer interactions.
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') updateText(record.target);
      else if (record.type === 'attributes') updateAttributes(record.target);
      else for (const node of record.addedNodes) updateSubtree(node);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: displayAttributes });
})();
