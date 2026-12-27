/**
 * «الصوت والكلام» — the microphone, and words the child teaches by voice.
 *
 * Why not speech-to-text? Every browser speech service is either in the cloud
 * (the child's voice leaves the device, and it does not work offline) or needs a
 * model of tens of megabytes. A command word, however, can be learned by the
 * child: record an example or two, keep a small spectral fingerprint, and
 * compare everything heard afterwards with those examples. That works offline,
 * in any dialect, with no ready-made model.
 *
 * The microphone blocks are explicit («شغّل» / «أوقف» / «هل يعمل؟») because the
 * official «الضجيج» block opens the microphone silently; an explicit switch is
 * the privacy control.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-voice/small.svg';
import NgCore from './ng-core';

class NgVoiceBlocks extends NgCore {
    getInfo () {
        return {
            id: 'ngVoice',
            name: 'الصوت والكلام',
            color1: '#D35400',
            color2: '#A84300',
            blockIconURI: categoryIconURI,
            color3: '#7E3200',
            blocks: [
                {
                    opcode: 'micOn',
                    blockType: BlockType.COMMAND,
                    text: 'شغّل الميكروفون'
                },
                {
                    opcode: 'micOff',
                    blockType: BlockType.COMMAND,
                    text: 'أوقف الميكروفون'
                },
                {
                    opcode: 'micIsOn',
                    blockType: BlockType.BOOLEAN,
                    text: 'هل الميكروفون يعمل؟'
                },
                '---',
                {
                    opcode: 'trainWord',
                    blockType: BlockType.COMMAND,
                    text: 'درّب على كلمة [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'listenWord',
                    blockType: BlockType.COMMAND,
                    text: 'اسمع كلمة الآن'
                },
                {
                    opcode: 'heardWord',
                    blockType: BlockType.REPORTER,
                    text: 'آخر كلمة سمعتها'
                },
                {
                    opcode: 'wordConfidence',
                    blockType: BlockType.REPORTER,
                    text: 'نسبة تأكد الكلمة'
                },
                {
                    opcode: 'whenWordHeard',
                    blockType: BlockType.HAT,
                    text: 'عندما أسمع [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'countWordExamples',
                    blockType: BlockType.REPORTER,
                    text: 'عدد أمثلة الكلمة [COMMAND]',
                    arguments: {
                        COMMAND: {
                            type: ArgumentType.STRING,
                            menu: 'command',
                            defaultValue: 'افتح'
                        }
                    }
                },
                {
                    opcode: 'clearWords',
                    blockType: BlockType.COMMAND,
                    text: 'امسح كل الكلمات'
                },
            ],
            menus: {
                command: {
                    acceptReporters: true,
                    items: 'wordMenu'
                }
            }
        };
    }

    /**
     * فتح الميكروفون (يسأل المتصفح عن الإذن أول مرة).
     * @returns {Promise<string>} 'on' أو رسالة الخطأ
     */
    micOn () {
        return this.sound.start().then(ready => (ready ? 'on' : this.sound.lastError));
    }

    /**
     * @returns {void}
     */
    micOff () {
        this.sound.stop();
    }

    /**
     * @returns {boolean} هل الميكروفون مفتوح؟
     */
    micIsOn () {
        return this.sound.isOn();
    }

    /**
     * تسجيل مثال واحد لكلمة. يقف السكربت ثانيتين ويسمع الطفل كلمته.
     * @param {object} args block arguments
     * @returns {Promise<string>} الكلمة أو '' إذا كان الصف صامتًا
     */
    trainWord (args) {
        return this.sound.train(args.COMMAND);
    }

    /**
     * @returns {Promise<string>} الكلمة التي سُمعت، أو ''
     */
    listenWord () {
        return this.sound.listen();
    }

    /**
     * @returns {string} آخر كلمة سُمعت
     */
    heardWord () {
        return this.sound.lastWord();
    }

    /**
     * @returns {number} 0..100
     */
    wordConfidence () {
        return this.sound.lastConfidence();
    }

    /**
     * @param {object} args block arguments
     * @returns {number} عدد الأمثلة
     */
    countWordExamples (args) {
        return this.sound.countExamples(args.COMMAND);
    }

    /**
     * @returns {void}
     */
    clearWords () {
        this.sound.clear();
    }

    /**
     * القبعة تُطلق مرة واحدة لكل كلمة تُسمع.
     * @param {object} args block arguments
     * @returns {boolean} هل سُمعت الكلمة الآن؟
     */
    whenWordHeard (args) {
        return this.sound.consume(args.COMMAND);
    }

    /**
     * قائمة الكلمات في كتلة «عندما أسمع»: لا تظهر إلا الكلمات المدرَّبة.
     * المحرّك يقرأ هذه القائمة في كل مرة يفتحها الطفل، فتظهر الكلمة الجديدة
     * فور تدريبها بلا إعادة تحميل الصفحة.
     * @returns {Array<string>} الكلمات
     */
    wordMenu () {
        const words = this.sound.words();
        return words.length ? words : ['افتح'];
    }
}

export default NgVoiceBlocks;
