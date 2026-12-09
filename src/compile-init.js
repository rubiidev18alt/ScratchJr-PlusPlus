//
//  compile-init.js - production entry point for packaged builds.
//
//  Bootstraps electron-compile (on-the-fly ES6 / CSS compilation) and then
//  loads the application's real entry point (src/main.js).  This mirrors the
//  es6-init shim that electron-prebuilt-compile injects when you run the app
//  in development with `npm start`.
//
//  Development is unaffected: package.json keeps "main": "src/main.js" and
//  electron-prebuilt-compile does its own bootstrapping.  Packaged builds
//  point "main" at this file instead (see scripts/package-windows.ps1).
//
'use strict';

const path = require('path');
const { app } = require('electron');

const appRoot = path.join(__dirname, '..');
// eslint-disable-next-line import/no-dynamic-require
const pkg = require(path.join(appRoot, 'package.json'));

app.setName(pkg.productName || pkg.name);
app.setVersion(pkg.version);

// productionMode=false: compile on the fly with the .compilerc settings.
// If boot fails (e.g. a compiler can't resolve), record the error next to the
// app as crash.log before rethrowing so electron still shows its error dialog.
try {
    require('electron-compile').init(appRoot, path.join(__dirname, 'main.js'), false);
} catch (e) {
    try {
        require('fs').writeFileSync(
            path.join(__dirname, '..', 'crash.log'),
            String((e && e.stack) || e) + '\n'
        );
    } catch (ignored) {
        // best effort
    }
    console.error(e);
    throw e;
}
