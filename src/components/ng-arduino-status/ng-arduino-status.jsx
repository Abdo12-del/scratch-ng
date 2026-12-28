/**
 * أيقونة الأردوينو أعلى المحرّر: رمادية حين لا لوحة، خضراء حين يفتح المنفذ.
 *
 * The icon is the one place a child connects from, so it does what a connection
 * needs and nothing else: a click asks the browser for a device, a second click
 * (when green) opens a small card with «افصل» and a way back to the tab. The
 * colours are the two drawings in this folder, so the chip is never a CSS circle
 * pretending to be a board.
 */
import React from 'react';
import PropTypes from 'prop-types';
import VM from 'scratch-vm';
import classNames from 'classnames';
import styles from './ng-arduino-status.css';
import iconOn from './icon-connected.png';
import iconOff from './icon-disconnected.png';
import {ARDUINO_EXTENSION_ID, boardFor} from '../../lib/extensions/ng-arduino-board';
import {statusOf} from '../../lib/extensions/ng-arduino-status';

class NgArduinoStatus extends React.Component {
    constructor (props) {
        super(props);
        this.state = {
            snapshot: null,
            loaded: false,
            open: false,
            // البطاقة تُفتح نحو داخل الشاشة أيًّا كان موضع الأيقونة (RTL أو LTR).
            align: 'right'
        };
        this.unsubscribe = null;
        this._onDocumentDown = event => {
            if (!this.state.open) return;
            if (this.root && this.root.contains(event.target)) return;
            this.setState({open: false});
        };
    }

    componentDidMount () {
        const {vm} = this.props;
        this.board = boardFor(vm.runtime);
        this.unsubscribe = this.board.subscribe(snapshot => this.setState({snapshot}));
        this._onExtensionAdded = categoryInfo => {
            if (categoryInfo && categoryInfo.id === ARDUINO_EXTENSION_ID) {
                this.setState({loaded: true});
            }
        };
        vm.on('EXTENSION_ADDED', this._onExtensionAdded);
        this._syncLoaded();
        document.addEventListener('mousedown', this._onDocumentDown);
    }

    componentWillUnmount () {
        if (this.unsubscribe) this.unsubscribe();
        this.props.vm.removeListener('EXTENSION_ADDED', this._onExtensionAdded);
        document.removeEventListener('mousedown', this._onDocumentDown);
    }

    /** A project that already carries the blocks shows the chip on load too. */
    _syncLoaded () {
        const manager = this.props.vm.extensionManager;
        const loaded = Boolean(manager && manager.isExtensionLoaded &&
            manager.isExtensionLoaded(ARDUINO_EXTENSION_ID));
        if (loaded && !this.state.loaded) this.setState({loaded: true});
    }

    /** Open the card, and flip it if the chip sits near the window's edge. */
    _openCard (open) {
        const rect = this.root ? this.root.getBoundingClientRect() : null;
        const align = rect && rect.left < 264 ? 'left' : 'right';
        this.setState({open, align});
    }

    _onClick = () => {
        const status = statusOf(this.state.snapshot || {}, this.state.loaded);
        if (status.connected) {
            this._openCard(!this.state.open);
            return;
        }
        // The browser only shows its device list during a real click.
        this._openCard(true);
        this.board.connect().then(ok => {
            if (ok) {
                this.setState({open: false});
                // والتبويب يفتح نفسه، فيرى الطفل اللوحة فورًا.
                this.board.open('board');
            }
        });
    };

    _onDisconnect = () => {
        this.board.disconnect();
        this.setState({open: false});
    };

    _onOpenTab = () => {
        this.board.open('board');
        this.setState({open: false});
    };

    render () {
        const snapshot = this.state.snapshot || {};
        const status = statusOf(snapshot, this.state.loaded);
        if (!status.visible) return null;

        const detail = status.detail || (snapshot.notice ? '' : '');
        return (
            <div
                className={styles.root}
                ref={element => {
                    this.root = element;
                }}
            >
                <button
                    aria-label={status.label}
                    className={classNames(styles.chip, status.connected ? styles.chipOn : styles.chipOff)}
                    disabled={status.busy}
                    title={status.connected ? status.label : status.action}
                    type="button"
                    onClick={this._onClick}
                >
                    <img
                        alt=""
                        className={styles.icon}
                        src={status.connected ? iconOn : iconOff}
                    />
                    <span className={styles.text}>
                        {status.busy ? 'ننتظر جهازك…' : status.label}
                    </span>
                </button>

                {this.state.open ? (
                    <div
                        className={classNames(
                            styles.card,
                            this.state.align === 'left' ? styles.cardLeft : styles.cardRight
                        )}
                        dir="rtl"
                    >
                        <div className={styles.cardTitle}>{status.label}</div>
                        <div className={styles.cardHint}>{status.hint}</div>
                        {detail ? <div className={styles.cardError}>{detail}</div> : null}
                        <div className={styles.cardActions}>
                            {status.connected ? (
                                <button
                                    className={styles.cardButton}
                                    type="button"
                                    onClick={this._onDisconnect}
                                >
                                    {status.action}
                                </button>
                            ) : (
                                <button
                                    className={styles.cardButton}
                                    disabled={!status.canChoose}
                                    type="button"
                                    onClick={this._onClick}
                                >
                                    {status.action}
                                </button>
                            )}
                            <button
                                className={styles.cardLink}
                                type="button"
                                onClick={this._onOpenTab}
                            >
                                {'افتح تبويب الأردوينو'}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>
        );
    }
}

NgArduinoStatus.propTypes = {
    vm: PropTypes.instanceOf(VM).isRequired
};

export default NgArduinoStatus;
