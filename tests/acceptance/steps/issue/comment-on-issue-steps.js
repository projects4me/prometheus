import steps from '../steps';
import { click, fillIn } from '@ember/test-helpers';

export const when = function () {
    return [
        {
            "User add a comment having description $commentDescription": (assert) => async function (commentDescription) {
                let contentEditableDiv = document.querySelector('div.conversation-ui-comment-composer__field div[contenteditable="true"]');
                let postBtn = document.querySelector('div.conversation-ui-comment-composer__field button.app-ui-button--primary');
                await fillIn(contentEditableDiv, commentDescription);
                await click(postBtn);
                assert.ok(true, "User clicks on add button");
            }
        },
    ];
}

export const then = function () {
    return [
        {
            "$userName has created a comment": (assert, ctx) => async function (userName) {
                assert.dom(document.querySelector('div.conversation-ui-comment-frame a.conversation-ui-comment-frame__name')).hasText(userName);
            }
        },
        {
            "Comment having description $commentDescription is created": (assert) => async function (commentDescription) {
                assert.dom(document.querySelector('div.conversation-ui-comment-frame__body p')).hasText(commentDescription)
            }
        },
    ];
}

export default function (assert) {
    return steps(assert);
}