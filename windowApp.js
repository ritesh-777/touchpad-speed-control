// SPDX-License-Identifier: GPL-3.0-or-later

// GNOME Shell credits a dialog to the app of the window it belongs to, so a
// file chooser opened from Chrome counts as Chrome although Files draws it in
// its own process. A dialog from another process is identified on its own:
// by the app its WM class names, or else by the WM class itself, which a
// factor or rule can match. A dialog from the same process keeps its app.
//
// `trackerApp(window)` is Shell.WindowTracker's app for the window and
// `appForWmClass(wmClass)` looks an app up by WM class; both return a
// Shell.App or null. Returns {app, appId}, either of them possibly null.
export function windowApp(window, trackerApp, appForWmClass) {
    const parent = window.get_transient_for();
    const wmClass = window.get_wm_class();
    const pid = window.get_pid();
    if (parent && wmClass && pid > 0 && parent.get_pid() > 0 && pid !== parent.get_pid()) {
        const app = appForWmClass(wmClass);
        return {app, appId: app?.get_id() ?? wmClass};
    }
    const app = trackerApp(window);
    return {app, appId: app?.get_id() ?? null};
}
