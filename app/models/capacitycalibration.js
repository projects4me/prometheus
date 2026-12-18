/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The capacitycalibration model: one benchmark of what this installation can sustain. A POST starts one (Gaia
 * stores it `queued` and runs it as a job); it is read until its status leaves queued and running.
 *
 * @class Capacitycalibration
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class CapacitycalibrationModel extends Model {
    /**
     * queued, running, done, skipped (the core was under pressure) or failed
     *
     * @property status
     * @for Capacitycalibration
     * @public
     */
    @attr('string') status;

    /**
     * The JSON of a done calibration: lanes, dbWritesPerHour, dbConnections and measuredAt
     *
     * @property result
     * @for Capacitycalibration
     * @public
     */
    @attr() result;

    /**
     * @property dateCreated
     * @for Capacitycalibration
     * @public
     */
    @attr('string') dateCreated;
}
