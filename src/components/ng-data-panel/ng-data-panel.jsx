import React from 'react';
import {FormattedMessage} from 'react-intl';

import Modal from '../modal/modal.jsx';
import * as data from '../../lib/extensions/ng-data-store';
import {closePanel, subscribe} from '../../lib/extensions/ng-data-panel-store';

import styles from './ng-data-panel.css';

const emptyState = 'لم يُنشأ هذا الجدول بعد. ركّب كتلة «أنشئ جدولًا» ثم اضغط العلم الأخضر.';

/**
 * The window «اعرض جدول» opens: the same table the blocks read, drawn as a
 * table a child can look at, correct and re-sort.
 *
 * App Inventor keeps TinyDB in a black box, and App Lab hides its data behind a
 * separate tab; here the data is on the stage's own overlay, in the project's
 * colours and Arabic, and it is **editable** — a child can fix a wrong cell with
 * a click instead of rebuilding the record. What the panel writes, the blocks
 * read at once, because both go through ng-data-store.
 */
class NgDataPanel extends React.Component {
    constructor (props) {
        super(props);
        this.state = {
            open: false,
            table: '',
            tables: [],
            columns: [],
            rows: [],
            query: '',
            sortField: '',
            sortOrder: 'asc'
        };
        this._unsubscribe = null;
    }

    componentDidMount () {
        this._unsubscribe = subscribe(next => {
            if (!next.open) {
                this.setState({open: false});
                return;
            }
            const tables = data.tables();
            const table = next.table || tables[0] || '';
            this.setState({
                open: true,
                table,
                query: '',
                sortField: '',
                sortOrder: 'asc'
            }, () => this._refresh());
        });
    }

    componentWillUnmount () {
        if (this._unsubscribe) this._unsubscribe();
    }

    _refresh () {
        const {table} = this.state;
        const stored = data.table(table);
        this.setState({
            tables: data.tables(),
            columns: stored.columns.slice(),
            rows: stored.rows.map((row, index) => ({
                // The record number a child sees is its position, counting from 1,
                // exactly like a Scratch list.
                index: index + 1,
                cells: stored.columns.reduce((cells, column) => {
                    cells[column] = row[column] === undefined ? '' : row[column];
                    return cells;
                }, {})
            }))
        });
    }

    _viewRows () {
        const {rows, query, sortField, sortOrder} = this.state;
        const needle = query.trim().toLowerCase();
        let out = rows;
        if (needle) {
            out = out.filter(row => Object.keys(row.cells).some(column =>
                String(row.cells[column]).toLowerCase().includes(needle)));
        }
        if (sortField) {
            const direction = sortOrder === 'desc' ? -1 : 1;
            out = out.slice().sort((a, b) =>
                direction * data.compare(a.cells[sortField], b.cells[sortField]));
        }
        return out;
    }

    _selectTable (table) {
        this.setState({table, query: '', sortField: '', sortOrder: 'asc'}, () => this._refresh());
    }

    _sortBy (column) {
        const same = this.state.sortField === column;
        this.setState({
            sortField: column,
            sortOrder: same && this.state.sortOrder === 'asc' ? 'desc' : 'asc'
        });
    }

    _changeCell (index, column, value) {
        const rows = this.state.rows.map(row => {
            if (row.index !== index) return row;
            return {
                index: row.index,
                cells: Object.assign({}, row.cells, {[column]: value})
            };
        });
        this.setState({rows});
    }

    _commitCell (index, column, value) {
        data.setCell(this.state.table, index, column, value);
    }

    _addRecord () {
        data.addRecord(this.state.table, []);
        this._refresh();
    }

    _deleteRecord (index) {
        data.deleteRecord(this.state.table, index);
        this._refresh();
    }

