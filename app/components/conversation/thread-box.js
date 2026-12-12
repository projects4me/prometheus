import AppComponent from 'prometheus/components/app';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { postToast } from 'prometheus/utils/ui/post-toast';
import { isUpVote, reactionOf, reactionScore } from 'prometheus/utils/conversation/thread-reaction';

/**
 * The thread box of the thread page: the thread's header and description, with the body chosen by room type
 * (discussion comments, vote tallies and voters)
 *
 * @class ConversationThreadBoxComponent
 * @namespace Prometheus.Components
 * @extends AppComponent
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class ConversationThreadBoxComponent extends AppComponent {
    /**
     * Whether the edit thread modal is shown
     *
     * @property showEditConversationModal
     * @type Boolean
     * @private
     */
    @tracked showEditConversationModal = false;

    /**
     * Whether the delete confirmation is shown
     *
     * @property showDeleteConversationModal
     * @type Boolean
     * @private
     */
    @tracked showDeleteConversationModal = false;

    @service acl;

    @service viewport;

    /**
     * Guards against a second delete while one is pending
     *
     * @property deleting
     * @type Boolean
     * @private
     */
    deleting = false;

    /**
     * Whether the thread's up / down votes are locked (the user may not comment)
     *
     * @property votesLocked
     * @type Boolean
     * @public
     */
    get votesLocked() {
        return !this.acl.checkAccess('comment.create');
    }

    /**
     * The up minus down votes of the thread
     *
     * @property voteScore
     * @type Number
     * @public
     */
    get voteScore() {
        return reactionScore(this.args.entity?.votes);
    }

    /**
     * The current user's vote: `up`, `down` or null
     *
     * @property myVote
     * @type String
     * @public
     */
    get myVote() {
        let mine = reactionOf(this.args.entity?.votes, this.currentUser?.user?.id);
        return mine ? (isUpVote(mine) ? 'up' : 'down') : null;
    }

    /**
     * The score with thousands separators
     *
     * @property voteScoreText
     * @type String
     * @public
     */
    get voteScoreText() {
        return this.voteScore.toLocaleString('en-US');
    }

    get votedUp() {
        return this.myVote === 'up';
    }

    get votedDown() {
        return this.myVote === 'down';
    }

    /**
     * Sends an up or down vote
     *
     * @method vote
     * @param {String} direction `up` or `down`
     * @public
     */
    @action vote(direction) {
        return this.args.toggleVote?.(this.args.entity.id, direction);
    }

    /**
     * Whether the thread is a vote
     *
     * @property isVote
     * @type Boolean
     * @public
     */
    get isVote() {
        return this.args.entity?.roomType === 'vote';
    }

    /**
     * Whether the thread is a discussion
     *
     * @property isDiscussion
     * @type Boolean
     * @public
     */
    get isDiscussion() {
        return this.args.entity?.roomType === 'discussion';
    }

    /**
     * Whether the current user started the thread
     *
     * @property isOwnConversation
     * @type Boolean
     * @public
     */
    get isOwnConversation() {
        if (!this.args.entity || !this.currentUser?.user) {
            return false;
        }
        return this.args.entity.createdUser === this.currentUser.user.id;
    }

    /**
     * Shows the edit thread modal
     *
     * @method showEditConversationDialog
     * @public
     */
    @action showEditConversationDialog() {
        this.showEditConversationModal = true;
    }

    /**
     * Hides the edit thread modal
     *
     * @method removeEditConversationModal
     * @public
     */
    @action removeEditConversationModal() {
        if (this.isDestroyed || this.isDestroying) return;
        this.showEditConversationModal = false;
    }

    /**
     * Whether the user may delete threads
     *
     * @property canDelete
     * @type Boolean
     * @public
     */
    get canDelete() {
        return this.acl.checkAccess('conversationroom.delete');
    }

    /**
     * Closes the menu, then runs the chosen action
     *
     * @method menuAction
     * @param {Function} close closes the dropdown
     * @param {Function} handler the chosen menu action
     * @public
     */
    @action menuAction(close, handler) {
        close();
        return handler.call(this);
    }

    @action showDeleteDialog() {
        this.showDeleteConversationModal = true;
    }

    @action removeDeleteDialog() {
        if (this.isDestroyed || this.isDestroying) return;
        this.showDeleteConversationModal = false;
    }

    /**
     * Deletes the thread after the confirmation; the page goes back to the list
     *
     * @method deleteThread
     * @public
     */
    @action async deleteThread() {
        if (this.deleting) return;
        this.deleting = true;
        this.removeDeleteDialog();
        try {
            await this.args.onDeleteConversation?.(this.args.entity);
            if (this.isDestroying || this.isDestroyed) return;
            postToast(this.intl, 'views.app.conversation.thread.delete.deleted');
        } catch (error) {
            Logger.error('ConversationThreadBoxComponent::deleteThread - Error:', error);
            if (this.isDestroying || this.isDestroyed) return;
            postToast(this.intl, 'views.app.conversation.thread.delete.error', 'error');
        } finally {
            this.deleting = false;
        }
    }

    /**
     * Copies the link to this thread to the clipboard and tells the user
     *
     * @method copyLink
     * @public
     */
    @action async copyLink() {
        try {
            await navigator.clipboard.writeText(window.location.href);
            if (this.isDestroying || this.isDestroyed) return;
            postToast(this.intl, 'views.app.conversation.comment.copyLink.copied');
        } catch (error) {
            Logger.error('ConversationThreadBoxComponent::copyLink - Error:', error);
            if (this.isDestroying || this.isDestroyed) return;
            postToast(this.intl, 'views.app.conversation.comment.copyLink.failed', 'error');
        }
    }
}
