/**
 * «محاكي الأردوينو» — لوحٌ مرساة بجانب المنصّة، لا نافذة عائمة.
 *
 * The parts are the real `@wokwi/elements` components (MIT), and the layout is
 * the one a child needs while writing blocks: the board at the top, the six
 * parts it owns as a compact strip under it, and the serial monitor filling the
 * rest. The stage stays on screen, so a project can light the LED *and* move
 * the sprite in the same glance.
 *
 * The wokwi modules are pulled in with a dynamic import the first time the tab
 * is opened and never before: a child who does not use the category does not
 * download it.
 */
import React from 'react';
import PropTypes from 'prop-types';
import VM from 'scratch-vm';
import styles from './ng-arduino-panel.css';
import {boardFor} from '../../lib/extensions/ng-arduino-board';

// The whole package is fifty-odd parts and a lot of SVG; six of them are ours.
// Each import is written out in full on purpose: a computed request would make
// webpack pull the entire package into the editor bundle.
const PARTS = [
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/arduino-uno-element.js'),
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/led-element.js'),
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/servo-element.js'),
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/buzzer-element.js'),
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/potentiometer-element.js'),
    () => import(/* webpackChunkName: "wokwi-elements" */ '@wokwi/elements/dist/esm/hc-sr04-element.js')
];

let partsPromise = null;
const loadParts = () => {
    if (!partsPromise) {
        partsPromise = Promise.all(PARTS.map(load => load()))
            .catch(() => {
                // A blocked chunk must not take the editor down with it.
                partsPromise = null;
                throw new Error('wokwi-elements failed to load');
            });
    }
    return partsPromise;
};

class NgArduinoPanel extends React.Component {
    constructor (props) {
        super(props);
        this.state = {
            snapshot: null,
            partsReady: false,
            partsFailed: false
        };
        this.boardElement = null;
        this.ledElement = null;
        this.servoElement = null;
        this.buzzerElement = null;
        this.potElement = null;
        this.unsubscribe = null;
        this._loading = false;
    }

    componentDidMount () {
        this.board = boardFor(this.props.vm.runtime);
        this.unsubscribe = this.board.subscribe(snapshot => this.setState({snapshot}));
        this._loadPartsIfNeeded();
    }

    componentDidUpdate () {
        this._loadPartsIfNeeded();
        this._applySnapshot();
    }

    componentWillUnmount () {
        if (this.unsubscribe) this.unsubscribe();
    }

    _loadPartsIfNeeded () {
        if (this.state.partsReady || this.state.partsFailed || this._loading) return;
        this._loading = true;
        loadParts()
            .then(() => this.setState({partsReady: true}))
            .catch(() => this.setState({partsFailed: true}))
            .then(() => {
                this._loading = false;
            });
    }

    /**
     * Lit reads these as properties, not attributes, so they are written by hand
     * once the elements exist — the attributes would only carry strings.
     */
    _applySnapshot () {
        const snapshot = this.state.snapshot;
        if (!snapshot) return;
        if (this.boardElement) {
            this.boardElement.led13 = Boolean(snapshot.pins['13']);
            this.boardElement.ledPower = snapshot.running;
        }
        if (this.ledElement) {
            this.ledElement.value = Boolean(snapshot.ledOn);
            this.ledElement.color = 'red';
        }
        if (this.servoElement) this.servoElement.angle = snapshot.servoAngle;
        if (this.buzzerElement) this.buzzerElement.hasSignal = Boolean(snapshot.tone);
        if (this.potElement) {
            // The knob's own range is 0..100 by default; A0 needs the ADC's.
            this.potElement.min = 0;
            this.potElement.max = 1023;
            if (document.activeElement !== this.potElement) {
                this.potElement.value = snapshot.pot;
            }
        }
    }

    _onPotInput = event => {
        const value = event && event.detail !== undefined
            ? event.detail
            : (event && event.target ? event.target.value : 0);
        this.board.setPot(value);
    };

    _onDistance = event => {
        this.board.setDistance(event.target.value);
    };

    _onStart = () => {
        this.board.start();
    };

