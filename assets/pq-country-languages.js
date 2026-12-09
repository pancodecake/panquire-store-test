// National languages by speaker share from Unicode CLDR 48.2 territoryInfo.
const groups = [
  ['am', 'ET'],
  ['ar', 'AE BH EG EH IQ JO KW LB LY MR OM PS QA SA SY YE'],
  ['ar en', 'SD'],
  ['ar fr', 'DZ TD TN'],
  ['ar fr tzm', 'MA'],
  ['ar zdj wni fr', 'KM'],
  ['az az-Cyrl', 'AZ'],
  ['bg', 'BG'],
  ['bi en fr', 'VU'],
  ['bn', 'BD'],
  ['bs bs-Cyrl hr sr sr-Latn', 'BA'],
  ['ca', 'AD'],
  ['cs', 'CZ'],
  ['da', 'DK'],
  ['de', 'AT DE'],
  ['de gsw', 'LI'],
  ['de gsw fr it', 'CH'],
  ['dv', 'MV'],
  ['dz', 'BT'],
  ['el', 'GR'],
  ['el tr', 'CY'],
  ['en', 'AC AG AI AU BB BM BS BZ CC CK CQ CX DG DM FK FM GB GD GG GH GI GM GS GY IO JE JM KN KY LC LR MP MS NA NF PN SB SH SL SS TA TC TT UM US VC VG VI ZA ZM'],
  ['en ch', 'GU'],
  ['en fil', 'PH'],
  ['en fr', 'CA'],
  ['en ga', 'IE'],
  ['en gil', 'KI'],
  ['en gv', 'IM'],
  ['en hif fj', 'FJ'],
  ['en mh', 'MH'],
  ['en mi', 'NZ'],
  ['en na', 'NR'],
  ['en niu', 'NU'],
  ['en nl', 'SX'],
  ['en ny', 'MW'],
  ['en ss', 'SZ'],
  ['en tn', 'BW'],
  ['en yo', 'NG'],
  ['en zh-CN ms ta', 'SG'],
  ['es', 'AR CL CO CR CU DO EA ES GT HN IC MX NI PA SV UY VE'],
  ['es en', 'PR'],
  ['es fr pt', 'GQ'],
  ['es qu', 'EC PE'],
  ['es qu ay', 'BO'],
  ['et', 'EE'],
  ['fa', 'IR'],
  ['fa ps', 'AF'],
  ['fi sv', 'FI'],
  ['fo', 'FO'],
  ['fr', 'BF BJ BL CD CG CI FR GA GF GN GP MC MF ML MQ NC NE PM RE TF TG WF YT'],
  ['fr ar', 'DJ'],
  ['fr en', 'CM MU SC'],
  ['fr lb de', 'LU'],
  ['fr ty', 'PF'],
  ['gn es', 'PY'],
  ['he ar', 'IL'],
  ['hi en', 'IN'],
  ['hr', 'HR'],
  ['ht fr', 'HT'],
  ['hu', 'HU'],
  ['hy', 'AM'],
  ['id', 'ID'],
  ['is', 'IS'],
  ['it', 'IT SM VA'],
  ['ja', 'JP'],
  ['ka', 'GE'],
  ['kl', 'GL'],
  ['km', 'KH'],
  ['ko', 'KP KR'],
  ['ky ru', 'KG'],
  ['lo', 'LA'],
  ['lt', 'LT'],
  ['lv', 'LV'],
  ['mg fr en', 'MG'],
  ['mk', 'MK'],
  ['mn', 'MN'],
  ['ms', 'MY'],
  ['ms ms-Arab', 'BN'],
  ['mt en', 'MT'],
  ['my', 'MM'],
  ['nb', 'SJ'],
  ['nb no nn', 'NO'],
  ['ne', 'NP'],
  ['nl', 'BQ NL SR'],
  ['nl fr de', 'BE'],
  ['nl pap', 'AW'],
  ['no', 'BV'],
  ['pap nl', 'CW'],
  ['pau en', 'PW'],
  ['pl', 'PL'],
  ['pt', 'AO CV GW MZ ST'],
  ['pt tet', 'TL'],
  ['pt-BR', 'BR'],
  ['pt-PT', 'PT'],
  ['rn fr en', 'BI'],
  ['ro', 'MD RO'],
  ['ru', 'RU'],
  ['ru be', 'BY'],
  ['ru kk', 'KZ'],
  ['rw en fr', 'RW'],
  ['sg fr', 'CF'],
  ['si ta', 'LK'],
  ['sk', 'SK'],
  ['sl', 'SI'],
  ['sm en', 'AS WS'],
  ['sn en nd', 'ZW'],
  ['so ar', 'SO'],
  ['sq', 'AL'],
  ['sq sr sr-Latn', 'XK'],
  ['sr sr-Latn', 'RS'],
  ['sr-Latn', 'ME'],
  ['st en', 'LS'],
  ['sv', 'AX SE'],
  ['sw en', 'KE TZ UG'],
  ['tg', 'TJ'],
  ['th', 'TH'],
  ['ti en ar', 'ER'],
  ['tk', 'TM'],
  ['tkl en', 'TK'],
  ['to en', 'TO'],
  ['tpi en ho', 'PG'],
  ['tr', 'TR'],
  ['tvl en', 'TV'],
  ['uk ru', 'UA'],
  ['und', 'AQ CP HM'],
  ['ur en', 'PK'],
  ['uz uz-Cyrl', 'UZ'],
  ['vi', 'VN'],
  ['wo fr', 'SN'],
  ['zh-CN', 'CN'],
  ['zh-TW en', 'HK'],
  ['zh-TW nan-Hant hak-Hant', 'TW'],
  ['zh-TW yue pt', 'MO'],
];

const byCountry = new Map(groups.flatMap(([languages, countries]) =>
  countries.split(' ').map(country => [country, languages.toLowerCase().split(' ')])
));

const recommended = new Map([
  ['US GB CA AU NZ IE ZA IN SH', 'en'], ['DE', 'de'], ['BR', 'pt-br'],
  ['MX ES', 'es'], ['PL', 'pl'], ['IT', 'it'], ['AE', 'ar'], ['FR', 'fr'],
  ['ID', 'id'], ['JP', 'ja'], ['KR', 'ko'], ['PK', 'ur'], ['VN', 'vi'],
  ['RO', 'ro'], ['SE', 'sv'], ['TR', 'tr'], ['RU', 'ru'], ['CN', 'zh-cn'],
].flatMap(([countries, locale]) => countries.split(' ').map(code => [code, locale])));

export function languageForCountry(country, available, preference = '', browserLanguages = []) {
  const codes = available.filter(Boolean);
  const normalized = new Map(codes.map(code => [code.toLowerCase(), code]));
  const saved = normalized.get(preference.toLowerCase());
  if (saved) return saved;

  const recommendation = recommended.get(country);
  const candidates = byCountry.get(country) ?? [];
  const preferences = [recommendation, ...candidates, ...browserLanguages, 'en'].filter(Boolean);

  for (const preference of preferences) {
    const language = preference.toLowerCase();
    if (normalized.has(language)) return normalized.get(language);
    const base = language.split('-')[0];
    if (normalized.has(base)) return normalized.get(base);
    // Keep explicit regional/script variants distinct when only the other variant is published.
    if (language === base) {
      const variant = codes.find(code => code.toLowerCase().startsWith(base + '-'));
      if (variant) return variant;
    }
  }
  return codes[0] ?? '';
}
