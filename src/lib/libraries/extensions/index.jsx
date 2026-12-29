import React from 'react';
import {FormattedMessage} from 'react-intl';

import musicIconURL from './music/music.png';
import musicInsetIconURL from './music/music-small.svg';

import penIconURL from './pen/pen.png';
import penInsetIconURL from './pen/pen-small.svg';

import ngCameraIconURL from './ng-camera/icon.png';
import ngCameraInsetIconURL from './ng-camera/small.svg';

import ngAiIconURL from './ng-ai/icon.png';
import ngAiInsetIconURL from './ng-ai/small.svg';

import ngVoiceIconURL from './ng-voice/icon.png';
import ngVoiceInsetIconURL from './ng-voice/small.svg';

import ngArabicIconURL from './ng-arabic/icon.png';
import ngArabicInsetIconURL from './ng-arabic/small.svg';

import ngRobotIconURL from './ng-robot/icon.png';
import ngRobotInsetIconURL from './ng-robot/small.svg';

import ngFilesIconURL from './ng-files/icon.png';
import ngFilesInsetIconURL from './ng-files/small.svg';

import ngClipboardIconURL from './ng-clipboard/icon.png';
import ngClipboardInsetIconURL from './ng-clipboard/small.svg';

import ngArduinoIconURL from './ng-arduino/icon.png';
import ngArduinoInsetIconURL from './ng-arduino/small.svg';

import ngDataIconURL from './ng-data/icon.png';
import ngDataInsetIconURL from './ng-data/small.svg';
import ngPhysicsIconURL from './ng-physics/icon.png';
import ngPhysicsInsetIconURL from './ng-physics/small.svg';

import text2speechIconURL from './text2speech/text2speech.png';
import text2speechInsetIconURL from './text2speech/text2speech-small.svg';

import translateIconURL from './translate/translate.png';
import translateInsetIconURL from './translate/translate-small.png';

import makeymakeyIconURL from './makeymakey/makeymakey.png';
import makeymakeyInsetIconURL from './makeymakey/makeymakey-small.svg';

import microbitIconURL from './microbit/microbit.png';
import microbitInsetIconURL from './microbit/microbit-small.svg';
import microbitConnectionIconURL from './microbit/microbit-illustration.svg';
import microbitConnectionSmallIconURL from './microbit/microbit-small.svg';

import ev3IconURL from './ev3/ev3.png';
import ev3InsetIconURL from './ev3/ev3-small.svg';
import ev3ConnectionIconURL from './ev3/ev3-hub-illustration.svg';
import ev3ConnectionSmallIconURL from './ev3/ev3-small.svg';

import wedo2IconURL from './wedo2/wedo.png'; // TODO: Rename file names to match variable/prop names?
import wedo2InsetIconURL from './wedo2/wedo-small.svg';
import wedo2ConnectionIconURL from './wedo2/wedo-illustration.svg';
import wedo2ConnectionSmallIconURL from './wedo2/wedo-small.svg';
import wedo2ConnectionTipIconURL from './wedo2/wedo-button-illustration.svg';

import boostIconURL from './boost/boost.png';
import boostInsetIconURL from './boost/boost-small.svg';
import boostConnectionIconURL from './boost/boost-illustration.svg';
import boostConnectionSmallIconURL from './boost/boost-small.svg';
import boostConnectionTipIconURL from './boost/boost-button-illustration.svg';

import gdxforIconURL from './gdxfor/gdxfor.png';
import gdxforInsetIconURL from './gdxfor/gdxfor-small.svg';
import gdxforConnectionIconURL from './gdxfor/gdxfor-illustration.svg';
import gdxforConnectionSmallIconURL from './gdxfor/gdxfor-small.svg';

import twIcon from './tw/tw.svg';
import customExtensionIcon from './custom/custom.svg';
import returnIcon from './custom/return.svg';
import {APP_NAME} from '../../brand';

