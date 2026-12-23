/* MercaTax IVU PR — persisted-state compatibility guard.
 * Runs before src/app.js so legacy browser state cannot prevent the UI from booting.
 */
(function normalizeMercaTaxPersistedState(root) {
  'use strict';

  const STORAGE_KEY = 'mt_ai_state';
  const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

  function currentMonth() {
    return new Date().toISOString().slice(0, 7);
  }

  let raw;
  try {
    raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
  } catch (_) {
    return;
  }
  if (!raw) return;

  let state;
  try {
    state = JSON.parse(raw);
  } catch (_) {
    // src/app.js already has a safe parser for malformed JSON. Do not overwrite it here.
    return;
  }

  if (!state || typeof state !== 'object' || Array.isArray(state)) return;

  let changed = false;

  // Versions through 1.0.1 silently saved this exact, empty example business.
  // Do not touch records with sales, edited details or other businesses. A
  // one-time marker also preserves a business intentionally named MercaTax PR.
  if (state.businessSetupReviewed !== true && Array.isArray(state.businesses) && Array.isArray(state.sales)) {
    const example = state.businesses[0];
    const defaults = ['gmail', 'merchantNo', 'ein', 'phone', 'email', 'address'];
    const allowed = ['id', 'name', 'muni', ...defaults];
    if (state.businesses.length === 1 && state.sales.length === 0 && !state.business &&
        example && typeof example.id === 'string' && example.id === state.currentBusinessId &&
        example.name === 'MercaTax PR' && example.muni === 'San Juan' &&
        defaults.every(key => example[key] === '') &&
        Object.keys(example).every(key => allowed.includes(key))) {
      state.businesses = [];
      state.currentBusinessId = null;
    }
    state.businessSetupReviewed = true;
    changed = true;
  }

  // Older web builds allowed annual/non-month tokens such as "all". The certified
  // runtime now requires YYYY-MM and otherwise throws before the vNext screen is activated.
  if (!MONTH_RE.test(String(state.selectedMonth || ''))) {
    state.selectedMonth = currentMonth();
    changed = true;
  }

  // Keep old partial states bootable without deleting valid user records.
  if (state.sales !== undefined && !Array.isArray(state.sales)) {
    state.sales = [];
    changed = true;
  }

  if (!changed) return;

  try {
    root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Storage can be unavailable in private/restricted contexts; app.js will use its normal fallback.
  }
}(globalThis));
