import ApplicationAdapter from './application';

/**
 * The issue adapter
 *
 * @class IssueAdapter
 * @namespace Prometheus.Adapters
 * @extends ApplicationAdapter
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class IssueAdapter extends ApplicationAdapter {
    /**
     * A PATCH that moves an issue out of 'done' also sends isReopened = 1.
     *
     * @method extraUpdateAttributes
     * @param {Object} snapshot The issue's snapshot
     * @return {Object} { isReopened: 1 } when the issue is reopened, otherwise none
     * @public
     */
    extraUpdateAttributes(snapshot) {
        let changedAttributes = snapshot.changedAttributes();
        let moreUpdatedAttributes = {};
        if (changedAttributes.status
            && changedAttributes.status[0] === 'done' //old value
            && changedAttributes.status[1] !== 'done' //new value
        ) {
            moreUpdatedAttributes.isReopened = 1;
        }
        return moreUpdatedAttributes;
    }
}
