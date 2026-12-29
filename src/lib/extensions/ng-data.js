/**
 * «البيانات» — keys, tables, records and fields, in Arabic.
 *
 * The category answers the question every real app meets on its second screen:
 * «where does this go when I close the program?». Two layers, kept apart on
 * purpose:
 *
 * 1. a **key** remembers one value by name (highest score, player name), which
 *    is the smallest database a child can understand;
 * 2. a **table** keeps records with fields, and every read returns a Scratch
 *    list, so the palette needs no new display or loop blocks — «عمود الدرجة من
 *    طلاب» drops straight into a list variable, a list monitor, «عنصر ١ من» or a
 *    loop the child already knows.
 *
 * Nothing here is a server. The tables live on the device (see ng-data-store),
 * which keeps the promise of the rest of the project: offline, no account, and
 * nothing of the family computer is touched.
 */
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import categoryIconURI from '../libraries/extensions/ng-data/small.svg';
import * as data from './ng-data-store';
import {openPanel} from './ng-data-panel-store';

const DEFAULT_TABLE = 'طلاب';
const DEFAULT_FIELD = 'الدرجة';

const tableOf = args => {
    const name = String(args.TABLE === undefined || args.TABLE === null ? '' : args.TABLE).trim();
    return name || DEFAULT_TABLE;
};

const fieldOf = args => {
    const name = String(args.FIELD === undefined || args.FIELD === null ? '' : args.FIELD).trim();
    return name || DEFAULT_FIELD;
};

const keyOf = args => String(args.KEY === undefined || args.KEY === null ? '' : args.KEY).trim();

const valueOf = args => (args.VALUE === undefined || args.VALUE === null ? '' : args.VALUE);

/** A record number typed as ٢ arrives as a string; the store counts from 1. */
const rowOf = args => {
    const raw = Array.isArray(args.ROW) ? args.ROW[0] : args.ROW;
    const number = data.toNumber(raw);
    return number === null ? 0 : Math.round(number);
};