export default [
    {
        name: (
            <FormattedMessage
                defaultMessage="الكاميرا"
                description="Name for the Ng camera extension"
                id="ng.extension.camera.name"
            />
        ),
        extensionId: 'ngCamera',
        iconURL: ngCameraIconURL,
        insetIconURL: ngCameraInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="شغّل الكاميرا واقرأ ما ترى: الوجوه والألوان والحركة."
                description="Description for the Ng camera extension"
                id="ng.extension.camera.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الذكاء الاصطناعي"
                description="Name for the Ng AI extension"
                id="ng.extension.ai.name"
            />
        ),
        extensionId: 'ngAI',
        iconURL: ngAiIconURL,
        insetIconURL: ngAiInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="درّب الحاسوب بأمثلتك: صنّف النصوص والصور، واعرف لماذا أجاب."
                description="Description for the Ng AI extension"
                id="ng.extension.ai.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الصوت والكلام"
                description="Name for the Ng voice extension"
                id="ng.extension.voice.name"
            />
        ),
        extensionId: 'ngVoice',
        iconURL: ngVoiceIconURL,
        insetIconURL: ngVoiceInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="درّب كلمة أمر بصوتك، واجعل المشروع يسمعها ويفهمها."
                description="Description for the Ng voice extension"
                id="ng.extension.voice.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="اللغة العربية"
                description="Name for the Ng Arabic extension"
                id="ng.extension.arabic.name"
            />
        ),
        extensionId: 'ngArabic',
        iconURL: ngArabicIconURL,
        insetIconURL: ngArabicInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="نسبة الإيجابية، الكلمات المؤثرة، نوع الجملة، ومعجم صفّك."
                description="Description for the Ng Arabic extension"
                id="ng.extension.arabic.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الروبوت"
                description="Name for the Ng robot extension"
                id="ng.extension.robot.name"
            />
        ),
        extensionId: 'ngRobot',
        iconURL: ngRobotIconURL,
        insetIconURL: ngRobotInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="مهام بأولويات، المسافة إلى الحائط، يد التحكّم، وميل الجهاز."
                description="Description for the Ng robot extension"
                id="ng.extension.robot.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الملفات"
                description="Name for the Ng files extension"
                id="ng.extension.files.name"
            />
        ),
        extensionId: 'ngFiles',
        iconURL: ngFilesIconURL,
        insetIconURL: ngFilesInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="احفظ نصًّا في ملف باسمه، واقرأه أو نزّله على جهازك."
                description="Description for the Ng files extension"
                id="ng.extension.files.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الفيزياء"
                description="Name for the Ng physics extension"
                id="ng.extension.physics.name"
            />
        ),
        extensionId: 'ngPhysics',
        iconURL: ngPhysicsIconURL,
        insetIconURL: ngPhysicsInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="الكرات تسقط وتتصادم وترتد وتتكوّم: جاذبية حقيقية بقوانين Box2D."
                description="Description for the Ng physics extension"
                id="ng.extension.physics.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="البيانات"
                description="Name for the Ng data extension"
                id="ng.extension.data.name"
            />
        ),
        extensionId: 'ngData',
        iconURL: ngDataIconURL,
        insetIconURL: ngDataInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="احفظ قيمة بمفتاح، أو أنشئ جدولًا من سجلات وحقول، وابحث فيه ورتّبه."
                description="Description for the Ng data extension"
                id="ng.extension.data.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الأردوينو"
                description="Name for the Ng Arduino extension"
                id="ng.extension.arduino.name"
            />
        ),
        extensionId: 'ngArduino',
        iconURL: ngArduinoIconURL,
        insetIconURL: ngArduinoInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="لوحة أردوينو حقيقية على كابل USB: أطراف ومصباح ومؤازر وجرس وحساسات، وشيفرة مكافئة."
                description="Description for the Ng Arduino extension"
                id="ng.extension.arduino.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="الحافظة"
                description="Name for the Ng clipboard extension"
                id="ng.extension.clipboard.name"
            />
        ),
        extensionId: 'ngClipboard',
        iconURL: ngClipboardIconURL,
        insetIconURL: ngClipboardInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="انسخ نصًّا من مشروعك والصقه في برنامج آخر."
                description="Description for the Ng clipboard extension"
                id="ng.extension.clipboard.description"
            />
        ),
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Music"
                description="Name for the 'Music' extension"
                id="gui.extension.music.name"
            />
        ),
        extensionId: 'music',
        iconURL: musicIconURL,
        insetIconURL: musicInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Play instruments and drums."
                description="Description for the 'Music' extension"
                id="gui.extension.music.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Pen"
                description="Name for the 'Pen' extension"
                id="gui.extension.pen.name"
            />
        ),
        extensionId: 'pen',
        iconURL: penIconURL,
        insetIconURL: penInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Draw with your sprites."
                description="Description for the 'Pen' extension"
                id="gui.extension.pen.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Text to Speech"
                description="Name for the Text to Speech extension"
                id="gui.extension.text2speech.name"
            />
        ),
        extensionId: 'text2speech',
        collaborator: 'Amazon Web Services',
        iconURL: text2speechIconURL,
        insetIconURL: text2speechInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Make your projects talk."
                description="Description for the Text to speech extension"
                id="gui.extension.text2speech.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        internetConnectionRequired: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Translate"
                description="Name for the Translate extension"
                id="gui.extension.translate.name"
            />
        ),
        extensionId: 'translate',
        collaborator: 'Google',
        iconURL: translateIconURL,
        insetIconURL: translateInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Translate text into many languages."
                description="Description for the Translate extension"
                id="gui.extension.translate.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        internetConnectionRequired: true
    },
    {
        name: 'Makey Makey',
        extensionId: 'makeymakey',
        collaborator: 'JoyLabz',
        iconURL: makeymakeyIconURL,
        insetIconURL: makeymakeyInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Make anything into a key."
                description="Description for the 'Makey Makey' extension"
                id="gui.extension.makeymakey.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: 'micro:bit',
        extensionId: 'microbit',
        collaborator: 'micro:bit',
        iconURL: microbitIconURL,
        insetIconURL: microbitInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Connect your projects with the world."
                description="Description for the 'micro:bit' extension"
                id="gui.extension.microbit.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        disabled: false,
        bluetoothRequired: true,
        internetConnectionRequired: true,
        launchPeripheralConnectionFlow: true,
        useAutoScan: false,
        connectionIconURL: microbitConnectionIconURL,
        connectionSmallIconURL: microbitConnectionSmallIconURL,
        connectingMessage: (
            <FormattedMessage
                defaultMessage="Connecting"
                description="Message to help people connect to their micro:bit."
                id="gui.extension.microbit.connectingMessage"
            />
        ),
        helpLink: 'https://scratch.mit.edu/microbit'
    },
    {
        name: 'LEGO MINDSTORMS EV3',
        extensionId: 'ev3',
        collaborator: 'LEGO',
        iconURL: ev3IconURL,
        insetIconURL: ev3InsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Build interactive robots and more."
                description="Description for the 'LEGO MINDSTORMS EV3' extension"
                id="gui.extension.ev3.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        disabled: false,
        bluetoothRequired: true,
        internetConnectionRequired: true,
        launchPeripheralConnectionFlow: true,
        useAutoScan: false,
        connectionIconURL: ev3ConnectionIconURL,
        connectionSmallIconURL: ev3ConnectionSmallIconURL,
        connectingMessage: (
            <FormattedMessage
                defaultMessage="Connecting. Make sure the pin on your EV3 is set to 1234."
                description="Message to help people connect to their EV3. Must note the PIN should be 1234."
                id="gui.extension.ev3.connectingMessage"
            />
        ),
        helpLink: 'https://scratch.mit.edu/ev3'
    },
    {
        name: 'LEGO BOOST',
        extensionId: 'boost',
        collaborator: 'LEGO',
        iconURL: boostIconURL,
        insetIconURL: boostInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Bring robotic creations to life."
                description="Description for the 'LEGO BOOST' extension"
                id="gui.extension.boost.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        disabled: false,
        bluetoothRequired: true,
        internetConnectionRequired: true,
        launchPeripheralConnectionFlow: true,
        useAutoScan: true,
        connectionIconURL: boostConnectionIconURL,
        connectionSmallIconURL: boostConnectionSmallIconURL,
        connectionTipIconURL: boostConnectionTipIconURL,
        connectingMessage: (
            <FormattedMessage
                defaultMessage="Connecting"
                description="Message to help people connect to their BOOST."
                id="gui.extension.boost.connectingMessage"
            />
        ),
        helpLink: 'https://scratch.mit.edu/boost'
    },
    {
        name: 'LEGO Education WeDo 2.0',
        extensionId: 'wedo2',
        collaborator: 'LEGO',
        iconURL: wedo2IconURL,
        insetIconURL: wedo2InsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Build with motors and sensors."
                description="Description for the 'LEGO WeDo 2.0' extension"
                id="gui.extension.wedo2.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        disabled: false,
        bluetoothRequired: true,
        internetConnectionRequired: true,
        launchPeripheralConnectionFlow: true,
        useAutoScan: true,
        connectionIconURL: wedo2ConnectionIconURL,
        connectionSmallIconURL: wedo2ConnectionSmallIconURL,
        connectionTipIconURL: wedo2ConnectionTipIconURL,
        connectingMessage: (
            <FormattedMessage
                defaultMessage="Connecting"
                description="Message to help people connect to their WeDo."
                id="gui.extension.wedo2.connectingMessage"
            />
        ),
        helpLink: 'https://scratch.mit.edu/wedo'
    },
    {
        name: 'Go Direct Force & Acceleration',
        extensionId: 'gdxfor',
        collaborator: 'Vernier',
        iconURL: gdxforIconURL,
        insetIconURL: gdxforInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Sense push, pull, motion, and spin."
                description="Description for the Vernier Go Direct Force and Acceleration sensor extension"
                id="gui.extension.gdxfor.description"
            />
        ),
        tags: ['scratch'],
        featured: true,
        disabled: false,
        bluetoothRequired: true,
        internetConnectionRequired: true,
        launchPeripheralConnectionFlow: true,
        useAutoScan: false,
        connectionIconURL: gdxforConnectionIconURL,
        connectionSmallIconURL: gdxforConnectionSmallIconURL,
        connectingMessage: (
            <FormattedMessage
                defaultMessage="Connecting"
                description="Message to help people connect to their force and acceleration sensor."
                id="gui.extension.gdxfor.connectingMessage"
            />
        ),
        helpLink: 'https://scratch.mit.edu/vernier'
    },
    {
        // not really an extension, but it's easiest to present it as one
        name: (
            <FormattedMessage
                defaultMessage="Custom Reporters"
                description="Name of custom reporters extension"
                id="tw.customReporters.name"
            />
        ),
        extensionId: 'procedures_enable_return',
        iconURL: returnIcon,
        description: (
            <FormattedMessage
                defaultMessage="Allow custom blocks to output values and be used as inputs."
                description="Description of custom reporters extension"
                id="tw.customReporters.description"
            />
        ),
        tags: ['tw'],
        incompatibleWithScratch: true,
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="{APP_NAME} Blocks"
                description="Name of the strange 'TurboWarp Blocks' extension"
                id="tw.twExtension.name"
                values={{
                    APP_NAME
                }}
            />
        ),
        extensionId: 'tw',
        iconURL: twIcon,
        description: (
            <FormattedMessage
                defaultMessage="Weird new blocks."
                description="Description of the strange 'TurboWarp Blocks' extension"
                id="tw.twExtension.description"
            />
        ),
        incompatibleWithScratch: true,
        tags: ['tw'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Custom Extension"
                description="Name of library item to load a custom extension from a remote source"
                id="tw.customExtension.name"
            />
        ),
        extensionId: 'custom_extension',
        iconURL: customExtensionIcon,
        description: (
            <FormattedMessage
                defaultMessage="Load custom extensions from URLs, files, or JavaScript source code."
                description="Description of library item to load a custom extension from a custom source"
                id="tw.customExtension.description"
            />
        ),
        tags: ['tw'],
        featured: true
        // Not marked as incompatible with Scratch so that clicking on it doesn't show a prompt
    }
];
