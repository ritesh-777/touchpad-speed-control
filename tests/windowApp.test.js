// Unit tests for windowApp.js. Run with: gjs -m tests/windowApp.test.js

import {windowApp} from '../windowApp.js';

let failures = 0;
let count = 0;

function check(name, actual, expected) {
    count++;
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a === e) return;
    failures++;
    print(`FAIL ${name}\n  expected ${e}\n  actual   ${a}`);
}

const app = id => ({get_id: () => id});
const apps = {
    'google-chrome': app('google-chrome.desktop'),
    'org.gnome.Nautilus': app('org.gnome.Nautilus.desktop'),
};

function window({pid, wmClass, parent = null, trackerId}) {
    return {
        get_pid: () => pid,
        get_wm_class: () => wmClass,
        get_transient_for: () => parent,
        trackerId,
    };
}

// Shell.WindowTracker credits a dialog to its parent's app
const trackerApp = w => (w.trackerId ? app(w.trackerId) : null);
const appForWmClass = wmClass => apps[wmClass] ?? null;

function resolve(w) {
    const {app: found, appId} = windowApp(w, trackerApp, appForWmClass);
    return [found?.get_id() ?? null, appId];
}

const chrome = window({pid: 100, wmClass: 'google-chrome', trackerId: 'google-chrome.desktop'});

check('normal window: the tracker\'s app', resolve(chrome), ['google-chrome.desktop', 'google-chrome.desktop']);
check('window without an app', resolve(window({pid: 100, wmClass: 'x'})), [null, null]);

check('file chooser drawn by Files for Chrome: Files',
    resolve(window({pid: 200, wmClass: 'org.gnome.Nautilus', parent: chrome, trackerId: 'google-chrome.desktop'})),
    ['org.gnome.Nautilus.desktop', 'org.gnome.Nautilus.desktop']);
check('dialog from another process with no app: its WM class',
    resolve(window({pid: 300, wmClass: 'xdg-desktop-portal-gnome', parent: chrome, trackerId: 'google-chrome.desktop'})),
    [null, 'xdg-desktop-portal-gnome']);
check('dialog from the same process: the parent\'s app',
    resolve(window({pid: 100, wmClass: 'google-chrome', parent: chrome, trackerId: 'google-chrome.desktop'})),
    ['google-chrome.desktop', 'google-chrome.desktop']);
check('dialog with an unknown pid: the parent\'s app',
    resolve(window({pid: 0, wmClass: 'org.gnome.Nautilus', parent: chrome, trackerId: 'google-chrome.desktop'})),
    ['google-chrome.desktop', 'google-chrome.desktop']);
check('parent with an unknown pid: the parent\'s app',
    resolve(window({pid: 200, wmClass: 'org.gnome.Nautilus', parent: window({pid: -1, wmClass: 'x'}), trackerId: 'google-chrome.desktop'})),
    ['google-chrome.desktop', 'google-chrome.desktop']);
check('dialog without a WM class: the parent\'s app',
    resolve(window({pid: 200, wmClass: null, parent: chrome, trackerId: 'google-chrome.desktop'})),
    ['google-chrome.desktop', 'google-chrome.desktop']);

print(`${count - failures}/${count} passed`);
if (failures) imports.system.exit(1);