class NgDataBlocks {
    getInfo () {
        return {
            id: 'ngData',
            name: 'البيانات',
            color1: '#E67E22',
            color2: '#D35400',
            color3: '#A04000',
            blockIconURI: categoryIconURI,
            menus: {
                OP: {
                    acceptReporters: false,
                    items: [
                        {text: 'يساوي', value: 'eq'},
                        {text: 'لا يساوي', value: 'neq'},
                        {text: 'أكبر من', value: 'gt'},
                        {text: 'أصغر من', value: 'lt'},
                        {text: 'يحتوي', value: 'contains'},
                        {text: 'يبدأ بـ', value: 'starts'}
                    ]
                },
                ORDER: {
                    acceptReporters: false,
                    items: [
                        {text: 'تصاعديًّا', value: 'asc'},
                        {text: 'تنازليًّا', value: 'desc'}
                    ]
                }
            },
            blocks: [
                {
                    opcode: 'saveValue',
                    blockType: BlockType.COMMAND,
                    text: 'احفظ [VALUE] في المفتاح [KEY]',
                    arguments: {
                        VALUE: {
                            type: ArgumentType.STRING,
                            defaultValue: '0'
                        },
                        KEY: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أعلى نتيجة'
                        }
                    }
                },
                {
                    opcode: 'valueOf',
                    blockType: BlockType.REPORTER,
                    text: 'قيمة المفتاح [KEY] وإلّا [FALLBACK]',
                    arguments: {
                        KEY: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أعلى نتيجة'
                        },
                        FALLBACK: {
                            type: ArgumentType.STRING,
                            defaultValue: '0'
                        }
                    }
                },
                {
                    opcode: 'hasKey',
                    blockType: BlockType.BOOLEAN,
                    text: 'المفتاح [KEY] موجود؟',
                    arguments: {
                        KEY: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أعلى نتيجة'
                        }
                    }
                },
                {
                    opcode: 'deleteKey',
                    blockType: BlockType.COMMAND,
                    text: 'احذف المفتاح [KEY]',
                    arguments: {
                        KEY: {
                            type: ArgumentType.STRING,
                            defaultValue: 'أعلى نتيجة'
                        }
                    }
                },
                {
                    opcode: 'keyList',
                    blockType: BlockType.REPORTER,
                    text: 'كل المفاتيح'
                },
                '---',
                {
                    opcode: 'createTable',
                    blockType: BlockType.COMMAND,
                    text: 'أنشئ جدول [TABLE] بحقول [FIELDS]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        },
                        FIELDS: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الاسم، الدرجة'
                        }
                    }
                },
                {
                    opcode: 'dropTable',
                    blockType: BlockType.COMMAND,
                    text: 'احذف الجدول [TABLE]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'addRecord',
                    blockType: BlockType.COMMAND,
                    text: 'أضف إلى [TABLE] سجلًّا بالقيم [VALUES]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        },
                        VALUES: {
                            type: ArgumentType.STRING,
                            defaultValue: 'ليلى، 9'
                        }
                    }
                },
                {
                    opcode: 'records',
                    blockType: BlockType.REPORTER,
                    text: 'سجلات [TABLE]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'columnOf',
                    blockType: BlockType.REPORTER,
                    text: 'عمود [FIELD] من [TABLE]',
                    arguments: {
                        FIELD: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_FIELD
                        },
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'find',
                    blockType: BlockType.REPORTER,
                    text: 'سجلات [TABLE] حيث [FIELD] [OP] [VALUE]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        },
                        FIELD: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_FIELD
                        },
                        OP: {
                            type: ArgumentType.STRING,
                            menu: 'OP',
                            defaultValue: 'gt'
                        },
                        VALUE: {
                            type: ArgumentType.STRING,
                            defaultValue: '7'
                        }
                    }
                },
                '---',
                {
                    opcode: 'fieldOfRecord',
                    blockType: BlockType.REPORTER,
                    text: 'الحقل [FIELD] من السجل [ROW] في [TABLE]',
                    arguments: {
                        FIELD: {
                            type: ArgumentType.STRING,
                            defaultValue: 'الاسم'
                        },
                        ROW: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '1'
                        },
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'setFieldOfRecord',
                    blockType: BlockType.COMMAND,
                    text: 'اجعل الحقل [FIELD] للسجل [ROW] في [TABLE] = [VALUE]',
                    arguments: {
                        FIELD: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_FIELD
                        },
                        ROW: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '1'
                        },
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        },
                        VALUE: {
                            type: ArgumentType.STRING,
                            defaultValue: '10'
                        }
                    }
                },
                {
                    opcode: 'deleteRecord',
                    blockType: BlockType.COMMAND,
                    text: 'احذف السجل [ROW] من [TABLE]',
                    arguments: {
                        ROW: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '1'
                        },
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'countRecords',
                    blockType: BlockType.REPORTER,
                    text: 'عدد سجلات [TABLE]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'sortedRecords',
                    blockType: BlockType.REPORTER,
                    text: 'سجلات [TABLE] مرتّبة حسب [FIELD] [ORDER]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        },
                        FIELD: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_FIELD
                        },
                        ORDER: {
                            type: ArgumentType.STRING,
                            menu: 'ORDER',
                            defaultValue: 'desc'
                        }
                    }
                },
                {
                    opcode: 'showTable',
                    blockType: BlockType.COMMAND,
                    text: 'اعرض جدول [TABLE]',
                    arguments: {
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                },
                {
                    opcode: 'recordCard',
                    blockType: BlockType.REPORTER,
                    text: 'بطاقة السجل [ROW] من [TABLE]',
                    arguments: {
                        ROW: {
                            type: ArgumentType.NUMBER,
                            defaultValue: '1'
                        },
                        TABLE: {
                            type: ArgumentType.STRING,
                            defaultValue: DEFAULT_TABLE
                        }
                    }
                }
            ]
        };
    }

    saveValue (args) {
        data.saveValue(keyOf(args), valueOf(args));
    }

    valueOf (args) {
        const fallback = args.FALLBACK === undefined || args.FALLBACK === null ? '' : args.FALLBACK;
        return data.valueOf(keyOf(args), fallback);
    }

    hasKey (args) {
        return data.hasKey(keyOf(args));
    }

    deleteKey (args) {
        data.deleteKey(keyOf(args));
    }

    keyList () {
        const all = data.keys();
        return all.length ? all : [];
    }

    createTable (args) {
        data.createTable(tableOf(args), args.FIELDS);
    }

    dropTable (args) {
        data.dropTable(tableOf(args));
    }

    addRecord (args) {
        data.addRecord(tableOf(args), args.VALUES);
    }

    records (args) {
        return data.records(tableOf(args));
    }

    columnOf (args) {
        return data.column(tableOf(args), fieldOf(args));
    }

    find (args) {
        return data.find(tableOf(args), fieldOf(args), args.OP, args.VALUE);
    }

    fieldOfRecord (args) {
        return data.cell(tableOf(args), rowOf(args), fieldOf(args));
    }

    setFieldOfRecord (args) {
        data.setCell(tableOf(args), rowOf(args), fieldOf(args), valueOf(args));
    }

    deleteRecord (args) {
        data.deleteRecord(tableOf(args), rowOf(args));
    }

    countRecords (args) {
        return data.count(tableOf(args));
    }

    sortedRecords (args) {
        return data.sorted(tableOf(args), fieldOf(args), args.ORDER);
    }

    recordCard (args) {
        return data.card(tableOf(args), rowOf(args));
    }

    showTable (args) {
        openPanel(tableOf(args));
    }
}

export default NgDataBlocks;
