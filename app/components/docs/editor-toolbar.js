/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * The format buttons, in order: name (also the key in `@active`), icon or text, translation key and shortcut.
 * `command` and `level` are what `@onCommand` receives.
 */
const BUTTONS = [
  { name: 'bold', icon: 'bold', key: 'bold', shortcut: 'Mod+B' },
  { name: 'italic', icon: 'italic', key: 'italic', shortcut: 'Mod+I' },
  { name: 'heading1', command: 'heading', level: 1, text: 'H1', key: 'heading1', shortcut: 'Mod+Alt+1' },
  { name: 'heading2', command: 'heading', level: 2, text: 'H2', key: 'heading2', shortcut: 'Mod+Alt+2' },
  { name: 'heading3', command: 'heading', level: 3, text: 'H3', key: 'heading3', shortcut: 'Mod+Alt+3' },
  { name: 'bulletList', icon: 'list-ul', key: 'bulletList', shortcut: 'Mod+Shift+8' },
  { name: 'orderedList', icon: 'list-ol', key: 'orderedList', shortcut: 'Mod+Shift+7' },
  { name: 'taskList', icon: 'check-square', key: 'taskList', shortcut: 'Mod+Shift+9' },
  { name: 'link', icon: 'link', key: 'link' },
  { name: 'table', icon: 'table', key: 'table' },
  { name: 'codeBlock', icon: 'code', key: 'codeBlock', shortcut: 'Mod+Alt+C' },
  { name: 'diagram', icon: 'sitemap', key: 'diagram' },
];

/**
 * The sticky format toolbar of the Docs editor. Data in, events out: it knows nothing of Tiptap.
 *
 * Arguments:
 * - `@active` (Object) which formats apply at the cursor, keyed by button name (`bold`, `italic`, `heading1` to
 *   `heading3`, `bulletList`, `orderedList`, `taskList`, `link`, `table`, `codeBlock`, `diagram`)
 * - `@onCommand` (Function) called with the command name (the button name, `heading` for the three heading
 *   buttons) and the heading level
 * - `@clioOff` (Boolean, optional) Clio is off on this page: Ask Clio and Review are disabled, with a tooltip
 * - `@onAsk` (Function) Ask Clio was clicked; called with the button element, to anchor the popover on
 * - `@onReview` (Function) Review was clicked
 * - `@chips` (Array, optional) the Clio requests to show as status chips: `{ request, suggestions, notes }`
 * - `@onShowNotes` (Function, optional) opens the Review notes list, from a finished Review's chip
 * - `@refusal` (String, optional) the message of a refused Clio request, shown as a callout under the buttons
 * - `@onDismissRefusal` (Function, optional) the callout's dismiss
 *
 * @class DocsEditorToolbarComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsEditorToolbarComponent extends Component {
  @service intl;

  /** The buttons with their label and tooltip (the label and the shortcut) in the current language. */
  get buttons() {
    let mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform ?? '');
    return BUTTONS.map((button) => {
      let label = this.intl.t(`components.docs.editorToolbar.${button.key}`);
      let shortcut = button.shortcut
        ? button.shortcut.replace('Mod', mac ? '⌘' : 'Ctrl').replace('Alt', mac ? '⌥' : 'Alt')
        : '';
      return { ...button, label, tooltip: shortcut ? `${label} (${shortcut})` : label };
    });
  }

  @action
  ask(event) {
    return this.args.onAsk?.(event.currentTarget);
  }

  @action
  review() {
    return this.args.onReview?.();
  }

  @action
  run(button) {
    this.args.onCommand?.(button.command ?? button.name, button.level);
  }
}
