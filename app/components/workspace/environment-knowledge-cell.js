/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * The length of the short commit id.
 *
 * @property SHORT_COMMIT_LENGTH
 * @type Number
 */
const SHORT_COMMIT_LENGTH = 7;

/**
 * The date format of tables (docs/ui/design-system.md, "13 Oct '26").
 *
 * @property TABLE_DATE_FORMAT
 * @type String
 */
const TABLE_DATE_FORMAT = "D MMM 'YY";

/**
 * The Mnemosyne cell of a repository on the workspace Environment tab: whether a credential is set and the latest
 * index build. Read only; it only displays the status it is given.
 *
 * @class WorkspaceEnvironmentKnowledgeCellComponent
 * @namespace Prometheus.Components.Workspace
 * @extends Component
 *
 * @example
 * <Workspace::EnvironmentKnowledgeCell @state="loaded" @status={{status}} @onRetry={{this.reload}} />
 */
export default class WorkspaceEnvironmentKnowledgeCellComponent extends Component {
    /**
     * The date format of the cell
     *
     * @property dateFormat
     * @type String
     */
    dateFormat = TABLE_DATE_FORMAT;

    /**
     * Whether the status is loading
     *
     * @property isLoading
     * @type Boolean
     */
    get isLoading() {
        return this.args.state === 'loading' || this.args.state === 'idle';
    }

    /**
     * Whether Mnemosyne could not be reached
     *
     * @property isUnavailable
     * @type Boolean
     */
    get isUnavailable() {
        return this.args.state === 'unavailable';
    }

    /**
     * The credential part; a repository missing from the response has no credential
     *
     * @property credential
     * @type Object
     */
    get credential() {
        return this.args.status?.credential || { set: false, updatedAt: null };
    }

    /**
     * The index part; a repository missing from the response is not indexed
     *
     * @property index
     * @type Object
     */
    get index() {
        return this.args.status?.index || { indexedAt: null, indexedCommit: null, lastBuild: null };
    }

    /**
     * Whether the last build failed
     *
     * @property buildFailed
     * @type Boolean
     */
    get buildFailed() {
        return this.index.lastBuild?.status === 'failed';
    }

    /**
     * Whether an index build has succeeded
     *
     * @property isIndexed
     * @type Boolean
     */
    get isIndexed() {
        return Boolean(this.index.indexedAt);
    }

    /**
     * The short id of the indexed commit
     *
     * @property shortCommit
     * @type String
     */
    get shortCommit() {
        return (this.index.indexedCommit || '').slice(0, SHORT_COMMIT_LENGTH);
    }
}
