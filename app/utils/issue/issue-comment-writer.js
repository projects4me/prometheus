/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Saves a comment on an issue. Comments live in the issue's conversation room, so an issue without one gets its
 * room first. Used by Issue::IssueDetails and Issue::QuickView.
 *
 * @method saveIssueComment
 * @param {Object} store The ember-data store
 * @param {Object} issue The issue the comment is on
 * @param {String} content The comment
 * @param {Array} [mentionedIssues] Issues mentioned in it, passed to the adapter
 * @return {Promise<Object>} the saved comment
 * @public
 */
export async function saveIssueComment(store, issue, content, mentionedIssues) {
    if (issue.get('conversationRoomId') == undefined) {
        let room = store.createRecord('conversationroom', {
            subject: 'Issue #' + issue.get('issueNumber'),
            description: issue.get('subject'),
            roomType: 'discussion',
            projectId: issue.get('projectId'),
            projectName: issue.get('project.name'),
            issueId: issue.get('id'),
            projectShortcode: issue.get('projectShortcode'),
            issueNumber: issue.get('issueNumber')
        });
        try {
            let saved = await room.save();
            issue.set('conversationRoomId', saved.get('id'));
        } catch (error) {
            if (room.get('isNew')) {
                room.unloadRecord();
            }
            throw error;
        }
    }

    let comment = store.createRecord('comment', {
        relatedId: issue.get('conversationRoomId'),
        relatedTo: 'conversationrooms',
        comment: content
    });
    try {
        return await comment.save({ adapterOptions: { mentionedIssues } });
    } catch (error) {
        if (comment.isNew) {
            comment.unloadRecord();
        }
        throw error;
    }
}