    _onStop = () => {
        this.board.stop();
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

        const status = [
            snapshot.running ? 'اللوحة تعمل' : 'اللوحة متوقّفة',
            `الطرف 13 ${snapshot.pins['13'] ? 'مرتفع' : 'منخفض'}`,
            `المؤازر ${snapshot.servoAngle}°`,
            `A0 = ${snapshot.pot}`
        ].join('  ·  ');

        return (
            <div
                className={styles.panel}
                dir="rtl"
            >
                <div className={styles.toolbar}>
                    <button
                        className={styles.startButton}
                        onClick={this._onStart}
                    >
                        {'تشغيل'}
                    </button>
                    <button
                        className={styles.toolButton}
                        onClick={this._onStop}
                    >
                        {'إيقاف'}
                    </button>
                    <button
                        className={styles.toolButton}
                        onClick={this._onClear}
                    >
                        {'مسح السجل'}
                    </button>
                    <button
                        className={`${styles.toolButton} ${styles.codeButton}`}
                        onClick={this._onToggleView}
                    >
                        {snapshot.view === 'code' ? 'عرض اللوحة' : 'الشيفرة المكافئة'}
                    </button>
                </div>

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
                            {this.state.partsFailed ? (
                                <div className={styles.notice}>
                                    {'تعذّر تحميل مكوّنات الأجزاء. أعد فتح التبويب بعد إعادة الاتصال.'}
                                </div>
                            ) : null}
                            {this.state.partsReady ? (
                                <React.Fragment>
                                    <div className={styles.pinChips}>
                                        {snapshot.usedPins.map(item => (
                                            <span
                                                className={styles.pinChip}
                                                key={item.pin}
                                            >
                                                {`${item.pin} · ${item.part}`}
                                            </span>
                                        ))}
                                    </div>
                                    <div className={styles.board}>
                                        <wokwi-arduino-uno
                                            ref={element => {
                                                this.boardElement = element;
                                            }}
                                        />
                                    </div>
                                </React.Fragment>
                            ) : (
                                <div className={styles.notice}>{'نجهّز اللوحة…'}</div>
                            )}
                        </div>

                        <div className={styles.parts}>
                            <div className={styles.part}>
                                <div className={styles.partArt}>
                                    <wokwi-led
                                        ref={element => {
                                            this.ledElement = element;
                                        }}
                                    />
                                </div>
                                <div className={styles.partName}>{`المصباح 13`}</div>
                                <div className={styles.partNote}>{snapshot.ledOn ? 'مضيء' : 'مطفأ'}</div>
                            </div>

                            <div className={`${styles.part} ${styles.widePart}`}>
                                <div className={`${styles.partArt} ${styles.servoArt}`}>
                                    <wokwi-servo
                                        ref={element => {
                                            this.servoElement = element;
                                        }}
                                    />
                                </div>
                                <div className={styles.partName}>{'المؤازر 9'}</div>
                                <div className={styles.partNote}>{`${snapshot.servoAngle}°`}</div>
                            </div>

                            <div className={styles.part}>
                                <div className={styles.partArt}>
                                    <wokwi-buzzer
                                        ref={element => {
                                            this.buzzerElement = element;
                                        }}
                                    />
                                </div>
                                <div className={styles.partName}>{'الجرس 8'}</div>
                                <div className={styles.partNote}>{snapshot.tone ? `${snapshot.tone.hertz} هرتز` : 'صامت'}</div>
                            </div>

                            <div className={styles.part}>
                                <div className={styles.partArt}>
                                    <wokwi-potentiometer
                                        ref={element => {
                                            this.potElement = element;
                                            if (element) element.addEventListener('input', this._onPotInput);
                                        }}
                                    />
                                </div>
                                <div className={styles.partName}>{'المقاومة A0'}</div>
                                <div className={styles.partNote}>{`${snapshot.pot} / 1023`}</div>
                            </div>

                            <div className={`${styles.part} ${styles.widePart}`}>
                                <div className={`${styles.partArt} ${styles.sonarArt}`}>
                                    <wokwi-hc-sr04 />
                                </div>
                                <div className={styles.partName}>{'حساس المسافة 7 · 6'}</div>
                                <div className={styles.partNote}>{`${snapshot.distance} سم`}</div>
                                <input
                                    className={styles.slider}
                                    max={400}
                                    min={2}
                                    onChange={this._onDistance}
                                    type="range"
                                    value={snapshot.distance}
                                />
                            </div>
                        </div>

                        <div className={styles.monitor}>
                            <div className={styles.monitorHead}>
                                <span className={styles.monitorDot} />
                                <span className={styles.monitorMeta}>{'serial 9600'}</span>
                                <span className={styles.monitorTitle}>{'المراقب التسلسلي'}</span>
                            </div>
                            <div className={styles.monitorLines}>
                                {snapshot.log.length === 0 ? (
                                    <div className={styles.monitorEmpty}>
                                        {'لا أسطر بعد. شغّل اللوحة أو استعمل «سجّل في المراقب».'}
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
                    <span className={`${styles.statusDot} ${snapshot.running ? styles.statusOn : ''}`} />
                    <span className={styles.footerText}>{status}</span>
                </div>
            </div>
        );
    }
}

NgArduinoPanel.propTypes = {
    vm: PropTypes.instanceOf(VM).isRequired
};

export default NgArduinoPanel;
