/**
 * «الأردوينو» في شريط الأعلى — الحالة والكلمات في مكان واحد.
 *
 * The chip in the menu bar, the panel under the stage and the tests all need the
 * same answers: is the chip on screen, is it grey or green, and what sentence
 * explains the state. Keeping that in one pure function means the tests can read
 * the behaviour without a browser, and the two surfaces can never disagree.
 *
 * Everything here comes from the board store, which only knows what came back
 * from the cable (see ng-arduino-board.js) — a green chip always means a real
 * port is open.
 */

// The sentences the panel and the chip share, keyed by the board's error code.
export const ARDUINO_MESSAGES = {
    unsupported: 'هذا المتصفّح لا يستطيع الاتصال باللوحة. استعمل Chrome أو Edge على حاسوب، ثم أعد المحاولة.',
    busy: 'المنفذ مشغول. أغلق Arduino IDE أو أي برنامج آخر يستعمله، ثم أعد المحاولة.',
    cancelled: 'لم تختر جهازًا. اضغط الأيقونة من جديد واختر لوحة الأردوينو من القائمة.',
    unplugged: 'انفصل السلك. أوصل اللوحة من جديد ثم اضغط الأيقونة.',
    failed: 'تعذّر الاتصال باللوحة. تأكد من السلك ومن رفع السكتش إلى اللوحة.'
};

/**
 * What the chip should say and look like.
 * @param {object} snapshot the board snapshot (see ng-arduino-board.js)
 * @param {boolean} loaded whether the category is in the project
 * @returns {object} {visible, tone, label, action, detail, busy, canChoose}
 */
export const statusOf = (snapshot = {}, loaded = false) => {
    const connected = Boolean(snapshot.connected);
    const connecting = Boolean(snapshot.connecting);
    const supported = snapshot.supported !== false;
    const detail = snapshot.error ? ARDUINO_MESSAGES[snapshot.error] || ARDUINO_MESSAGES.failed : '';

    return {
        visible: Boolean(loaded),
        connected,
        tone: connected ? 'on' : 'off',
        // «أخضر» يعني منفذًا مفتوحًا فعلًا، لا مجرد محاولة اتصال.
        label: connected ? 'الأردوينو موصول' : 'الأردوينو غير موصول',
        action: connected ? 'افصل اللوحة' : 'اختر جهازًا',
        hint: connected
            ? 'اللوحة على سلك USB، والمراقب يعرض ما يرسله السلك.'
            : 'اضغط لتختار جهازك، ثم تتحوّل الأيقونة إلى الأخضر.',
        detail: connecting ? 'ننتظر أن تختار الجهاز من نافذة المتصفّح…' : detail,
        busy: connecting,
        canChoose: Boolean(!connected && !connecting && supported)
    };
};

export default statusOf;
