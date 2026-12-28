/**
 * «الأردوينو» كاسم تبويب لا كنافذة — والتبويب لا يظهر إلّا بعد إضافة الإضافة،
 * ثم يُختار وحده ليقع نظر الطفل على اللوحة الحقيقية فورًا. لا محاكي هنا: بيانات
 * التبويب كلها مما مشى في سلك USB.
 *
 * The state lives here rather than in the GUI because two things can ask for the
 * board: the child (a click on the tab) and a block (anything that moves a part
 * bumps `tabRequest` in the board store). Both end in the same place.
 */
import React from 'react';
import PropTypes from 'prop-types';
import VM from 'scratch-vm';
import NgTargetTabsComponent from '../components/ng-target-tabs/ng-target-tabs.jsx';
import NgArduinoPanel from '../components/ng-arduino-panel/ng-arduino-panel.jsx';
import {ARDUINO_EXTENSION_ID, boardFor} from '../lib/extensions/ng-arduino-board';

class NgTargetTabs extends React.Component {
    constructor (props) {
        super(props);
        this.state = {
            arduinoLoaded: false,
            activeTab: 'objects'
        };
        this.unsubscribeBoard = null;
        this.lastTabRequest = 0;
    }

    componentDidMount () {
        const {vm} = this.props;
        this.board = boardFor(vm.runtime);
        this.lastTabRequest = this.board.tabRequest;
        this.unsubscribeBoard = this.board.subscribe(this._onBoardChange);
        this._onExtensionAdded = categoryInfo => {
            if (!categoryInfo || categoryInfo.id !== ARDUINO_EXTENSION_ID) return;
            // The card was just picked: the board comes up by itself.
            this.setState({arduinoLoaded: true, activeTab: 'arduino'});
        };
        vm.on('EXTENSION_ADDED', this._onExtensionAdded);
        this._syncLoadedExtension();
    }

    componentWillUnmount () {
        if (this.unsubscribeBoard) this.unsubscribeBoard();
        this.props.vm.removeListener('EXTENSION_ADDED', this._onExtensionAdded);
    }

    /**
     * A project that already carries the Arduino blocks opens on its board; a
     * project without them keeps the editor exactly as it was.
     */
    _syncLoadedExtension () {
        const manager = this.props.vm.extensionManager;
        const loaded = Boolean(manager && manager.isExtensionLoaded && manager.isExtensionLoaded(ARDUINO_EXTENSION_ID));
        if (loaded && !this.state.arduinoLoaded) {
            this.setState({arduinoLoaded: true, activeTab: 'arduino'});
        }
    }

    _onBoardChange = snapshot => {
        // A block asked to show the board (start, «أظهر الشيفرة المكافئة»…).
        if (snapshot.tabRequest === this.lastTabRequest) return;
        this.lastTabRequest = snapshot.tabRequest;
        if (!this.state.arduinoLoaded) {
            this._syncLoadedExtension();
        }
        if (this.state.activeTab !== 'arduino') this.setState({activeTab: 'arduino'});
    };

    _selectObjects = () => {
        this.setState({activeTab: 'objects'});
    };

    _selectArduino = () => {
        this.setState({activeTab: 'arduino'});
    };

    render () {
        return (
            <NgTargetTabsComponent
                activeTab={this.state.arduinoLoaded ? this.state.activeTab : 'objects'}
                arduinoLoaded={this.state.arduinoLoaded}
                arduinoPane={<NgArduinoPanel vm={this.props.vm} />}
                objectsPane={this.props.objectsPane}
                onSelectArduino={this._selectArduino}
                onSelectObjects={this._selectObjects}
            />
        );
    }
}

NgTargetTabs.propTypes = {
    objectsPane: PropTypes.node,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default NgTargetTabs;
