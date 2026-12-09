///////////////////////////////////////////////
//  Vars
//  Project variables store + stage monitors
///////////////////////////////////////////////

import ScratchJr from '../ScratchJr';
import {newDiv} from '../../utils/lib';

let vars = {};
let hidden = {};
let monitors = {};
let answerValue = '';

export default class Vars {
    static get vars () {
        return vars;
    }

    static reset () {
        vars = {};
        hidden = {};
        monitors = {};
        answerValue = '';
    }

    static ensureDefault () {
        if (Object.keys(vars).length == 0) {
            vars['my variable'] = 0;
        }
    }

    static names () {
        Vars.ensureDefault();
        return Object.keys(vars);
    }

    static exists (name) {
        return Object.prototype.hasOwnProperty.call(vars, name);
    }

    static create (name) {
        name = String(name).substring(0, 24);
        if (name.length == 0) {
            return null;
        }
        if (!Vars.exists(name)) {
            vars[name] = 0;
        }
        return name;
    }

    static get (name) {
        return Vars.exists(name) ? vars[name] : 0;
    }

    static set (name, val) {
        if (!Vars.exists(name)) {
            Vars.create(name);
        }
        vars[name] = val;
        Vars.updateMonitor(name);
    }

    static change (name, delta) {
        if (!Vars.exists(name)) {
            Vars.create(name);
        }
        var n = Number(vars[name]);
        if (Number.isNaN(n)) {
            n = 0;
        }
        vars[name] = n + Number(delta);
        Vars.updateMonitor(name);
    }

    static show (name) {
        hidden[name] = false;
        Vars.updateMonitor(name);
    }

    static hide (name) {
        hidden[name] = true;
        Vars.updateMonitor(name);
    }

    static isHidden (name) {
        return !!hidden[name];
    }

    static getAnswer () {
        return answerValue;
    }

    static setAnswer (v) {
        answerValue = String(v);
    }

    ///////////////////////////
    // Stage monitors
    ///////////////////////////

    static stageDiv () {
        return ScratchJr.stage ? ScratchJr.stage.div : null;
    }

    static updateMonitor (name) {
        var parent = Vars.stageDiv();
        if (!parent) {
            return;
        }
        var mon = monitors[name];
        if (!mon) {
            return;
        }
        if (hidden[name] || !Vars.exists(name)) {
            mon.style.display = 'none';
            return;
        }
        mon.style.display = 'block';
        mon.textContent = name + ': ' + Vars.get(name);
    }

    static showMonitor (name) {
        var parent = Vars.stageDiv();
        if (!parent) {
            return;
        }
        if (!monitors[name]) {
            var count = 0;
            for (var k in monitors) {
                if (monitors[k]) {
                    count++;
                }
            }
            var mon = newDiv(parent, 8, 8 + count * 30, 130, 24, {
                position: 'absolute',
                zIndex: 40
            });
            mon.setAttribute('class', 'pp-varmonitor');
            monitors[name] = mon;
        }
        hidden[name] = false;
        Vars.updateMonitor(name);
    }

    static hideMonitor (name) {
        hidden[name] = true;
        Vars.updateMonitor(name);
    }

    static refreshMonitors () {
        for (var name in monitors) {
            Vars.updateMonitor(name);
        }
    }

    static clearMonitors () {
        for (var name in monitors) {
            var mon = monitors[name];
            if (mon && mon.parentNode) {
                mon.parentNode.removeChild(mon);
            }
        }
        monitors = {};
    }

    ///////////////////////////
    // Persistence
    ///////////////////////////

    static encode () {
        return {
            vars: JSON.parse(JSON.stringify(vars)),
            hidden: JSON.parse(JSON.stringify(hidden))
        };
    }

    static load (data) {
        Vars.clearMonitors();
        vars = {};
        hidden = {};
        answerValue = '';
        if (!data || !data.vars) {
            return;
        }
        ({vars} = data);
        hidden = data.hidden || {};
    }
}
