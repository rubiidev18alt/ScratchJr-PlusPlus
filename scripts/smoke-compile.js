'use strict';
//
// smoke-compile.js - verifies the packaged app's Babel presets/plugins resolve
// and compile, reproducing exactly what electron-compile does at startup
// (preset resolution is relative to the compiled file's directory).
//
// usage: node smoke-compile.js <appDir>
//
const path = require('path');
const fs = require('fs');

const appDir = process.argv[2];
if (!appDir) {
    console.error('usage: node smoke-compile.js <appDir>');
    process.exit(2);
}
const appRoot = path.resolve(appDir);
// eslint-disable-next-line import/no-dynamic-require
const babel = require(path.join(appRoot, 'node_modules', 'babel-core'));
const rc = JSON.parse(fs.readFileSync(path.join(appRoot, '.compilerc'), 'utf8'));
const envCfg = rc.env.production || rc.env.development;
const cfg = envCfg['application/javascript'];

const files = ['src/main.js', 'src/app/appEntry.js', 'src/electronClient.js'];
for (const f of files) {
    const file = path.join(appRoot, f);
    babel.transformFileSync(file, {
        presets: cfg.presets,
        plugins: cfg.plugins,
        sourceMaps: false
    });
    console.log('compiled OK:', f);
}
console.log('smoke-compile OK');
