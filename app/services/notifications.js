/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import groupByIssue from 'prometheus/utils/notifications/group-by-issue';
import { peekOrPush, pushIfMissing } from 'prometheus/utils/live/collection';
import { recipientRecordFor } from 'prometheus/utils/notifications/recipient';

/**
 * Service for managing user notifications, including Hermes live sync for
 * `notification.created` scoped to `user:<currentUser.id>`.
 *
 * @class NotificationsService
 * @extends Service
 * @public
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class NotificationsService extends Service {
	/**
	 * Store service for data operations
	 * @type {Service}
	 * @public
	 */
	@service store;

	/**
	 * Current user service for user context
	 * @type {Service}
	 * @public
	 */
	@service currentUser;

	/**
	 * Router service for navigation events
	 * @type {Service}
	 * @public
	 */
	@service router;

	/**
	 * Intl service for internationalization
	 * @type {Service}
	 * @public
	 */
	@service intl;

	/**
	 * Hermes service for intent-based live events.
	 * @type {Service}
	 * @public
	 */
	@service hermes;

	/**
	 * @property toasts
	 * @type {Service}
	 */
	@service toasts;

	/**
	 * Array of user notifications
	 * @type {Array}
	 * @public
	 */
	@tracked notifications = [];

	/**
	 * Count of unread notifications
	 * @type {Number}
	 * @public
	 */
	@tracked unreadCount = 0;

	/**
	 * True briefly after notifications were marked read, so the header bell rings
	 * @type {Boolean}
	 * @public
	 */
	@tracked isBellRinging = false;

	/**
	 * Track the page size
	 * @type {Number}
	 * @public
	 */
	@tracked pageSize = 15;

	/**
	 * Whether the intent registration is active.
	 * @type {Boolean}
	 * @private
	 */
	_liveStarted = false;

	/**
	 * Disposer returned by hermes.register(); call to unsubscribe.
	 * @type {Function|null}
	 * @private
	 */
	_hermesDisposer = null;

	/**
	 * Constructor - initializes the BroadcastChannel for cross-tab sync
	 */
	constructor() {
		super(...arguments);
		this._broadcastChannel = new BroadcastChannel('notifications_sync');
		this._broadcastChannel.onmessage = (event) =>
			this._handleCrossTabMessage(event.data);
	}

	/**
	 * Loads one page of the current user's notifications. Page 1 (the default)
	 * replaces the list; later pages only append the notifications that are not
	 * listed yet and leave the listed ones as they are.
	 *
	 * @method loadNotifications
	 * @param {Object} paginationInfo - Object containing page, pageSize, etc.
	 * @public
	 * @async
	 * @returns {Promise<Object>} Returns object with items and metadata
	 */
	@action
	async loadNotifications(paginationInfo = {}) {
		if (!this.currentUser.user) {
			return { items: [] }; // No hasReachedEnd here
		}

		const page = paginationInfo.page ?? 1;
		const pageSize = paginationInfo.pageSize ?? this.pageSize;

		try {
			const { notifications, meta } = await this.loadPaginatedNotifications(
				page,
				pageSize
			);

			this.processLoadedNotifications(notifications, meta, page);

			return {
				items: notifications,
				meta
			};
		} catch (error) {
			console.error('Error loading notifications:', error);
			return { items: [] };
		}
	}

	/**
	 * Loads paginated notifications
	 * @method loadPaginatedNotifications
	 * @public
	 * @async
	 * @param {Number} page - Page number
	 * @param {Number} pageSize - Page size
	 * @returns {Promise<Object>} Object containing notifications and metadata
	 */
	async loadPaginatedNotifications(page, pageSize) {
		const options = {
			rels: 'recipientRecords',
			query: `((recipientRecords.userId : ${this.currentUser.user.id}))`,
			sort: 'Systemnotification.dateCreated',
			order: 'desc',
			limit: pageSize,
			page: page
		};

		const userNotifications = await this.store.query(
			'systemnotification',
			options
		);

		return {
			notifications: userNotifications.slice(),
			meta: userNotifications.meta
		};
	}

	/**
	 * Processes loaded notifications and updates the notification array
	 * @method processLoadedNotifications
	 * @public
	 * @param {Array} loadedNotifications New notifications to process
	 * @param {Object} meta Metadata from the API response
	 * @param {Number} page The page that was loaded
	 */
	processLoadedNotifications(loadedNotifications, meta, page) {
		if (meta?.unreadCount !== undefined) {
			this.unreadCount = meta.unreadCount;
		}

		// The first page replaces the list
		if (page === 1) {
			this.notifications = loadedNotifications;
			return;
		}

		// Later pages only append what is not listed yet
		const uniqueNotifications =
			this.deduplicateNotifications(loadedNotifications);
		this.notifications = [...this.notifications, ...uniqueNotifications];
		this.sortNotificationsByDate();
	}

	/**
	 * Removes duplicate notifications
	 * @method deduplicateNotifications
	 * @public
	 * @param {Array} newNotifications Notifications to deduplicate
	 * @returns {Array} Deduplicated notifications
	 */
	deduplicateNotifications(newNotifications) {
		return newNotifications.filter(
			(notification) =>
				!this.notifications.find(
					(existing) => existing.id === notification.id
				)
		);
	}

	/**
	 * Sorts notifications by date created (newest first)
	 * @method sortNotificationsByDate
	 * @public
	 */
	sortNotificationsByDate() {
		this.notifications.sort(
			(a, b) => new Date(b.dateCreated) - new Date(a.dateCreated)
		);
	}

	/**
	 * Marks a notification as read
	 * Updates the UI and recalculates unread count
	 *
	 * @method markAsRead
	 * @public
	 * @async
	 * @param {Object} notification - The notification to mark as read
	 * @returns {Promise<void>}
	 */
	@action
	async markAsRead(notification) {
		if (!notification) return;

		try {
			const recipientRecord = recipientRecordFor(notification, this.currentUser.user.id);

			if (recipientRecord && recipientRecord.isRead === '0') {
				recipientRecord.isRead = '1';
				document
					.querySelector(
						`[data-notification-id="${notification.id}"]`
					)
					?.classList.remove('unread-notification');
				try {
					await recipientRecord.save();
				} catch (error) {
					recipientRecord.isRead = '0';
					document
						.querySelector(
							`[data-notification-id="${notification.id}"]`
						)
						?.classList.add('unread-notification');
					throw error;
				}
				let response = this.store.adapterFor(
					'systemnotificationrecipient'
				).lastResponseMeta;
				this.unreadCount = response.unreadCount;

				this._broadcastChannel.postMessage({
					type: 'MARK_AS_READ',
					notificationId: notification.id,
					unreadCount: this.unreadCount
				});
			}
		} catch (error) {
			console.error('Error marking notification as read:', error);
			throw error;
		}
	}

	/**
	 * Notifications grouped by issue, in display order. Recomputed whenever the
	 * tracked notifications array is replaced.
	 *
	 * @property groupedNotifications
	 * @type {Array}
	 * @public
	 */
	get groupedNotifications() {
		return groupByIssue(this.notifications);
	}

	/**
	 * Indicates if the user has any unread notifications
	 * @type {Boolean}
	 * @public
	 */
	get hasUnreadNotifications() {
		return this.unreadCount > 0;
	}

	/**
	 * Turn the "working" toast into its result, or show the result on its own when there was no toast
	 * (an empty translation shows nothing).
	 *
	 * @method _settleToast
	 * @param {ToastMessage|null} toast
	 * @param {Object} options See ToastsService.show
	 * @private
	 */
	_settleToast(toast, options) {
		if (toast) {
			toast.update(options);
		} else {
			this.toasts.show(options);
		}
	}

	/**
	 * Marks all notifications as read by calling a REST endpoint
	 * Updates the UI after successful response
	 *
	 * @method markAllAsRead
	 * @public
	 * @async
	 * @returns {Promise<void>}
	 */
	@action
	async markAllAsRead() {
		let toast = this.toasts.show({
			kind: 'info',
			text: this.intl.t('views.app.notifications.markingAllAsRead'),
			duration: 0
		});
		try {
			// Get the adapter for systemnotification model to access the REST API
			const adapter = this.store.adapterFor(
				'systemnotificationrecipient'
			);

			// Use adapter's ajax method instead of raw fetch
			await adapter.ajax(
				`${adapter.host}/${adapter.namespace}/systemnotificationrecipient`,
				'POST',
				{
					data: {
						markAllAsRead: true,
						userId: this.currentUser.user.id
					}
				}
			);

			// Update local state - mark all loaded notifications as read
			this.notifications.forEach((notification) => {
				const recipientRecord = recipientRecordFor(notification, this.currentUser.user.id);

				if (recipientRecord) {
					recipientRecord.isRead = '1';
				}
			});

			// Update UI - remove unread-notification class from all notification elements
			document.querySelectorAll('.unread-notification').forEach((el) => {
				el.classList.remove('unread-notification');
			});

			// Update the unread count
			this.unreadCount = 0;

			this._broadcastChannel.postMessage({ type: 'MARK_ALL_AS_READ' });

			this._settleToast(toast, { kind: 'ok', text: this.intl.t('views.app.notifications.markAllAsReadSuccess'), duration: 3000 });
		} catch (error) {
			// An error toast stays until closed (floating-feedback rules), so it takes no duration.
			this._settleToast(toast, { kind: 'err', text: this.intl.t('views.app.notifications.markAllAsReadError') });
			console.error('Error marking all notifications as read:', error);
		}
	}

	/**
	 * Marks the current user's unread notifications about one parent entity
	 * (for example an issue that is being viewed) as read. Does nothing when
	 * there are no unread notifications. Failures are logged and swallowed,
	 * because viewing an entity must never show an error for this.
	 *
	 * @method markRelatedAsRead
	 * @public
	 * @async
	 * @param {String} relatedTo - The parent entity type, e.g. `issue`
	 * @param {String} relatedId - The parent entity id
	 * @returns {Promise<void>}
	 */
	@action
	markRelatedAsRead(relatedTo, relatedId) {
		if (!relatedTo || !relatedId || this.unreadCount === 0) {
			return Promise.resolve();
		}

		// Serialize the saves so a slow earlier response cannot restore an older unread count
		this._relatedReadQueue = (this._relatedReadQueue ?? Promise.resolve()).then(
			() => this._saveRelatedAsRead(relatedTo, relatedId)
		);
		return this._relatedReadQueue;
	}

	/**
	 * Saves the loaded unread recipient records of a parent entity through the store.
	 *
	 * @method _saveRelatedAsRead
	 * @private
	 * @async
	 * @param {String} relatedTo
	 * @param {String} relatedId
	 * @returns {Promise<void>}
	 */
	async _saveRelatedAsRead(relatedTo, relatedId) {
		try {
			const userId = this.currentUser.user?.id;
			const targets = this.notifications
				.filter(
					(n) =>
						n.relatedTo === relatedTo &&
						String(n.relatedId) === String(relatedId)
				)
				.map((n) => ({
					notificationId: n.id,
					record: recipientRecordFor(n, userId)
				}))
				.filter((t) => t.record && t.record.isRead === '0');

			if (targets.length === 0) return;

			const savedIds = [];
			try {
				for (const { notificationId, record } of targets) {
					record.isRead = '1';
					try {
						await record.save();
					} catch (error) {
						// Restore the unread state so a later view can retry
						record.isRead = '0';
						throw error;
					}
					savedIds.push(notificationId);
					this.unreadCount =
						this.store.adapterFor('systemnotificationrecipient')
							.lastResponseMeta?.unreadCount ?? this.unreadCount;
				}
			} catch (error) {
				console.error('Error marking related notifications as read:', error);
			}

			// Reconcile what was saved, even when a later save failed
			if (savedIds.length === 0) return;
			this._applyRelatedAsRead(relatedTo, relatedId, savedIds);

			this._broadcastChannel?.postMessage({
				type: 'MARK_RELATED_AS_READ',
				userId,
				relatedTo,
				relatedId,
				notificationIds: savedIds,
				unreadCount: this.unreadCount
			});

			this._ringBell();
		} catch (error) {
			console.error('Error marking related notifications as read:', error);
		}
	}

	/**
	 * Flips the loaded notifications of a parent entity to read and removes
	 * their unread class from the sidebar.
	 *
	 * @method _applyRelatedAsRead
	 * @private
	 * @param {String} relatedTo
	 * @param {String} relatedId
	 * @param {Array<String>} [notificationIds] - Only these notifications are flipped when given
	 */
	_applyRelatedAsRead(relatedTo, relatedId, notificationIds) {
		const only = notificationIds?.map(String);
		this.notifications
			.filter(
				(n) =>
					n.relatedTo === relatedTo &&
					String(n.relatedId) === String(relatedId) &&
					(!only || only.includes(String(n.id)))
			)
			.forEach((notification) => {
				const recipientRecord = recipientRecordFor(notification, this.currentUser.user?.id);
				if (recipientRecord) {
					recipientRecord.isRead = '1';
				}
				document
					.querySelector(`[data-notification-id="${notification.id}"]`)
					?.classList.remove('unread-notification');
			});
	}

	/**
	 * Sets `isBellRinging` for about a second so the header bell can animate.
	 *
	 * @method _ringBell
	 * @private
	 */
	_ringBell() {
		this.isBellRinging = true;
		clearTimeout(this._bellTimer);
		this._bellTimer = setTimeout(() => {
			this.isBellRinging = false;
		}, 1000);
	}

	/**
	 * Registers a Hermes intent for `notification.created` scoped to the
	 * current user. The scope key `user:<userId>` is placed in the projectId
	 * field so that the existing room convention routes only to this socket.
	 *
	 * @method startLiveSync
	 * @public
	 */
	@action
	startLiveSync() {
		if (this._liveStarted) {
			return;
		}

		let userId = this.currentUser.user?.id;
		if (!userId) {
			return;
		}

		this._hermesDisposer = this.hermes.register(
			this,
			'user:' + userId,
			{
				'notification.created': (envelope) => {
					this.onNotificationCreated(envelope);
				}
			}
		);
		this._liveStarted = true;
	}

	/**
	 * Disposes the intent registration.
	 *
	 * @method stopLiveSync
	 * @public
	 */
	@action
	stopLiveSync() {
		if (this._hermesDisposer) {
			this._hermesDisposer();
			this._hermesDisposer = null;
		}
		this._liveStarted = false;
	}

	/**
	 * Handles an incoming `notification.created` domain event from Hermes.
	 * Maps the envelope fields to the existing prepend/unread logic.
	 *
	 * Envelope shape:
	 *   { schemaVersion, eventId, eventName, projectId, resource: { type, id },
	 *     changes, meta: { recipientId, recipientUserId, actorName }, actorId }
	 *
	 * @method onNotificationCreated
	 * @param {Object} envelope
	 * @public
	 */
	onNotificationCreated(envelope) {
		if (!envelope || !envelope.resource?.id) {
			return;
		}

		let notificationId = envelope.resource.id;

		if (this.notifications.find((existing) => existing.id === notificationId)) {
			return;
		}

		// backend stores context as a JSON string; REST loads parse it via @attr('json'),
		// but live peekOrPush bypasses the serializer — normalize here so TagParser
		// can resolve {{User@}} / {{Issue@}} from userName / issueNumber.
		let changes = Object.assign({}, envelope.changes || {});
		if (typeof changes.context === 'string') {
			try {
				changes.context = JSON.parse(changes.context);
			} catch (e) {
				// leave as-is if malformed
			}
		}

		let notification = peekOrPush(
			this.store,
			'systemnotification',
			notificationId,
			changes
		);
		if (!notification) {
			return;
		}

		let recipientId = envelope.meta?.recipientId;
		if (recipientId) {
			let recipient = peekOrPush(
				this.store,
				'systemnotificationrecipient',
				recipientId,
				{
					systemNotificationId: notificationId,
					userId: this.currentUser.user?.id,
					isRead: '0'
				}
			);
			pushIfMissing(notification.recipientRecords, recipient);
		}

		this.notifications = [notification, ...this.notifications];
		this.unreadCount = this.unreadCount + 1;
	}

	/**
	 * Handles messages received from other tabs via BroadcastChannel.
	 * Mirrors state updates locally without re-calling the API.
	 *
	 * @method _handleCrossTabMessage
	 * @private
	 * @param {Object} data - Message payload from another tab
	 */
	_handleCrossTabMessage(data) {
		if (data.type === 'MARK_ALL_AS_READ') {
			this.notifications.forEach((notification) => {
				const recipientRecord = recipientRecordFor(notification, this.currentUser.user?.id);
				if (recipientRecord) {
					recipientRecord.isRead = '1';
				}
			});

			document.querySelectorAll('.unread-notification').forEach((el) => {
				el.classList.remove('unread-notification');
			});

			this.unreadCount = 0;
		} else if (data.type === 'MARK_AS_READ') {
			const notification = this.notifications.find(
				(n) => n.id === data.notificationId
			);

			if (notification) {
				const recipientRecord = recipientRecordFor(notification, this.currentUser.user?.id);
				if (recipientRecord) {
					recipientRecord.isRead = '1';
				}

				document
					.querySelector(
						`[data-notification-id="${data.notificationId}"]`
					)
					?.classList.remove('unread-notification');
			}

			this.unreadCount = data.unreadCount ?? Math.max(0, this.unreadCount - 1);
		} else if (data.type === 'MARK_RELATED_AS_READ') {
			if (data.userId !== this.currentUser.user?.id) return;
			this._applyRelatedAsRead(
				data.relatedTo,
				data.relatedId,
				data.notificationIds
			);
			this.unreadCount = data.unreadCount ?? this.unreadCount;
		}
	}

	/**
	 * Cleans up the BroadcastChannel and live listener when the service is destroyed
	 *
	 * @method willDestroy
	 * @public
	 */
	willDestroy() {
		super.willDestroy(...arguments);
		this._broadcastChannel?.close();
		clearTimeout(this._bellTimer);
		this.stopLiveSync();
	}
}