    render () {
        const {open, table, tables, columns, query, sortField, sortOrder} = this.state;
        if (!open) return null;
        const rows = this._viewRows();
        return (
            <Modal
                className={styles.modal}
                contentLabel={(
                    <FormattedMessage
                        defaultMessage="البيانات"
                        description="Title of the Ng data window"
                        id="ng.data.panel.title"
                    />
                )}
                isRtl
                onRequestClose={closePanel}
            >
                <div
                    className={styles.body}
                    dir="rtl"
                >
                    <div className={styles.toolbar}>
                        <span className={styles.tablesLabel}>{'الجداول'}</span>
                        <div className={styles.tables}>
                            {tables.length ? tables.map(name => (
                                <button
                                    key={name}
                                    className={name === table ? styles.tableChipActive : styles.tableChip}
                                    type="button"
                                    onClick={() => this._selectTable(name)}
                                >
                                    {name}
                                </button>
                            )) : (
                                <span className={styles.muted}>{'لا يوجد جدول بعد'}</span>
                            )}
                        </div>
                        <input
                            aria-label={'ابحث في الجدول'}
                            className={styles.search}
                            placeholder={'ابحث…'}
                            type="search"
                            value={query}
                            onChange={event => this.setState({query: event.target.value})}
                        />
                    </div>

                    {columns.length ? (
                        <div className={styles.gridWrap}>
                            <table className={styles.grid}>
                                <thead>
                                    <tr>
                                        <th
                                            className={styles.numberCell}
                                            scope="col"
                                        >{'#'}</th>
                                        {columns.map(column => (
                                            <th
                                                key={column}
                                                scope="col"
                                            >
                                                <button
                                                    className={styles.sortButton}
                                                    title={'رتّب حسب هذا الحقل'}
                                                    type="button"
                                                    onClick={() => this._sortBy(column)}
                                                >
                                                    {column}
                                                    {sortField === column ? (
                                                        <span className={styles.sortMark}>
                                                            {sortOrder === 'asc' ? '▲' : '▼'}
                                                        </span>
                                                    ) : null}
                                                </button>
                                            </th>
                                        ))}
                                        <th
                                            className={styles.numberCell}
                                            scope="col"
                                        >{''}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map(row => (
                                        <tr key={row.index}>
                                            <td className={styles.numberCell}>{row.index}</td>
                                            {columns.map(column => (
                                                <td key={column}>
                                                    <input
                                                        aria-label={`${column} ${row.index}`}
                                                        className={styles.cell}
                                                        value={row.cells[column]}
                                                        onChange={event =>
                                                            this._changeCell(row.index, column, event.target.value)}
                                                        onBlur={event =>
                                                            this._commitCell(row.index, column, event.target.value)}
                                                    />
                                                </td>
                                            ))}
                                            <td className={styles.numberCell}>
                                                <button
                                                    className={styles.deleteButton}
                                                    title={'احذف هذا السجل'}
                                                    type="button"
                                                    onClick={() => this._deleteRecord(row.index)}
                                                >
                                                    {'✕'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {rows.length === 0 ? (
                                        <tr>
                                            <td
                                                className={styles.emptyCell}
                                                colSpan={columns.length + 2}
                                            >
                                                {query ? 'لا سجل يطابق البحث.' : 'الجدول فارغ — أضف سجلًا.'}
                                            </td>
                                        </tr>
                                    ) : null}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className={styles.empty}>{emptyState}</p>
                    )}

                    <div className={styles.footer}>
                        <span className={styles.count}>
                            {`${this.state.rows.length} سجل`}
                        </span>
                        <button
                            className={styles.primaryButton}
                            disabled={!columns.length}
                            type="button"
                            onClick={() => this._addRecord()}
                        >
                            {'أضف سجلًا'}
                        </button>
                        <button
                            className={styles.secondaryButton}
                            type="button"
                            onClick={closePanel}
                        >
                            {'أغلق'}
                        </button>
                    </div>
                </div>
            </Modal>
        );
    }
}

export default NgDataPanel;
