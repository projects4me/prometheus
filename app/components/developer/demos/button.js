import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

/**
 * Component Library demo of AppUi::Button: every variant and size, icons, full width, the busy state of an async
 * click, and a segmented control.
 *
 * @class DeveloperDemosButton
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosButtonComponent extends Component {
    variants = ['default', 'primary', 'success', 'danger', 'danger-solid', 'link', 'ghost'];
    sizes = ['md', 'sm', 'xs'];
    views = ['List', 'Timeline'];

    @tracked variant = 'primary';
    @tracked size = 'md';
    @tracked view = 'List';

    @action setField(field, value) {
        this[field] = value;
    }

    @action setView(view) {
        this.view = view;
    }

    @action reset() {
        this.variant = 'primary';
        this.size = 'md';
        this.view = 'List';
    }

    @action logged(log, what) {
        log(what);
    }

    @action slow() {
        return new Promise(resolve => setTimeout(resolve, 1500));
    }
}
