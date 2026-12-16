// Brand in column A, tier in column B, row 1 is the header. Columns E:F are left alone.
const TIERS = ['Good', 'Better', 'Best', 'Specialty'];

// The page on GitHub Pages calls this. Deploy with "Execute as: Me", "Who has access: Anyone".
function doPost(e) {
  let out;
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'lookup') out = lookup(d.brand);
    else if (d.action === 'list') out = { rows: rows_().rows.map(r => ({ brand: r.brand, tier: r.tier })) };
    else if (d.action === 'save') out = { message: save(d.brand, d.tier, d.pin) };
    else out = { error: 'Unknown action.' };
  } catch (err) {
    out = { error: 'Something went wrong. Try again.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

const norm = s => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

function rows_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const values = sheet.getRange(1, 1, sheet.getLastRow(), 2).getValues();
  const rows = values.slice(1)
    .map((v, i) => ({ row: i + 2, brand: String(v[0]).trim(), tier: String(v[1]).trim() }))
    .filter(r => r.brand);
  return { sheet, rows };
}

// Matches the whole name or either side of a slash alias.
const matches_ = (brand, q) => [brand, ...brand.split('/')].some(n => norm(n) === q);

function lookup(query) {
  const q = norm(query);
  if (!q) return { found: [], close: [] };
  const { rows } = rows_();
  const pick = r => ({ brand: r.brand, tier: r.tier });
  const found = rows.filter(r => matches_(r.brand, q)).map(pick);
  const close = found.length || q.length < 3 ? []
    : rows.filter(r => norm(r.brand).includes(q)).slice(0, 5).map(pick);
  return { found, close };
}

function save(brand, tier, pin) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const fails = Number(cache.get('fails') || 0);
    if (fails >= 5) return 'Too many wrong PINs. Wait 10 minutes.';
    const real = PropertiesService.getScriptProperties().getProperty('PIN');
    if (!real || String(pin) !== real) {
      cache.put('fails', String(fails + 1), 600);
      return 'Wrong PIN.';
    }
    brand = String(brand).trim();
    if (!norm(brand) || brand.length > 60 || /^[=+\-@]/.test(brand)) return 'Check the brand name.';
    if (!TIERS.includes(tier)) return 'Pick a tier.';

    const { sheet, rows } = rows_();
    const hits = rows.filter(r => matches_(r.brand, norm(brand)));
    if (hits.length > 1) return 'More than one row matches. Fix it in the sheet.';
    const row = hits.length ? hits[0].row : (rows.length ? rows[rows.length - 1].row + 1 : 2);
    const name = hits.length ? hits[0].brand : brand;
    sheet.getRange(row, 1, 1, 2).setValues([[name, tier]]);
    SpreadsheetApp.flush();
    return sheet.getRange(row, 2).getValue() === tier ? name + ' is now ' + tier + '.' : 'That did not save.';
  } finally {
    lock.releaseLock();
  }
}
