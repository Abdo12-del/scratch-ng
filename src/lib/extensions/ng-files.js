/**
 * «الملفات» — named text files that stay on the device.
 *
 * Scratch can already save a whole project, but not a single piece of text the
 * child built while the project runs (a diary entry, a high score, a list of
 * words). Every extension gallery solution for this talks to a server or to the
 * file system in ways that need permission dialogs; here a file is a name and a
 * string, kept by the browser, and «نزّل» is the only door out to the real disk.
 *
 * That keeps the promise of the rest of the project: offline, no account, no
 * path typed by a child, and nothing of the family computer exposed.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-files/small.svg';
import * as files from './ng-file-store';

const DEFAULT_NAME = 'مذكراتي';

const nameOf = args => {
    const name = String(args.NAME === undefined || args.NAME === null ? '' : args.NAME).trim();
    return name || DEFAULT_NAME;
};

const textOf = args => String(args.TEXT === undefined || args.TEXT === null ? '' : args.TEXT);

class NgFilesBlocks {
    getInfo () {
        return {
            id: 'ngFiles',
            name: 'الملفات',
            color1: '#8E44AD',
            color2: '#6C3483',
            blockIconURI: categoryIconURI,
            color3: '#5B2C6F',
            blocks: [
                {
                    opcode: 'save',
                    blockType: BlockType.COMMAND,
                    text: 'احفظ [TEXT] في الملف [NAME]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'اليوم تعلّمت'
                        },
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                {
                    opcode: 'addTo',
                    blockType: BlockType.COMMAND,
                    text: 'أضِف [TEXT] إلى الملف [NAME]',
                    arguments: {
                        TEXT: {
                            type: ArgumentType.STRING,
                            defaultValue: 'سطر جديد'
                        },
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                {
                    opcode: 'content',
                    blockType: BlockType.REPORTER,
                    text: 'محتوى الملف [NAME]',
                    arguments: {
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                {
                    opcode: 'exists',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل يوجد ملف اسمه [NAME]؟',
                    arguments: {
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                '---',
                {
                    opcode: 'filesList',
                    blockType: BlockType.REPORTER,
                    text: 'قائمة الملفات'
                },
                {
                    opcode: 'download',
                    blockType: BlockType.COMMAND,
                    text: 'نزّل الملف [NAME] إلى جهازي',
                    arguments: {
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                {
                    opcode: 'load',
                    blockType: BlockType.COMMAND,
                    text: 'اقرأ ملفًّا من جهازي باسم [NAME]',
                    arguments: {
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                },
                {
                    opcode: 'delete',
                    blockType: BlockType.COMMAND,
                    text: 'احذف الملف [NAME]',
                    arguments: {
                        NAME: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_NAME
                        }
                    }
                }
            ]
        };
    }

    save (args) {
        files.write(nameOf(args), textOf(args));
    }

    addTo (args) {
        const name = nameOf(args);
        const existing = files.read(name);
        const line = textOf(args);
        // A child writing a diary expects each save on its own line.
        files.write(name, existing && !existing.endsWith('\n') ? `${existing}\n${line}` : `${existing}${line}`);
    }

    content (args) {
        return files.read(nameOf(args));
    }

    exists (args) {
        return files.has(nameOf(args));
    }

    filesList () {
        const all = files.names();
        return all.length ? all.join('، ') : '';
    }

    /**
     * Hand the file to the browser's download flow, so it survives outside the
     * project: a real .txt file in the child's downloads folder.
     * @param {object} args block arguments
     */
    download (args) {
        const name = nameOf(args);
        if (!files.has(name)) return;
        if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
        const blob = new Blob([files.read(name)], {type: 'text/plain;charset=utf-8'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${name}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Give the browser a moment to start the download before revoking.
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /**
     * Read a .txt file the child picks, and keep it under the given name.
     * @param {object} args block arguments
     * @returns {Promise} resolves when the file is stored or the picker closes
     */
    load (args) {
        if (typeof document === 'undefined') return Promise.resolve();
        const name = nameOf(args);
        return new Promise(resolve => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'text/plain,.txt,.csv,.md';
            input.style.display = 'none';
            input.addEventListener('change', () => {
                const file = input.files && input.files[0];
                if (!file) {
                    resolve();
                    return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                    files.write(name || file.name.replace(/\.[^.]+$/, ''), String(reader.result || ''));
                    resolve();
                };
                reader.onerror = () => resolve();
                reader.readAsText(file);
            });
            document.body.appendChild(input);
            input.click();
            document.body.removeChild(input);
        });
    }

    delete (args) {
        files.remove(nameOf(args));
    }
}

export default NgFilesBlocks;
