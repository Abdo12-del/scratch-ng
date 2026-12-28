/**
 * «الأردوينو» — اللوحة الحقيقية، لا محاكاة لها.
 *
 * What this panel shows is a board drawing that mirrors what the blocks sent to
 * the Uno on the desk, a real serial monitor fed by the same cable, and one
 * button that opens the browser's port chooser. There are no pretend parts any
 * more: a lit LED here means a lit LED there, and if nothing is plugged in the
 * panel says so instead of playing a video of a board.
 *
 * The drawing is the real `@wokwi/elements` Uno (MIT) — the same SVG the Wokwi
 * editor uses — pulled in with a dynamic import the first time the tab shows.
 */
import React from 'react';
import PropTypes from 'prop-types';
import VM from 'scratch-vm';
import styles from './ng-arduino-panel.css';
import {boardFor} from '../../lib/extensions/ng-arduino-board';
import {ARDUINO_MESSAGES} from '../../lib/extensions/ng-arduino-status';

// One element is enough now: the parts are on the desk, not on the screen.
const PARTS = [
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/arduino-uno-element.js')
];

let boardPromise = null;
const loadBoard = () => {
    if (!boardPromise) {
        boardPromise = Promise.all(PARTS.map(load => load()))
            .catch(() => {
                // A blocked chunk must not take the editor down with it.
                boardPromise = null;
                throw new Error('wokwi-elements failed to load');
            });
    }
    return boardPromise;
};

// الجملة نفسها في الأيقونة وفي التبويب: مصدر واحد في ng-arduino-status.js.
const MESSAGES = ARDUINO_MESSAGES;

class NgArduinoPanel extends React.Component {
    constructor (props) {
        super(props);
        this.state = {
            snapshot: null,
            boardReady: false,
            boardFailed: false
        };
        this.boardElement = null;
        this.unsubscribe = null;
        this._loading = false;
    }

    componentDidMount () {
        this.board = boardFor(this.props.vm.runtime);
        this.unsubscribe = this.board.subscribe(snapshot => this.setState({snapshot}));
        this._loadBoardIfNeeded();
    }

    componentDidUpdate () {
        this._loadBoardIfNeeded();
        this._applySnapshot();
    }

    componentWillUnmount () {
        if (this.unsubscribe) this.unsubscribe();
    }

    _loadBoardIfNeeded () {
        if (this.state.boardReady || this.state.boardFailed || this._loading) return;
        this._loading = true;
        loadBoard()
            .then(() => this.setState({boardReady: true}))
            .catch(() => this.setState({boardFailed: true}))
            .then(() => {
                this._loading = false;
            });
    }

    /**
     * Lit reads properties, not attributes, so the board's lamps are written
     * once the element exists.
     */
    _applySnapshot () {
        const snapshot = this.state.snapshot;
        if (!snapshot || !this.boardElement) return;
        // لا ضوء إلا من قراءة وصلت من اللوحة: pins لا تُملأ إلا بسطر G من السلك.
        this.boardElement.led13 = snapshot.pins['13'] === 1;
        this.boardElement.ledPower = snapshot.connected;
        this.boardElement.ledTX = Boolean(snapshot.tone);
    }

    _onConnect = () => {
        this.board.connect();
    };

    _onDisconnect = () => {
        this.board.disconnect();
    };

    _onClear = () => {
        this.board.clearLog();
    };

    _onToggleView = () => {
        const view = this.state.snapshot && this.state.snapshot.view === 'code' ? 'board' : 'code';
        this.board.setView(view);
    };

