/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { docassistRefusal } from 'prometheus/utils/docs/docassist-refusal';

/**
 * Asks Clio for something on a doc by creating a Docassist request in Gaia. Gaia answers 202 and the result
 * arrives in the doc as suggestions, so a request has no result to wait for; a refusal comes back as a message
 * for the person.
 *
 * @class DocassistService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class DocassistService extends Service {
  @service store;
  @service intl;

  /**
   * Creates the request.
   *
   * @method request
   * @param {Object} options
   * @param {String} options.docId
   * @param {String} options.projectId
   * @param {String} options.kind ask or review
   * @param {String} [options.prompt] The question, for ask
   * @param {String[]} [options.blockIds] The blocks it is about; none means the whole doc
   * @return {Promise<{ok: Boolean, message: String, record: Docassist}>} `message` is the readable refusal when `ok` is false; `record` is the saved request when `ok`
   */
  async request({ docId, projectId, kind, prompt, blockIds }) {
    let attributes = { docId, projectId, kind, blockIds: blockIds ?? [] };
    if (kind === 'ask') {
      attributes.prompt = prompt;
    }
    let record = this.store.createRecord('docassist', attributes);
    try {
      await record.save();
      return { ok: true, message: '', record };
    } catch (error) {
      record.unloadRecord();
      let { key, values } = docassistRefusal(error);
      return { ok: false, message: this.intl.t(`components.docs.clio.refusals.${key}`, values) };
    }
  }
}
