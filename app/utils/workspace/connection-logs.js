/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The outcome filters of the Deliveries tab, the first is the default
 *
 * @property DELIVERY_FILTERS
 * @type String[]
 */
export const DELIVERY_FILTERS = ['all', 'failed', 'ok'];

/**
 * The status filters of the Inbox tab, the first is the default
 *
 * @property INBOX_FILTERS
 * @type String[]
 */
export const INBOX_FILTERS = ['all', 'received', 'processed', 'ignored'];

export const LOG_PAGE_SIZE = 25;

/**
 * The outcome values that mean the call worked
 *
 * @property SUCCESS_OUTCOMES
 * @type String[]
 */
const SUCCESS_OUTCOMES = ['ok'];

/**
 * @method pageOf
 * @param {*} value
 * @return {Number} the page number, at least 1
 */
function pageOf(value) {
  return Math.max(1, Number(value) || 1);
}

/**
 * The query of one page of the deliveries of a connection, newest first
 *
 * @method buildDeliveriesRequest
 * @param {String} connectionId
 * @param {Object} values `{ outcome, page }`
 * @return {Object} the `store.query` options, without the limit
 */
export function buildDeliveriesRequest(connectionId, values = {}) {
  let query = `(Integrationdelivery.connectionId : ${connectionId})`;
  if (values.outcome === 'ok') {
    query += ' AND (Integrationdelivery.outcome : ok)';
  } else if (values.outcome === 'failed') {
    query += ' AND (Integrationdelivery.outcome !: ok)';
  }
  return {
    query,
    sort: 'Integrationdelivery.createdAt',
    order: 'DESC',
    page: pageOf(values.page),
  };
}

/**
 * The query of one page of the webhooks a connection received, newest first
 *
 * @method buildInboxRequest
 * @param {String} connectionId
 * @param {Object} values `{ status, page }`
 * @return {Object} the `store.query` options, without the limit
 */
export function buildInboxRequest(connectionId, values = {}) {
  let query = `(Integrationinbox.connectionId : ${connectionId})`;
  if (INBOX_FILTERS.includes(values.status) && values.status !== 'all') {
    query += ` AND (Integrationinbox.status : ${values.status})`;
  }
  return {
    query,
    sort: 'Integrationinbox.receivedAt',
    order: 'DESC',
    page: pageOf(values.page),
  };
}

/**
 * Whether the delivery succeeded
 *
 * @method isSuccess
 * @param {Object} delivery
 * @return {Boolean}
 */
export function isSuccess(delivery) {
  return SUCCESS_OUTCOMES.includes(delivery?.outcome);
}

/**
 * The tag variant of a failed delivery's error class: warning for the ones a retry fixes, else danger
 *
 * @method errorVariant
 * @param {String} errorClass
 * @return {String}
 */
export function errorVariant(errorClass) {
  return ['rate_limited', 'timeout'].includes(errorClass)
    ? 'warning'
    : 'danger';
}

/**
 * The duration as "340 ms" or "2.1 s"
 *
 * @method formatDuration
 * @param {Number} ms
 * @return {String} empty when there is none
 */
export function formatDuration(ms) {
  if (ms === null || ms === undefined || ms === '') {
    return '';
  }
  let value = Number(ms);
  if (Number.isNaN(value)) {
    return '';
  }
  return value >= 1000
    ? `${(value / 1000).toFixed(1)} s`
    : `${Math.round(value)} ms`;
}

/**
 * The text a delivery row shows for what came back: the error, else the response excerpt
 *
 * @method excerptOf
 * @param {Object} delivery
 * @return {String}
 */
export function excerptOf(delivery) {
  return delivery?.error || delivery?.responseExcerpt || '';
}
