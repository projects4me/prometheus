import openDetails from './open-details';
import steps from '../steps';
import { click } from '@ember/test-helpers';

export default function (assert) {
	return steps(assert).
		given('Conversation $conversationIndex is a vote thread with $agree agree votes and $disagree disagree votes', function (conversationIndex, agree, disagree) {
			let conversation = server.schema.conversationrooms.find(parseInt(conversationIndex));
			conversation.update({ roomType: 'vote', createdUser: 'creator-1', createdUserName: 'Creator 1' });
			let number = 0;
			let cast = (text, count) => {
				for (let i = 0; i < parseInt(count); i++) {
					number++;
					server.create('comment', {
						relatedTo: 'conversationrooms',
						relatedId: conversation.id,
						comment: text,
						createdUser: `voter-${number}`,
						createdUserName: `Voter ${number}`,
						dateCreated: `2026-01-01 10:00:${String(number).padStart(2, '0')}`
					});
				}
			};
			cast('I agree', agree);
			cast('I disagree', disagree);
			assert.ok(true, `Conversation ${conversationIndex} is a vote thread`);
		}).
		when('User opens the vote thread $conversationIndex from the latest conversations', async function (conversationIndex) {
			let conversation = server.schema.conversationrooms.find(parseInt(conversationIndex));
			await click(`[data-conversation-id="${conversation.id}"] a`);
			assert.ok(true, `User opens the vote thread ${conversationIndex}`);
		}).
		when('User votes "$side" on the open vote', async function (side) {
			await click(`[data-thread-vote] [data-btn="vote-${side}"]`);
			assert.ok(true, `User votes ${side}`);
		}).
		then('Vote body counts $agree agree and $disagree disagree votes, "$leaning" and the hint to vote', async function (agree, disagree, leaning) {
			await openDetails();
			assertTallies(assert, agree, disagree, leaning);
			assert.dom('[data-vote-status="hint"]').hasText("You haven't voted yet. Click a thumb to vote; one vote per person.");
		}).
		then('Vote body counts $agree agree and $disagree disagree votes, "$leaning" and "$status"', async function (agree, disagree, leaning, status) {
			await openDetails();
			assertTallies(assert, agree, disagree, leaning);
			assert.dom('[data-vote-status="voted"]').hasText(status);
		}).
		then('Vote body has no reply box and no linked issue box', async function () {
			await openDetails();
			assert.dom('[data-thread-reply]').doesNotExist('No reply box');
			assert.dom('[data-linked-issue-box]').doesNotExist('No linked issue box');
			assert.dom('[data-result-box].app-ui-box--success').exists('The result box is shown');
		}).
		then('Vote body thumbs are locked', function () {
			assert.dom('[data-btn="vote-agree"]').doesNotExist('The agree thumb is locked');
			assert.dom('[data-btn="vote-disagree"]').doesNotExist('The disagree thumb is locked');
		}).
		given('Conversation $conversationIndex is a discussion with comments by $count people', function (conversationIndex, count) {
			let conversation = server.schema.conversationrooms.find(parseInt(conversationIndex));
			conversation.update({ createdUser: 'creator-1', createdUserName: 'Creator 1' });
			for (let i = 1; i <= parseInt(count); i++) {
				// two comments per person: the person is listed once
				for (let j = 0; j < 2; j++) {
					server.create('comment', {
						relatedTo: 'conversationrooms',
						relatedId: conversation.id,
						comment: `Comment ${i}.${j}`,
						createdUser: `talker-${i}`,
						createdUserName: `Talker ${i}`,
						dateCreated: `2026-01-01 10:0${j}:${String(i).padStart(2, '0')}`
					});
				}
			}
			assert.ok(true, `Conversation ${conversationIndex} has comments by ${count} people`);
		}).
		then('Participants box lists $people', async function (people) {
			await openDetails();
			let ids = people.split(',').map((id) => id.trim());
			assert.dom('[data-participants-box] [data-member-link]').exists({ count: ids.length });
			ids.forEach((id, index) => {
				assert.dom(`[data-participants-box] [data-member-link]:nth-of-type(${index + 1})`).exists();
				assert.dom(`[data-participants-box] [data-member-link="${id}"]`).hasAttribute('href', `/app/user/${id}`);
			});
		}).
		then('Vote body lists $count votes', function (count) {
			assert.dom('[data-voter-count]').hasText(`${count} votes`);
			assert.dom('[data-voter]').exists({ count: parseInt(count) });
		});
}

/**
 * Asserts the tallies and the leaning of the open vote thread
 *
 * @param {Object} assert
 * @param {String} agree
 * @param {String} disagree
 * @param {String} leaning
 */
function assertTallies(assert, agree, disagree, leaning) {
	assert.dom('[data-vote-count="agree"]').hasText(String(agree));
	assert.dom('[data-vote-count="disagree"]').hasText(String(disagree));
	assert.dom('[data-vote-leaning]').hasText(leaning);
}
