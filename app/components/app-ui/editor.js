/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { htmlSafe } from '@ember/template';
import { isEditorEmpty } from 'prometheus/utils/ui/editor-empty';

/**
 * The standard rich-text component, wrapping AppUi::ToastUi. It is controlled: @value in, @onChange(value) out.
 * The form chrome is optional and by composition: @label (FormFields::Label), @aclContext (AccessControl),
 * @message and @validate (on blur). Without them it is a bare box, such as a comment composer. With @readonly it
 * shows the content in the sanitized Toast UI viewer. @editType (wysiwyg unless given) picks the editing mode;
 * markdown keeps text such as a prompt exactly as typed, with no WYSIWYG round trip. With @compact it is one line
 * high and grows with the content to about five lines; the toolbar hides behind an "Aa" button in the box and the
 * <:actions> block (such as Send) sits inside the box, bottom right. Without @compact, @minLines/@maxLines size the
 * editing area between those lines, then it scrolls inside (@compact wins when both are given).
 *
 * @class AppUiEditorComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiEditorComponent extends Component {
    /**
     * Set once the editor has lost focus, so a required message is not shown before the user has been in it
     *
     * @property shouldValidate
     * @type Boolean
     * @private
     */
    @tracked shouldValidate = false;

    /**
     * Whether the formatting toolbar of a compact editor is shown
     *
     * @property toolbarOpen
     * @type Boolean
     * @private
     */
    @tracked toolbarOpen = false;

    /**
     * Whether the message is shown: there is one and the editor has been left
     *
     * @method get
     * @returns Boolean
     */
    get showMessage() {
        return Boolean(this.args.message) && this.shouldValidate;
    }

    /**
     * Whether the height follows a range of lines (@minLines and @maxLines, outside compact mode)
     *
     * @method get
     * @returns Boolean
     */
    get hasLines() {
        return !this.args.compact && Boolean(this.args.minLines || this.args.maxLines);
    }

    /**
     * Whether Toast UI sizes itself to the content (compact mode or a line range); the CSS sets the range
     *
     * @method get
     * @returns Boolean
     */
    get autoHeight() {
        return Boolean(this.args.compact) || this.hasLines;
    }

    /**
     * The line range as custom properties for the stylesheet, only when @minLines/@maxLines are given
     *
     * @method get
     * @returns SafeString|undefined
     */
    get linesStyle() {
        if (!this.hasLines) {
            return undefined;
        }
        const whole = (value) => (Number.isFinite(Number(value)) ? Math.max(1, Math.floor(Number(value))) : 0);
        let min = Math.min(whole(this.args.minLines) || 1, 50);
        let max = Math.min(Math.max(whole(this.args.maxLines) || min, min), 50);
        return htmlSafe(`--app-ui-editor-min-lines: ${min}; --app-ui-editor-max-lines: ${max}`);
    }

    /**
     * Hands the new content (not an event) to @onChange, unless the editor is disabled
     *
     * @method change
     * @param {String} value
     * @param {Array} mentionedIssues
     */
    @action
    change(value, mentionedIssues) {
        if (this.args.disabled) {
            return;
        }
        this.args.onChange?.(value, mentionedIssues);
    }

    /**
     * Calls @onSubmit on Ctrl/⌘+Enter, unless the editor is disabled, the content is empty (nothing is sent, the
     * caller is not told) or a suggestion menu is open and the key belongs to it
     *
     * @method submit
     * @param {String} value
     * @param {Boolean} allowed false while a suggestion menu is open
     */
    @action
    submit(value, allowed) {
        if (!this.args.disabled && allowed !== false && !isEditorEmpty(value)) {
            this.args.onSubmit(value);
        }
    }

    /**
     * On blur: starts showing the message, validates the content and calls @onBlur
     *
     * @method blur
     */
    @action
    blur() {
        this.shouldValidate = true;
        this.args.validate?.(this.args.value ?? '');
        this.args.onBlur?.();
    }

    /**
     * Shows or hides the formatting toolbar of a compact editor
     *
     * @method toggleToolbar
     */
    @action
    toggleToolbar() {
        this.toolbarOpen = !this.toolbarOpen;
    }

    /**
     * A click in the empty area of the box (below the first line, beside the compact controls) puts the caret at
     * the end of the editor. Clicks on the editable area, the toolbar, the mode tabs, popups and the controls keep
     * their own behaviour.
     *
     * @method focusEditor
     * @param {MouseEvent} event
     */
    @action
    focusEditor(event) {
        const target = event.target;
        if (this.args.disabled || event.detail > 1 || !target.isConnected || !window.getSelection().isCollapsed || target.closest('.ProseMirror, [contenteditable="true"], .CodeMirror, button, a, input, textarea, select, .te-toolbar-section, .te-mode-switch-section, .tui-popup-wrapper, [data-app-ui-editor-controls]')) {
            return;
        }
        const box = event.currentTarget;
        const markdown = box.querySelector('.te-md-container .CodeMirror');
        if (markdown && markdown.offsetParent !== null && markdown.CodeMirror) {
            markdown.CodeMirror.focus();
            markdown.CodeMirror.execCommand('goDocEnd');
            return;
        }
        const editable = box.querySelector('.te-ww-container [contenteditable="true"]');
        if (!editable) {
            return;
        }
        editable.focus();
        const range = document.createRange();
        range.selectNodeContents(editable);
        range.collapse(false);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }
}
