/**
 * «الحافظة» — one line of text that the project carries from one place to
 * another, and out to the rest of the computer.
 *
 * Browsers let a page *write* to the clipboard freely but only *read* it after an
 * explicit permission, which a child running a script would never grant. So the
 * writing block also keeps a copy inside the project: «النص في الحافظة» always
 * answers with the last text this project copied, and the system clipboard gets
 * the same text so it can be pasted in another program. Nothing is read from the
 * computer — that keeps the privacy promise and removes a permission dialog from
 * a lesson.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-clipboard/small.svg';

const textOf = args => String(args.TEXT === undefined || args.TEXT === null ? '' : args.TEXT);

// Copy without the async Clipboard API, for browsers or frames that refuse it.
const legacyCopy = text => {
    if (typeof document === 'undefined' || !document.body) return;
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
        document.execCommand('copy');
    } catch (e) {
        // Nothing else to try; the in-project copy still works.
    }
    document.body.removeChild(area);
};

const copyToSystem = text => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
    }
    legacyCopy(text);
    return Promise.resolve();
};

class NgClipboardBlocks {
    constructor () {
        // The text this project last copied. Kept per extension instance, so two
        // projects open in two tabs never see each other's value.
        this.copied = '';
    }

    getInfo () {
        return {
            id: 'ngClipboard',
            name: 'الحافظة',
            color1: '#1E8449',
            color2: '#196F3D',
            blockIconURI: categoryIconURI,
            color3: '#145A32',
            blocks: [
                {
                    opcode: 'copy',
                    blockType: BlockType.COMMAND,
                    text: 'انسخ [TEXT] إلى الحافظة',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'مرحبًا'
                        }
                    }
                },
                {
                    opcode: 'paste',
                    blockType: BlockType.REPORTER,
                    text: 'النص في الحافظة'
                },
                {
                    opcode: 'hasText',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل الحافظة فيها نص؟'
                },
                '---',
                {
                    opcode: 'clear',
                    blockType: BlockType.COMMAND,
                    text: 'امسح الحافظة'
                }
            ]
        };
    }

    copy (args) {
        const text = textOf(args);
        this.copied = text;
        return copyToSystem(text);
    }

    paste () {
        return this.copied;
    }

    hasText () {
        return Boolean(this.copied);
    }

    clear () {
        this.copied = '';
        return copyToSystem('');
    }
}

export default NgClipboardBlocks;