    render () {
        const snapshot = this.state.snapshot;
        if (!snapshot) return null;

        const message = snapshot.error ? MESSAGES[snapshot.error] || MESSAGES.failed : '';

        // الشريط السفلي يقول ما نعرفه فقط: لا «الطرف 13 منخفض» إن لم يصل
        // سطر من اللوحة، ولا «المؤازر 90°» إن لم نرسل زاوية قط.
        const facts = [snapshot.connected ? 'اللوحة موصولة' : 'لا لوحة موصولة'];
        if (snapshot.pins['13'] === 1) facts.push('الطرف 13 مرتفع');
        if (snapshot.pins['13'] === 0) facts.push('الطرف 13 منخفض');
        if (snapshot.servoAngle !== null && snapshot.servoAngle !== undefined) {
            facts.push(`المؤازر ${snapshot.servoAngle}° (أُرسل)`);
        }
        if (snapshot.distance !== null && snapshot.distance !== undefined) {
            facts.push(`المسافة ${snapshot.distance} سم`);
        }
        const status = facts.join('  ·  ');

        return (
            <div
                className={styles.panel}
                dir="rtl"
            >
                <div className={styles.connectBar}>
                    <span className={`${styles.statusDot} ${snapshot.connected ? styles.statusOn : ''}`} />
                    <span className={styles.connectText}>
                        {snapshot.connected ? 'متصل بلوحة أردوينو' : 'لا لوحة موصولة'}
                    </span>
                    {snapshot.connected ? (
                        <button
                            className={styles.toolButton}
                            onClick={this._onDisconnect}
                        >
                            {'افصل'}
                        </button>
                    ) : (
                        <button
                            className={styles.toolButton}
                            disabled={snapshot.connecting || !snapshot.supported}
                            onClick={this._onConnect}
                        >
                            {snapshot.connecting ? 'ننتظر جهازك…' : 'اختر جهازًا'}
                        </button>
                    )}
                    <button
                        className={`${styles.toolButton} ${styles.codeButton}`}
                        onClick={this._onToggleView}
                    >
                        {snapshot.view === 'code' ? 'عرض اللوحة' : 'الشيفرة المكافئة'}
                    </button>
                </div>

                {!snapshot.connected && !snapshot.connecting ? (
                    <div className={styles.hintBar}>
                        {'أسرع طريق: اضغط أيقونة الأردوينو أعلى الشاشة، فتصير خضراء بعد اختيار جهازك.'}
                    </div>
                ) : null}

                {message ? (
                    <div className={styles.message}>{message}</div>
                ) : null}

                {snapshot.notice ? (
                    <div className={styles.noticeBar}>{snapshot.notice}</div>
                ) : null}

                {!snapshot.supported ? (
                    <div className={styles.message}>
                        {'الكتل تعمل مع Chrome أو Edge على حاسوب. يمكنك دائمًا قراءة الشيفرة المكافئة بلا لوحة.'}
                    </div>
                ) : null}

                {snapshot.view === 'code' ? (
                    <div className={styles.codePane}>
                        <div className={styles.codeHint}>
                            {'شيفرة الأردوينو التي تقابل بناتك. للقراءة فقط: لا نرفعها إلى لوحة.'}
                        </div>
                        <pre className={styles.code}>{snapshot.code}</pre>
                    </div>
                ) : (
                    <div className={styles.body}>
                        <div className={styles.boardZone}>
                            <span className={styles.boardCaption}>{'اللوحة الحقيقية على سلك USB'}</span>
                            {this.state.boardFailed ? (
                                <div className={styles.notice}>
                                    {'تعذّر تحميل رسم اللوحة. أعد فتح التبويب بعد إعادة الاتصال.'}
                                </div>
                            ) : null}
                            {this.state.boardReady ? (
                                <div className={styles.board}>
                                    <wokwi-arduino-uno
                                        ref={element => {
                                            this.boardElement = element;
                                        }}
                                    />
                                </div>
                            ) : (
                                <div className={styles.notice}>{'نجهّز اللوحة…'}</div>
                            )}
                        </div>

                        <div className={styles.monitor}>
                            <div className={styles.monitorHead}>
                                <span className={styles.monitorMeta}>{'serial 9600'}</span>
                                <span className={styles.monitorTitle}>{'المراقب التسلسلي'}</span>
                                <button
                                    className={styles.clearButton}
                                    onClick={this._onClear}
                                >
                                    {'مسح'}
                                </button>
                            </div>
                            <div className={styles.monitorLines}>
                                {snapshot.log.length === 0 ? (
                                    <div className={styles.monitorEmpty}>
                                        {'لا أسطر: المراقب يعرض ما يرسله السلك فقط.'}
                                    </div>
                                ) : null}
                                {snapshot.log.map((line, index) => (
                                    <div
                                        className={styles.monitorLine}
                                        key={`${line.clock}-${index}`}
                                    >
                                        <span className={styles.monitorClock}>{line.clock}</span>
                                        <span className={styles.monitorText}>{line.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className={styles.footer}>
                    <span className={styles.footerText}>{status}</span>
                    <a
                        className={styles.firmwareLink}
                        download="ng-arduino.ino"
                        href={snapshot.firmwareURL}
                        title={'ارفع هذا السكتش إلى اللوحة مرة واحدة'}
                    >
                        {'سكتش اللوحة (.ino)'}
                    </a>
                </div>
            </div>
        );
    }
}

NgArduinoPanel.propTypes = {
    vm: PropTypes.instanceOf(VM).isRequired
};

export default NgArduinoPanel;
