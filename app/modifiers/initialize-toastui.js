/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';
import { guidFor } from '@ember/object/internals';
import Editor from '@toast-ui/editor';
import Tribute from "tributejs";
import format from "prometheus/utils/data/format";
import Icon from "prometheus/utils/ui/priority-icon";
import { iconSvg } from "prometheus/utils/icon-svg";
import { service } from "@ember/service";
import $ from 'jquery';
import Logger from 'js-logger';

/**
 * The keys Tribute uses to move through, pick from and close its suggestion menu
 *
 * @property MENU_KEYS
 * @type Array
 * @private
 */
const MENU_KEYS = ['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'];

/**
 * This modifier will be called on the initialization of toast ui component to
 * create toast editor and attach tribute to it.
 *
 * @class ToastEditor
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class ToastEditor extends Modifier {

    /**
     * PubSub service is used to provide DDAD 
     *
     * @property pubSub
     * @type Ember.Service
     * @private
     */
    @service pubSub;

    /**
     * The element the modifier is installed on
     *
     * @property element
     * @type HTMLElement
     * @private
     */
    element = null;

    /**
     * The named arguments of the latest run
     *
     * @property named
     * @type Object
     * @private
     */
    named = {};

    /**
     * Detaches the editor's listeners when the modifier is torn down.
     *
     * @method constructor
     * @param {Object} owner
     * @param {Object} args
     */
    constructor(owner, args) {
        super(owner, args);
        registerDestructor(this, () => this._teardown());
    }

    /**
     * Sets up the editor on the first run; later runs refresh the named arguments and re-sync the value.
     *
     * @method modify
     * @param {HTMLElement} element
     * @param {Array} positional
     * @param {Object} named
     * @public
     */
    modify(element, positional, named) {
        this.named = named;
        if (this.element) {
            this._syncValue();
            return;
        }
        this.element = element;
        this._install();
    }

    /**
     * The editor of this modifier
     *
     * @property editor
     * @type Object
     * @private
     */
    editor = null;

    /**
     * The last value handed in through @value
     *
     * @property lastValue
     * @type String
     * @private
     */
    lastValue = undefined;

    /**
     * Pushes a changed @value (a reset, a cancel, a late-loaded record) into the editor, unless the user is
     * typing in it or the editor already holds it.
     *
     * @method _syncValue
     * @private
     */
    _syncValue() {
        let value = this.value;
        // without a @value the editor is not controlled by the parent, so there is nothing to push in
        if (!this.editor || value === undefined || value === this.lastValue) {
            return;
        }
        let content = value ?? '';
        if (this.editor.isFocused?.() || this.element.contains(document.activeElement)) {
            // lastValue stays as is, so the value is still pending; the blur handler syncs again
            return;
        }
        this.lastValue = value;
        if (content === this.getContent(this.editor)) {
            return;
        }
        // the mentions belong to the text that is being replaced
        this.mentionedIssues = [];
        if (this.output === 'markdown') {
            this.editor.setMarkdown(content, false);
        } else {
            this.editor.setHtml(content, false);
        }
    }

    /**
     * This function returns list of users 
     *
     * @method get
     * @returns Array
     * @public
     */
    get usersList() {
        return this.named.usersList;
    }

    /**
     * This function returns issue search function. This function is controlled
     * by the controller (DDAU)
     *
     * @method get
     * @returns Function
     * @public
     */
    get issueSearch() {
        return this.named.issueSearch;
    }

    /**
     * This function returns list of translatedEmojis
     *
     * @method get
     * @returns Array
     * @public
     */
    get translatedEmojis() {
        return this.named.translatedEmojis;
    }

    /**
     * The value the editor should show
     *
     * @method get
     * @returns String
     * @public
     */
    get value() {
        return this.named.value;
    }

    /**
     * This function returns onContentChange function which will be triggered on
     * when user's content will be changed
     *
     * @method get
     * @returns Function
     * @public
     */
    get onContentChange() {
        return this.named.onContentChange;
    }

    /**
     * This function returns onBlur function.
     *
     * @method get
     * @returns Function
     * @public
     */
     get onBlur() {
        return this.named.onBlur ?? (() => {});
    }    

    /**
     * This function returns editType property which contains
     * user's edit type. Either user want to use WYSIWYG or Markdown
     *
     * @method get
     * @returns String
     * @public
     */
    get editType() {
        return this.named.editType;
    }

    /**
     * This function returns hide array which contains the thing the user
     * want to hide from editor
     *
     * @method get
     * @returns Array
     * @public
     */
    get hide() {
        return this.named.hide;
    }

    /**
     * The editor's height option ('auto' grows with the content); Toast UI's default (300px) unless given
     *
     * @method get
     * @returns String
     * @public
     */
    get height() {
        return this.named.height;
    }

    /**
     * The minimum height of the editing area; Toast UI's default (200px) unless given
     *
     * @method get
     * @returns String
     * @public
     */
    get minHeight() {
        return this.named.minHeight;
    }

    /**
     * The sizing options handed to Toast UI: only the ones given, so the library's defaults hold otherwise
     *
     * @method get
     * @returns Object
     * @public
     */
    get sizing() {
        let sizing = {};
        if (this.height) {
            sizing.height = this.height;
        }
        if (this.minHeight) {
            sizing.minHeight = this.minHeight;
        }
        return sizing;
    }

    /**
     * This function returns the placeholder for editor.
     *
     * @method get
     * @returns String
     * @public
     */
    get placeholder() {
        return this.named.placeholder;
    }

    /**
     * This function returns the format of the content emitted to the callbacks.
     * 'markdown' emits markdown, anything else (the default) emits HTML
     *
     * @method get
     * @returns String
     * @public
     */
    get output() {
        return this.named.output;
    }

    /**
     * Returns the content of the editor in the requested output format
     *
     * @method getContent
     * @param {Object} editor The toast ui editor
     * @returns String
     * @private
     */
    getContent(editor) {
        return this.output === 'markdown' ? editor.getMarkdown() : editor.getHtml();
    }

    /**
     * This function returns onKeyboardSubmit callback which will be triggered
     * when user presses Enter key (without Shift) to submit content.
     *
     * @method get
     * @returns Function
     * @public
     */
    get onKeyboardSubmit() {
        return this.named.onKeyboardSubmit;
    }

    /**
     * The pubSub event which clears this editor, so an editor can be cleared without clearing the others
     *
     * @method get
     * @returns String
     * @public
     */
    get clearEventName() {
        return this.named.clearEvent ?? this.defaultClearEvent;
    }

    /**
     * The clear event of this editor when none is given
     *
     * @property defaultClearEvent
     * @type String
     * @private
     */
    defaultClearEvent = `clearContents-${guidFor(this)}`;

    /**
     * Optional, called with a pasted or dropped image. It resolves to `{ url, alt }` of the image to insert,
     * or to nothing to insert none. Without it the editor keeps its default (a data URI).
     *
     * @method get
     * @returns Function
     * @public
     */
    get onImage() {
        return this.named.onImage;
    }

    /**
     * Inserts pasted or dropped images through onImage instead of as data URIs
     *
     * @method setupImageHook
     * @param {Object} editor The toast ui editor
     * @private
     */
    setupImageHook(editor) {
        editor.addHook('addImageBlobHook', (blob, callback) => {
            this.onImage(blob).then((image) => {
                if (image) {
                    callback(image.url, image.alt);
                }
            }).catch((e) => {
                Logger.error('InitializeToastui->addImageBlobHook ' + e);
            });
            return false;
        });
    }

    /**
     * This property is used to keep track of the mentioned issues
     *
     * @property mentionedIssues
     * @type Array
     * @for ToastEditor
     * @private
     */
    mentionedIssues = [];

    /**
     * Sets up tribute mentions on the editor.
     *
     * @method _install
     * @private
     */
    _install() {
        let _self = this;
        // Initializing tribute object
        _self.tribute = _self.setupTribute();

        let elementSelectors = {
            toolbar: '.te-toolbar-section',
            footer: '.te-mode-switch-section'
        }
        //Creating Editor object of toastui 
        const editor = new Editor({
            el: _self.element,
            previewStyle: 'vertical',
            initialValue: _self.value,
            initialEditType: _self.editType,
            useDefaultHTMLSanitizer: true,
            placeholder: _self.placeholder,
            ..._self.sizing,
            events: {
                change: () => {
                    let content = _self.getContent(editor);
                    _self.onContentChange(content, _self.mentionedIssues);
                },
                load: () => {
                    if (this.hide) {
                        this.hide.forEach((element) => {
                            let selector = elementSelectors[element];
                            $(selector, _self.element).css('display', 'none');
                        });
                    }
                },
                blur: () => {
                    _self.onBlur();
                }
            }
        });

        if (_self.onImage) {
            _self.setupImageHook(editor);
        }

        editor.addHook('keydown', (data) => {
            let event = data.data;
            // While a suggestion menu is open its navigation keys belong to Tribute, which handles them on
            // the same element after the editor; preventing the default here stops the editor from moving
            // the cursor or adding a line, and Tribute still selects the item. Keys that compose IME text are left alone.
            let composing = event.isComposing || event.keyCode === 229;
            let menuKey = !composing && _self.tribute.isActive && MENU_KEYS.includes(event.key);
            if (menuKey || (event.key === 'Enter' && event.ctrlKey)) {
                event.preventDefault();
                return false;
            }
          });

        // a value that arrived while the editor was focused is applied once focus has left the wrapper
        // (the editor's own blur does not fire when focus moves on from a toolbar button)
        this.focusOutListener = () => {
            clearTimeout(this.syncTimer);
            this.syncTimer = setTimeout(() => this._syncValue(), 0);
        };
        this.element.addEventListener('focusout', this.focusOutListener);

        this.clearEvent = _self.clearEventName;
        this.clearListener = () => {
            editor.reset();
            this.mentionedIssues = [];
        };
        _self.pubSub.on(this.clearEvent, this.clearListener);
        //Getting element in order to attach tribute to it
        this.targetElement = this.element.querySelector('div.tui-editor-contents[contenteditable="true"]');
        this.tribute.attach(this.targetElement);
        this.attachTributeEvents();
        
        if (_self.onKeyboardSubmit) {
            // Track if Tribute menu is currently active
            let isTributeActive = false;
            this.targetElement.addEventListener('tribute-active-true', () => {
                isTributeActive = true;
            });
            this.targetElement.addEventListener('tribute-active-false', () => {
                isTributeActive = false;
            });

            this.keyboardHandler = (event) => {
                if (event.key === 'Enter' && event.ctrlKey) {
                    const tributeMenu = document.querySelector('.tribute-container');
                    const tributeVisible = tributeMenu && 
                        tributeMenu.style.display !== 'none' && 
                        tributeMenu.offsetParent !== null;

                    const content = _self.getContent(editor);
                    if (content && _self.onKeyboardSubmit) {
                        _self.onKeyboardSubmit(content, !isTributeActive && !tributeVisible);
                    }
                }
            };
            this.targetElement.addEventListener('keydown', this.keyboardHandler);
        }
        this.editor = editor;
        this.lastValue = this.value;
    }

    /**
     * This function sets up the tribute object
     *
     * @method setupTribute
     * @returns Tribute
     * @for ToastEditor
     * @private
     */
    setupTribute() {
        let _self = this;
        let emojiList = {
            'grinning': '&#128516;',
            'joy': '&#128514;',
            'rolling-on-the-floor-laughing': '&#129315;',
            'smile': '&#128516;',
            'sweat-smile': '&#128517;',
            'laughing': '&#128518;',
            'wink': '&#128521;',
            'blush': '&#128522;',
            'yum': '&#128523;',
            'smiling-face-with-sunglasses': '&#128526;',
            'heart-eyes': '&#128525;',
            'slightly-smiling-face': '&#128578;',
            'thinking-face': '&#129300;',
            'neutral-face': '&#128528;',
            'expressionless': '&#128529;',
            'no-mouth': '&#128566;',
            'face-with-rolling-eyes': '&#128580;',
            'smirk': '	&#128527;',
            'persevere': '&#128547;',
            'disappointed-but-relieved-face': '&#128549;',
            'open-mouth': '&#128558;',
            'zipper-mouth-face': '&#129296;',
            'hushed': '&#128559;',
            'sleepy': '&#128554;',
            'tired-face': '&#128553;',
            'sleeping': '&#128564;',
            'nerd-face': '&#129299;',
            'stuck-out-tongue': '&#128539;',
            'stuck-out-tongue-winking-eye': '&#128540;',
            'drooling-face': '&#129316;',
            'unamused': '&#128530;',
            'sweat': '&#128531;',
            'pensive': '&#128532;',
            'confused': '&#128533;',
            'upside-down-face': '&#128579;',
            'money-mouth-face': '&#129297;',
            'astonished': '&#128562;',
            'slightly-frowning-face': '&#128577;',
            'confounded': '&#128534;',
            'disappointed': '&#128542;',
            'worried': '&#128543;',
            'triumph': '&#128548;',
            'cry': '&#128546;',
            'sob': '&#128557;',
            'frowning-face': '&#9785;&#65039;',
            'fearful': '&#128552;',
            'weary': '&#128553;',
            'grimacing': '&#128556;',
            'cold-sweat': '&#128560;',
            'scream': '&#128561;',
            'dizzy-face': '&#128565;',
            'rage': '&#128545;',
            'angry': '&#128544;',
            'innocent': '&#128519;',
            'face-with-cowboy-hat': '&#129312;',
            'clown-face': '&#129313;',
            'mask': '&#128567;',
            'face-with-thermometer': '&#129298;',
            'face-with-head-bandage': '&#129301;',
            'nauseated-face': '&#129314;',
            'sneezing-face': '&#129319;',
            'smiling-imp': '&#128520;',
            'skull': '&#128128;',
            'alien': '&#128125;',
            'v': '&#9996;&#127995;',
            'hand-with-index-and-middle-fingers-crossed-type-1-2': '&#129310;&#127995;',
            'ok-hand': '&#128076;&#127995;',
            'thumbsup': '&#128077;&#127995;',
            'thumbsdown': '&#128078;&#127995;',
            'clap': '&#128079;&#127995;',
            'zzz': '&#128164;',
            'sunglasses': '&#128374;&#65039;',
            'ant': '&#128028;',
            'hamburger': '&#127828;',
            'pizza': '&#127829;',
            'fries': '&#127839;',
            'popcorn': '&#127871;',
            'coffee': '&#9749;',
            'first-place-medal': '&#129351;',
            'second-place-medal': '&#129352;',
            'third-place-medal': '&#129353;',
            'military-medal': '&#127894;&#65039;',
            'checkered-flag': '&#127937;',
            'skull-and-crossbones': '&#9760;&#65039;',
            'alarm-clock': '&#9200;',
            'watch': '&#8986;',
            'tada': '&#127881;',
            'ribbon': '&#127872;',
            'stopwatch': '&#9201;&#65039;',
            'bulb': '&#128161;',
            'moneybag': '&#128176;',
            'money-with-wings': '&#128184;',
            'date': '&#128197;',
            'chart-with-upwards-trend': '&#128200;',
            'chart-with-downwards-trend': '&#128201;',
            'anger': '&#128162;',
            'no-entry': '&#9940;',
            'no-entry-sign': '&#128683;',
            'radioactive': '&#9762;&#65039;',
            'heavy-check-mark': '&#10004;&#65039;',
            'x': '&#10060;',
            'bangbang': '&#8252;&#65039;',
            'interrobang': '&#8265;&#65039;',
            'question': '&#10067;',
            'exclamation': '&#10071;',
            '100': '&#128175;',
        };        
        let latestSearchText = null;
        return new Tribute({
            // an empty template hides the menu (and ends Tribute's active state) when nothing matches
            noMatchTemplate: '',
            collection: [{
                trigger: '@',
                values: _self.usersList ?? [],
                // template for showing list of items in menu
                menuItemTemplate: function (item) {
                    return (
                        '<a href="/app/user/' +
                        item.original.value +
                        '">' +
                        item.original.label +
                        "</a>"
                    );
                },
                lookup: 'label',
                //template appears on selection of an list item
                selectTemplate: function (item) {
                    return (
                        '<span contenteditable="false" id="@"><a class="app-ui-status-label" href="/app/user/' +
                        item.original.value +
                        '">@' +
                        item.original.label +
                        "</a></span>"
                    );
                },
                //if we want to match multiple trigger keys, this attribute should be false
            }, {
                trigger: '#',
                values: function (text, cb) {
                    remoteSearch(text, cb);
                },
                menuItemTemplate: function (item) {
                    return (
                        '<a href="/app/project/' +
                        item.original.projectShortcode + '/issue/' + item.original.number +
                        '">' +
                        item.original.number + '-' + item.original.name +
                        "</a>"
                    );
                },
                selectTemplate: function (item) {
                    let icon = new Icon();
                    let iconClass = icon.getClass(item.original.priority);
                    return (
                        '<span class="issue" contenteditable="false" id="#"><a class="' + item.original.status + ' app-ui-status-label" href="/app/project/' +
                        item.original.projectShortcode + '/issue/' + item.original.number +
                        '">' + iconSvg(iconClass) + ' #' +
                        item.original.number + ' - ' + item.original.name +
                        "</a></span>"
                    );
                },
                lookup: 'number',
            }, {
                trigger: ':',
                values: this.translatedEmojis ?? [],
                menuItemTemplate: function (item) {
                    return (
                        '<a style="cursor:pointer"><span>' + emojiList[item.original.id] + '&#160;' + '</span>' + item.original.name + "</a>"
                    );
                },
                selectTemplate: function (item) {
                    return (
                        '<span>' + emojiList[item.original.id] + '</span>'
                    );
                },
                menuItemLimit: 5,
                lookup: 'name',
            }
            ]
        });
        
        function remoteSearch(text, cb) {
            if (!_self.issueSearch) {
                cb([]);
                return;
            }
            // an empty reply to an older query would hide the menu, so only the latest query's reply is shown
            latestSearchText = text;
            var result = _self.issueSearch(text);
            let map = {
                id: 'id',
                name: 'subject',
                number: 'issueNumber',
                status: 'status',
                projectShortcode: 'projectShortcode',
                priority: 'priority'
            };
            result.then(function (data) {
                if (text !== latestSearchText) {
                    return;
                }
                console.log(data);
                cb((new format(_self)).getSelectList(data, map));
            });
        }        
    }

    attachTributeEvents() {
        this.targetElement.addEventListener("tribute-active-true", function () {
            let listElement = document.querySelectorAll('div.tribute-container > ul');
            listElement.forEach((list) => {
                list.style.display = "block";
                list.classList.add('tribute-menu');
            })
        });

        this.targetElement.addEventListener('tribute-replaced', (e) => {
            let issueNumber = e.detail.item.original.number;
            if(issueNumber && !this.mentionedIssues.includes(issueNumber)) {
                this.mentionedIssues.push(issueNumber);
            }
          });
    }

    /**
     * Removes tribute from the element and the keyboard event listener.
     *
     * @method _teardown
     * @private
     */
    _teardown() {
        clearTimeout(this.syncTimer);
        if (this.focusOutListener) {
            this.element.removeEventListener('focusout', this.focusOutListener);
        }
        this.editor = null;
        if (this.clearListener) {
            this.pubSub.off(this.clearEvent, this.clearListener);
        }
        if (this.tribute && this.targetElement) {
            this.tribute.detach(this.targetElement);
        }

        if (this.keyboardHandler && this.targetElement) {
            this.targetElement.removeEventListener('keydown', this.keyboardHandler);
        }
    }
}
