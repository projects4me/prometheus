/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusCreateController from "prometheus/controllers/prometheus/create";
import window from "ember-window-mock";
import { computed, action } from "@ember/object";
import { tracked } from "@glimmer/tracking";
import { service } from "@ember/service";
import { inject as controller } from '@ember/controller';
import { confirmToast } from 'prometheus/utils/ui/confirm-toast';
import { statusUpdateErrorMessage } from 'prometheus/utils/user/status-update-error';
import * as dates from 'prometheus/utils/date';
import { toArray } from 'prometheus/utils/array/to-array';

/**
 * This controller is used to manage the user detail/page view
 *
 * @class AppUserPageController
 * @namespace Prometheus.Controllers
 * @module App.Users
 * @extends Prometheus
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppUserPageController extends PrometheusCreateController {
    @service language;
    @service profilePicture;
    @service toasts;

    /**
     * The controller of the user browser, reloaded after the open user is deleted.
     *
     * @property userBrowser
     * @type {AppUserController}
     * @public
     */
    @controller('app.user') userBrowser;

    /**
     * Switches the open user between active and inactive; the switch waits until the user is saved.
     *
     * @method changeUserStatus
     * @param {Event} evt
     * @public
     */
    @action
    async changeUserStatus(evt) {
        let user = this.model;
        let switchEl = evt.target;
        let previousStatus = user.accountStatus;

        user.set('accountStatus', switchEl.checked ? 'active' : 'inactive');
        switchEl.disabled = true;

        try {
            await user.save();
        } catch (error) {
            user.rollbackAttributes();
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            switchEl.checked = previousStatus === 'active';
            this.toasts.show({
                kind: 'error',
                text: statusUpdateErrorMessage(error, this.intl.t('views.app.user.management.list.statusUpdateFailed'))
            });
        } finally {
            switchEl.disabled = false;
        }
    }

    /**
     * Deletes the open user after a toast confirmation. The browser reloads its page without the user and opens the
     * first listed user.
     *
     * @method deleteUser
     * @param {Prometheus.Models.User} user
     * @public
     */
    @action
    deleteUser(user) {
        let moduleTranslated = this.intl.t('global.module.singular.user');

        let deleting = confirmToast(this.toasts, {
            text: this.intl.t('views.app.module.list.delete.message', {
                moduleName: moduleTranslated,
                name: user.name, htmlSafe: true }),
            actionLabel: this.intl.t('views.app.module.list.delete.confirmDelete', {
                moduleName: moduleTranslated, htmlSafe: true }).toString(),
            onConfirm: () => {
                deleting.update({
                    text: this.intl.t('views.app.module.list.delete.deleting', { moduleName: moduleTranslated }),
                    kind: 'info',
                    duration: 0
                });

                return user.destroyRecord().then(() => {
                    deleting.update({
                        text: this.intl.t('views.app.module.list.delete.deleted', { moduleName: moduleTranslated }),
                        kind: 'success',
                        duration: 3000
                    });
                    return this.userBrowser.userDeleted();
                }, (error) => {
                    user.rollbackAttributes();
                    deleting.update({
                        text: statusUpdateErrorMessage(error, this.intl.t('views.app.module.list.delete.error', { moduleName: moduleTranslated })),
                        kind: 'error',
                        duration: 4000
                    });
                });
            }
        });
    }

    /**
     * Yup schema metadata for the inline-editable fields on the user page.
     * Each field corresponds to an attribute editable inline, with the same
     * validation rules that would apply on the create form.
     *
     * @property metadata
     * @type {Object}
     * @public
     */
    metadata = {
        sections: [
            {
                name: "userPage",
                fields: [
                    {
                        name: "name",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "title",
                        validations: {
                            default: {
                                type: "string",
                                rules: [],
                            },
                        },
                    },
                    {
                        name: "dateOfBirth",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "timezone",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                ],
            },
            {
                name: "userQualification",
                fields: [
                    {
                        name: "type",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "title",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "institution",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "completionYear",
                        validations: {
                            default: {
                                type: "number",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                ],
            },
            {
                name: "userIdentity",
                fields: [
                    {
                        name: "provider",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "handle",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                    {
                        name: "email",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "email" }],
                            },
                        },
                    },
                ],
            },
            {
                name: "userSkill",
                fields: [
                    {
                        name: "name",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                            tests: [{
                                name: "skill-name-unique",
                                action: this.isSkillNameAvailable,
                                message: this.intl.t("views.app.user.page.skill.duplicate"),
                            }],
                        },
                    },
                    {
                        name: "proficiencyLevel",
                        validations: {
                            default: {
                                type: "string",
                                rules: [{ name: "required" }],
                            },
                        },
                    },
                ],
            },
        ],
    };

    /**
     * Builds the Yup schema from `metadata` so that `validateInlineField` can
     * be used for all inline-editable fields on this page.
     *
     * @method constructor
     * @public
     */
    constructor() {
        super(...arguments);
        this.setupSchema();
    }

    /**
     * Returns whether the skill name is not already on the profile user.
     * Used by the userSkill Yup schema test (true = valid / available).
     *
     * @method isSkillNameAvailable
     * @param {String} name
     * @return {Boolean}
     * @public
     */
    @action
    async isSkillNameAvailable(name) {
        const normalized = name?.trim().toLowerCase();

        if (!normalized) {
            return true;
        }

        const skills =
            toArray(this.model?.skills);

        return !skills.some(
            (skill) => skill.name?.trim().toLowerCase() === normalized
        );
    }

    /**
     * Holds the temporary data URL for selected image before crop apply.
     *
     * @property cropImageSrc
     * @type {String|null}
     * @public
     */
    @tracked cropImageSrc = null;

    /**
     * This function is triggered when user clicks on one of their social
     * links in order to redirect to their social profile. Here we have used 
     * mocked window object which will be used to in testing for the purpose
     * of redirection. Instead of redirecting user to their social links in testing,
     * we'll mock the open method of window object in testing to ignore redirection.
     * 
     *
     * @method redirectToSocialLink
     * @param {String} url url, that the user want to redirects to
     * @return void
     * @public
     */
    @action redirectToSocialLink(url) {
        Logger.debug("+Prometheus.Controllers.App.User.Page::redirectToSocialLink");
        window.open(url, "_blank");
        Logger.debug("-Prometheus.Controllers.App.User.Page::redirectToSocialLink");
    }

    /**
     * Success toast shown after `saveModelAttribute()` persists an inline edit.
     *
     * @method getSaveModelAttributeSuccessMessage
     * @param {Prometheus.Models.User} model
     * @return {SafeString}
     * @protected
     */
    getSaveModelAttributeSuccessMessage(model) {
        return this.intl.t("views.app.user.updated", { name: model.name, htmlSafe: true });
    }

    /**
     * Human-friendly language label for display on the user page by using language service.
     *
     * @property userLanguageLabel
     * @type {String|null}
     * @public
     */
    get userLanguageLabel() {
        return this.language.getLanguageLabel(this.model.language);
    }

    /**
     * Human-friendly timezone label for display on the user page.
     *
     * @property userTimezoneLabel
     * @type {String|null}
     * @public
     */
    get userTimezoneLabel() {
        let zoneName = this.model.timezone;

        if (!zoneName) {
            return null;
        }

        try {
            let zone = dates.timezoneInfo(zoneName);
            let offset = zone.offset ? zone.offsetText : "";
            return `${zoneName} (GMT${offset})`;
        } catch {
            return zoneName;
        }
    }

    /**
     * Validates and reads selected profile picture file.
     *
     * @method uploadImage
     * @param {String} _imageElementClass
     * @param {Object} file
     * @public
     */
    @action
    async uploadImage(_imageElementClass, file) {
        this.cropImageSrc = (await this.profilePicture.read(file)) ?? this.cropImageSrc;
    }

    /**
     * Applies cropped image and persists it to the user model.
     *
     * @method applyCrop
     * @param {String} croppedBase64
     * @public
     */
    @action
    async applyCrop(croppedBase64) {
        await this.profilePicture.save(this.model, croppedBase64);
        this.cropImageSrc = null;
    }

    /**
     * Cancels cropper operation.
     *
     * @method cancelCrop
     * @public
     */
    @action
    cancelCrop() {
        this.cropImageSrc = null;
    }

    /**
    * Open Projects of the user.
    *
    * @property openProjects
    * @type ProjectModel
    * @for User
    * @private
    */
    @computed('model.projects')
    get openProjects() {
        return (this.model.projects.filter((project) => (project.done === "0"))).length;
    }

    /**
    * Closed Projects of the user.
    *
    * @property closedProjects
    * @type ProjectModel
    * @for User
    * @private
    */
    @computed('model.projects')
    get closedProjects() {
        return (this.model.projects.filter((project) => (project.done === "1"))).length;
    }

    /**
    * Open Issues of the user.
    *
    * @property openIssues
    * @type ProjectModel
    * @for User
    * @private
    */
     @computed('issues')
     get openIssues() {
         return (this.issues.filter((issue) => (issue.issuestatus.get('done') === "0"))).length;
     }

    /**
    * Closed Projects of the user.
    *
    * @property closedIssues
    * @type ProjectModel
    * @for User
    * @private
    */
     @computed('issues')
     get closedIssues() {
         return (this.issues.filter((issue) => (issue.issuestatus.get('done') === "1"))).length;
     }
}