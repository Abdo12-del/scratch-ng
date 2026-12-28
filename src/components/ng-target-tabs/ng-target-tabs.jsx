/**
 * شريط التبويبين فوق منطقة الكائنات: «الكائنات» كما هي، و«الأردوينو».
 *
 * The second tab exists only while the Arduino category is loaded, which is the
 * promise made to a child: nothing new appears in the editor until they ask for
 * it. Picking the card is that ask, so the board comes up on its own then — not
 * a third tab that is always there, and never a window on top of the blocks.
 *
 * The tab shows a real board on a real cable, so it is named after the board and
 * not after a simulator.
 */
import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import styles from './ng-target-tabs.css';

const NgTargetTabs = props => {
    const showArduino = props.arduinoLoaded;
    const onArduino = props.activeTab === 'arduino';
    return (
        <div
            className={styles.wrapper}
            dir="rtl"
        >
            {showArduino ? (
                <div
                    className={styles.tabStrip}
                    role="tablist"
                >
                    <button
                        aria-selected={!onArduino}
                        className={classNames(styles.tab, onArduino ? null : styles.tabActive)}
                        onClick={props.onSelectObjects}
                        role="tab"
                    >
                        {'الكائنات'}
                    </button>
                    <button
                        aria-selected={onArduino}
                        className={classNames(styles.tab, onArduino ? styles.tabActive : null)}
                        onClick={props.onSelectArduino}
                        role="tab"
                    >
                        {'الأردوينو'}
                    </button>
                </div>
            ) : null}
            <div className={styles.content}>
                <div
                    className={styles.pane}
                    style={{display: onArduino ? 'none' : 'flex'}}
                >
                    {props.objectsPane}
                </div>
                {showArduino && onArduino ? (
                    <div className={classNames(styles.pane, styles.arduinoPane)}>
                        {props.arduinoPane}
                    </div>
                ) : null}
            </div>
        </div>
    );
};

NgTargetTabs.propTypes = {
    activeTab: PropTypes.oneOf(['objects', 'arduino']).isRequired,
    arduinoLoaded: PropTypes.bool.isRequired,
    arduinoPane: PropTypes.node,
    objectsPane: PropTypes.node,
    onSelectArduino: PropTypes.func.isRequired,
    onSelectObjects: PropTypes.func.isRequired
};

export default NgTargetTabs;
