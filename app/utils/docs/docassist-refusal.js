/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const KEYS = {
  user_rate: 'userRate',
  project_rate: 'projectRate',
  user_budget: 'userBudget',
  project_budget: 'projectBudget',
  ai_disabled: 'aiDisabled',
  ai_mode_off: 'aiModeOff',
  doc_locked: 'docLocked',
  ares_unavailable: 'aresUnavailable',
  ares_refused: 'aresRefused',
};

/**
 * The translation key (under `components.docs.clio.refusals`) and values of the message for a refused Docassist
 * create. `error` is the adapter error of the save: its first entry carries the reason Gaia gave (`meta.reason`,
 * and `meta.limit` for a rate or budget limit). Anything unknown reads as the generic message.
 *
 * @method docassistRefusal
 * @param {Error} error
 * @return {{key: String, values: Object}}
 */
export function docassistRefusal(error) {
  let entry = error?.errors?.[0];
  let reason = entry?.meta?.reason ?? entry?.detail;
  let limit = entry?.meta?.limit;
  let key = Object.hasOwn(KEYS, reason) ? KEYS[reason] : 'generic';
  return { key, values: { limit: limit ?? '' } };
}
