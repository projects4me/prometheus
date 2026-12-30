/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import IntegrationOptionListService from 'prometheus/services/integration-option-list';
import IntegrationFieldListService from 'prometheus/services/integration-field-list';

/**
 * An option list service that does not wait between re-reads, so a test sees the choices at once.
 *
 * @class InstantOptionListService
 * @extends IntegrationOptionListService
 */
export class InstantOptionListService extends IntegrationOptionListService {
  delay() {
    return Promise.resolve();
  }
}

/**
 * A field list service that does not wait between re-reads.
 *
 * @class InstantFieldListService
 * @extends IntegrationFieldListService
 */
export class InstantFieldListService extends IntegrationFieldListService {
  delay() {
    return Promise.resolve();
  }
}

/**
 * Registers the instant service on the owner. Call it before anything looks the service up.
 *
 * @method useInstantOptionDelay
 * @param {Object} owner
 * @return {InstantOptionListService}
 */
export default function useInstantOptionDelay(owner) {
  owner.register('service:integration-option-list', InstantOptionListService);
  owner.register('service:integration-field-list', InstantFieldListService);
  return owner.lookup('service:integration-option-list');
}
