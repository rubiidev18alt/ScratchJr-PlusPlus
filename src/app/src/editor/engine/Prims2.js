///////////////////////////////////////////////
//  Prims2
//  Primitives + expression evaluation for the PlusPlus (Scratch-style) blocks.
///////////////////////////////////////////////

import ScratchJr from '../ScratchJr';
import Prims from './Prims';
import Vars from './Vars';
import ScratchAudio from '../../utils/ScratchAudio';

var tinterval = 1;

var keysDown = {};
var mouseState = {
    down: false,
    x: 240,
    y: 180
};
var timerStart = (new Date()) - 0;
var listenersOn = false;
var stageListenersOn = false;
var answerBox = null;

function norm360 (a) {
    a = a % 360;
    if (a < 0) {
        a += 360;
    }
    return a;
}

function numOf (v) {
    var n = Number(v);
    return Number.isNaN(n) ? 0 : n;
}

function truthy (v) {
    if ((v === false) || (v === null) || (v === undefined)) {
        return false;
    }
    if (v === 0) {
        return false;
    }
    var s = String(v);
    return !((s === '') || (s === '0') || (s === 'false'));
}

function valuesEqual (a, b) {
    var sa = String(a).trim();
    var sb = String(b).trim();
    if ((sa !== '') && (sb !== '') && !Number.isNaN(Number(a)) && !Number.isNaN(Number(b))) {
        return Number(a) == Number(b);
    }
    return sa.toLowerCase() == sb.toLowerCase();
}

function valuesLess (a, b) {
    if (!Number.isNaN(Number(a)) && !Number.isNaN(Number(b)) && (String(a).trim() !== '') && (String(b).trim() !== '')) {
        return Number(a) < Number(b);
    }
    return String(a).toLowerCase() < String(b).toLowerCase();
}

function pickRandom (a, b) {
    var lo = numOf(a);
    var hi = numOf(b);
    if (lo > hi) {
        var t = lo;
        lo = hi;
        hi = t;
    }
    if (lo == hi) {
        return lo;
    }
    if ((lo == Math.floor(lo)) && (hi == Math.floor(hi))) {
        return lo + Math.floor(Math.random() * (hi - lo + 1));
    }
    return lo + Math.random() * (hi - lo);
}

function findSprite (spr, name) {
    if (!ScratchJr.stage || !ScratchJr.stage.currentPage) {
        return null;
    }
    var page = ScratchJr.stage.currentPage;
    for (var i = 0; i < page.div.childElementCount; i++) {
        var other = page.div.childNodes[i].owner;
        if (other && (other.type == 'sprite') && (other.name == name)) {
            return other;
        }
    }
    return null;
}

function spriteBox (s) {
    var scale = s.scale || 1;
    var w = 60;
    var h = 60;
    if (s.originalImg && s.originalImg.width) {
        w = s.originalImg.width * scale;
        h = s.originalImg.height * scale;
    }
    return {
        x: s.xcoor - (s.cx || w / 2) * scale,
        y: s.ycoor - (s.cy || h / 2) * scale,
        w: w,
        h: h
    };
}

function boxesOverlap (b1, b2) {
    return !((b1.x + b1.w < b2.x) || (b2.x + b2.w < b1.x) ||
        (b1.y + b1.h < b2.y) || (b2.y + b2.h < b1.y));
}

function targetPoint (spr, choice) {
    if (choice == 'mouse-pointer') {
        return {
            x: mouseState.x,
            y: mouseState.y
        };
    }
    if (choice == 'center') {
        return {
            x: 240,
            y: 180
        };
    }
    if (choice == 'random position') {
        return {
            x: Math.random() * 480,
            y: Math.random() * 360
        };
    }
    var t = findSprite(spr, choice);
    if (t) {
        return {
            x: t.xcoor,
            y: t.ycoor
        };
    }
    return {
        x: spr.xcoor,
        y: spr.ycoor
    };
}

function slotValue (b, i, spr) {
    return b.evalSlot(i, spr);
}

// -----------------------------------------
//  Reporter evaluation
// -----------------------------------------

var reporters = {
    add: function (b, spr) {
        return numOf(slotValue(b, 0, spr)) + numOf(slotValue(b, 1, spr));
    },
    sub: function (b, spr) {
        return numOf(slotValue(b, 0, spr)) - numOf(slotValue(b, 1, spr));
    },
    mul: function (b, spr) {
        return numOf(slotValue(b, 0, spr)) * numOf(slotValue(b, 1, spr));
    },
    div: function (b, spr) {
        var n = numOf(slotValue(b, 1, spr));
        if (n == 0) {
            return 0;
        }
        return numOf(slotValue(b, 0, spr)) / n;
    },
    mod: function (b, spr) {
        var n1 = numOf(slotValue(b, 0, spr));
        var n2 = numOf(slotValue(b, 1, spr));
        if (n2 == 0) {
            return 0;
        }
        return n1 - n2 * Math.floor(n1 / n2);
    },
    round: function (b, spr) {
        return Math.round(numOf(slotValue(b, 0, spr)));
    },
    random: function (b, spr) {
        return pickRandom(slotValue(b, 0, spr), slotValue(b, 1, spr));
    },
    lt: function (b, spr) {
        return valuesLess(slotValue(b, 0, spr), slotValue(b, 1, spr));
    },
    gt: function (b, spr) {
        return valuesLess(slotValue(b, 1, spr), slotValue(b, 0, spr));
    },
    eq: function (b, spr) {
        return valuesEqual(slotValue(b, 0, spr), slotValue(b, 1, spr));
    },
    and: function (b, spr) {
        return truthy(slotValue(b, 0, spr)) && truthy(slotValue(b, 1, spr));
    },
    or: function (b, spr) {
        return truthy(slotValue(b, 0, spr)) || truthy(slotValue(b, 1, spr));
    },
    not: function (b, spr) {
        return !truthy(slotValue(b, 0, spr));
    },
    join: function (b, spr) {
        return String(slotValue(b, 0, spr)) + String(slotValue(b, 1, spr));
    },
    letterof: function (b, spr) {
        var n = Math.round(numOf(slotValue(b, 0, spr)));
        return String(slotValue(b, 1, spr)).charAt(n - 1);
    },
    lengthof: function (b, spr) {
        return String(slotValue(b, 0, spr)).length;
    },
    mousex: function () {
        return Math.round(mouseState.x - 240);
    },
    mousey: function () {
        return Math.round(180 - mouseState.y);
    },
    timer: function () {
        return Math.round(((new Date()) - timerStart) / 100) / 10;
    },
    answer: function () {
        return Vars.getAnswer();
    },
    current: function (b, spr) {
        var d = new Date();
        switch (String(slotValue(b, 0, spr))) {
        case 'year':
            return d.getFullYear();
        case 'month':
            return d.getMonth() + 1;
        case 'date':
            return d.getDate();
        case 'day of week':
            return d.getDay() + 1;
        case 'hour':
            return d.getHours();
        case 'minute':
            return d.getMinutes();
        case 'second':
            return d.getSeconds();
        default:
            return '';
        }
    },
    distanceto: function (b, spr) {
        var p = targetPoint(spr, String(slotValue(b, 0, spr)));
        var dx = p.x - spr.xcoor;
        var dy = p.y - spr.ycoor;
        return Math.round(Math.sqrt(dx * dx + dy * dy) * 10) / 10;
    },
    touching: function (b, spr) {
        var what = String(slotValue(b, 0, spr));
        var box = spriteBox(spr);
        if (what == 'mouse-pointer') {
            return (mouseState.x >= box.x) && (mouseState.x <= box.x + box.w) &&
                (mouseState.y >= box.y) && (mouseState.y <= box.y + box.h);
        }
        if (what == 'edge') {
            return (box.x <= 2) || (box.y <= 2) ||
                ((box.x + box.w) >= 478) || ((box.y + box.h) >= 358);
        }
        if (what == 'any') {
            return spr.touchingAny();
        }
        var other = findSprite(spr, what);
        if (!other) {
            return false;
        }
        return boxesOverlap(box, spriteBox(other));
    },
    keypressed: function (b, spr) {
        var k = String(slotValue(b, 0, spr));
        if (k == 'any') {
            for (var key in keysDown) {
                if (keysDown[key]) {
                    return true;
                }
            }
            return false;
        }
        return !!keysDown[k];
    },
    mousedown: function () {
        return mouseState.down;
    },
    varreporter: function (b, spr) {
        return Vars.get(String(slotValue(b, 0, spr)));
    }
};

// -----------------------------------------
//  Command primitives
// -----------------------------------------

function nextBlock (strip) {
    strip.thisblock = strip.thisblock.next;
    strip.waitTimer = tinterval;
}

function menuChoice (b, spr) {
    return String(b.evalSlot(0, spr));
}

function applyEffects (spr) {
    var g = Math.max(0, Math.min(100, numOf(spr.ghost)));
    var br = Math.max(-100, Math.min(100, numOf(spr.brightness)));
    var co = Math.max(-100, Math.min(100, numOf(spr.colorEffect)));
    var parts = [];
    if (g) {
        parts.push('opacity(' + ((100 - g) / 100) + ')');
    }
    if (br) {
        parts.push('brightness(' + (1 + br / 100) + ')');
    }
    if (co) {
        parts.push('hue-rotate(' + (co * 3.6) + 'deg)');
    }
    spr.div.style.filter = parts.join(' ');
}

function effectValue (spr, which) {
    switch (which) {
    case 'brightness':
        return numOf(spr.brightness);
    case 'color':
        return numOf(spr.colorEffect);
    default:
        return numOf(spr.ghost);
    }
}

function setEffectValue (spr, which, v) {
    v = Math.max(-100, Math.min(100, numOf(v)));
    switch (which) {
    case 'brightness':
        spr.brightness = v;
        break;
    case 'color':
        spr.colorEffect = v;
        break;
    default:
        spr.ghost = Math.max(0, Math.min(100, v));
        break;
    }
    applyEffects(spr);
}

// a lightweight stand-in block used to resume a strip after a mouth finishes
function seqMarker (next) {
    return {
        blocktype: 'pp_continue',
        next: next,
        highlight: function () {},
        unhighlight: function () {},
        findFirst: function () {
            return this;
        },
        findLast: function () {
            return this;
        },
        resolveDocks: function () {
            return [];
        }
    };
}

var prims = {
    pp_continue: function (strip) {
        nextBlock(strip);
    },

    ///////////////////////////
    // Motion
    ///////////////////////////
    movesteps: function (strip) {
        var s = strip.spr;
        var n = numOf(strip.thisblock.evalSlot(0, s));
        var a = (s.angle || 0) * Math.PI / 180;
        s.setPos(s.xcoor + n * Math.cos(a), s.ycoor + n * Math.sin(a));
        nextBlock(strip);
    },
    turncw: function (strip) {
        var s = strip.spr;
        var d = numOf(strip.thisblock.evalSlot(0, s));
        s.setHeading(norm360((s.angle || 0) + d));
        nextBlock(strip);
    },
    turnccw: function (strip) {
        var s = strip.spr;
        var d = numOf(strip.thisblock.evalSlot(0, s));
        s.setHeading(norm360((s.angle || 0) - d));
        nextBlock(strip);
    },
    pointdir: function (strip) {
        var s = strip.spr;
        var d = numOf(strip.thisblock.evalSlot(0, s));
        s.setHeading(norm360(d - 90));
        nextBlock(strip);
    },
    pointtowards: function (strip) {
        var s = strip.spr;
        var p = targetPoint(s, menuChoice(strip.thisblock, s));
        var dx = p.x - s.xcoor;
        var dy = p.y - s.ycoor;
        if ((dx != 0) || (dy != 0)) {
            s.setHeading(norm360(Math.atan2(dy, dx) * 180 / Math.PI));
        }
        nextBlock(strip);
    },
    gotoxy: function (strip) {
        var s = strip.spr;
        var x = numOf(strip.thisblock.evalSlot(0, s));
        var y = numOf(strip.thisblock.evalSlot(1, s));
        s.setPos(240 + x, 180 - y);
        nextBlock(strip);
    },
    glidexy: function (strip) {
        var s = strip.spr;
        var b = strip.thisblock;
        if (strip.count < 0) {
            var secs = numOf(b.evalSlot(0, s));
            var tx = 240 + numOf(b.evalSlot(1, s));
            var ty = 180 - numOf(b.evalSlot(2, s));
            if (secs <= 0) {
                s.setPos(tx, ty);
                nextBlock(strip);
                return;
            }
            strip.glideTotal = Math.max(1, Math.round(secs * 31.25));
            strip.count = strip.glideTotal;
            strip.glideFrom = {
                x: s.xcoor,
                y: s.ycoor
            };
            strip.glideTo = {
                x: tx,
                y: ty
            };
        }
        strip.count--;
        if (strip.count <= 0) {
            s.setPos(strip.glideTo.x, strip.glideTo.y);
            strip.count = -1;
            nextBlock(strip);
            return;
        }
        var t = 1 - (strip.count / strip.glideTotal);
        s.setPos(
strip.glideFrom.x + (strip.glideTo.x - strip.glideFrom.x) * t,
            strip.glideFrom.y + (strip.glideTo.y - strip.glideFrom.y) * t
);
        strip.waitTimer = tinterval;
    },
    goto: function (strip) {
        var s = strip.spr;
        var p = targetPoint(s, menuChoice(strip.thisblock, s));
        s.setPos(p.x, p.y);
        nextBlock(strip);
    },
    changex: function (strip) {
        var s = strip.spr;
        s.setPos(s.xcoor + numOf(strip.thisblock.evalSlot(0, s)), s.ycoor);
        nextBlock(strip);
    },
    setx: function (strip) {
        var s = strip.spr;
        s.setPos(240 + numOf(strip.thisblock.evalSlot(0, s)), s.ycoor);
        nextBlock(strip);
    },
    changey: function (strip) {
        var s = strip.spr;
        s.setPos(s.xcoor, s.ycoor + numOf(strip.thisblock.evalSlot(0, s)));
        nextBlock(strip);
    },
    sety: function (strip) {
        var s = strip.spr;
        s.setPos(s.xcoor, 180 - numOf(strip.thisblock.evalSlot(0, s)));
        nextBlock(strip);
    },
    bounce: function (strip) {
        var s = strip.spr;
        var box = spriteBox(s);
        var a = (s.angle || 0) * Math.PI / 180;
        var dx = Math.cos(a);
        var dy = Math.sin(a);
        var bounced = false;
        if (box.x < 2) {
            dx = Math.abs(dx);
            bounced = true;
        }
        if ((box.x + box.w) > 478) {
            dx = -Math.abs(dx);
            bounced = true;
        }
        if (box.y < 2) {
            dy = Math.abs(dy);
            bounced = true;
        }
        if ((box.y + box.h) > 358) {
            dy = -Math.abs(dy);
            bounced = true;
        }
        if (bounced) {
            s.setHeading(norm360(Math.atan2(dy, dx) * 180 / Math.PI));
        }
        nextBlock(strip);
    },
    setrotstyle: function (strip) {
        var s = strip.spr;
        s.rotStyle = menuChoice(strip.thisblock, s);
        s.setHeading(s.angle || 0);
        nextBlock(strip);
    },

    ///////////////////////////
    // Looks
    ///////////////////////////
    sayfor: function (strip) {
        var s = strip.spr;
        var b = strip.thisblock;
        if (strip.count < 0) {
            var str = String(b.evalSlot(0, s));
            var secs = numOf(b.evalSlot(1, s));
            strip.count = Math.max(1, Math.round(secs * 31.25));
            s.openBalloon(str);
        } else {
            strip.count--;
            if (strip.count <= 0) {
                s.closeBalloon();
                strip.count = -1;
                nextBlock(strip);
                return;
            }
            strip.waitTimer = tinterval;
        }
    },
    think: function (strip) {
        var s = strip.spr;
        s.openBalloon(String(strip.thisblock.evalSlot(0, s)));
        strip.waitTimer = tinterval * 30;
        nextBlock(strip);
    },
    thinkfor: function (strip) {
        prims.sayfor(strip);
    },
    changesize: function (strip) {
        var s = strip.spr;
        s.changeSizeBy(numOf(strip.thisblock.evalSlot(0, s)));
        if (!strip.firstBlock.aStart) {
            s.homescale = s.scale;
        }
        nextBlock(strip);
    },
    setsize: function (strip) {
        var s = strip.spr;
        var p = numOf(strip.thisblock.evalSlot(0, s));
        s.setScaleTo((s.defaultScale || 1) * p / 100);
        if (!strip.firstBlock.aStart) {
            s.homescale = s.scale;
        }
        nextBlock(strip);
    },
    seteffect: function (strip) {
        var s = strip.spr;
        var b = strip.thisblock;
        setEffectValue(s, menuChoice(b, s), b.evalSlot(1, s));
        nextBlock(strip);
    },
    changeeffect: function (strip) {
        var s = strip.spr;
        var b = strip.thisblock;
        var which = menuChoice(b, s);
        setEffectValue(s, which, effectValue(s, which) + numOf(b.evalSlot(1, s)));
        nextBlock(strip);
    },
    cleareffects: function (strip) {
        var s = strip.spr;
        s.ghost = 0;
        s.brightness = 0;
        s.colorEffect = 0;
        applyEffects(s);
        nextBlock(strip);
    },
    gotofront: function (strip) {
        var s = strip.spr;
        var p = s.div.parentNode;
        if (p) {
            p.appendChild(s.div);
        }
        nextBlock(strip);
    },
    goback: function (strip) {
        var s = strip.spr;
        var p = s.div.parentNode;
        if (p) {
            var n = Math.max(1, Math.round(numOf(strip.thisblock.evalSlot(0, s))));
            var idx = 0;
            for (var i = 0; i < p.childElementCount; i++) {
                if (p.childNodes[i] == s.div) {
                    idx = i;
                    break;
                }
            }
            var target = Math.max(1, idx - n);
            p.insertBefore(s.div, p.childNodes[target]);
        }
        nextBlock(strip);
    },
    nextbackdrop: function (strip) {
        var st = ScratchJr.stage;
        if (st && st.pages.length > 0) {
            var n = st.pages.indexOf(st.currentPage) + 1;
            st.gotoPage((n % st.pages.length) + 1);
        }
        nextBlock(strip);
    },

    ///////////////////////////
    // Sound
    ///////////////////////////
    startsnd: function (strip) {
        var b = strip.thisblock;
        var s = strip.spr;
        var name = b.getSoundName(s.sounds);
        var snd = ScratchAudio.projectSounds[name];
        if (snd) {
            snd.play();
        }
        nextBlock(strip);
    },
    stopallsnd: function (strip) {
        var sounds = ScratchAudio.projectSounds;
        for (var k in sounds) {
            if (sounds[k] && sounds[k].stop) {
                sounds[k].stop();
            }
        }
        nextBlock(strip);
    },
    changevol: function (strip) {
        var v = numOf(window.scratchJrVolume);
        if (!window.scratchJrVolume && (window.scratchJrVolume !== 0)) {
            v = 100;
        }
        window.scratchJrVolume = Math.max(0, Math.min(100, v + numOf(strip.thisblock.evalSlot(0, strip.spr))));
        nextBlock(strip);
    },
    setvol: function (strip) {
        window.scratchJrVolume = Math.max(0, Math.min(100, numOf(strip.thisblock.evalSlot(0, strip.spr))));
        nextBlock(strip);
    },

    ///////////////////////////
    // Control
    ///////////////////////////
    if: function (strip) {
        var b = strip.thisblock;
        var s = strip.spr;
        if (truthy(b.evalSlot(0, s))) {
            if (b.inside) {
                strip.stack.push(seqMarker(b.next));
                strip.thisblock = b.inside;
            } else {
                strip.thisblock = b.next;
            }
        } else if (b.inside2) {
            strip.stack.push(seqMarker(b.next));
            strip.thisblock = b.inside2;
        } else {
            strip.thisblock = b.next;
        }
        strip.waitTimer = tinterval;
    },
    ifelse: function (strip) {
        prims.if(strip);
    },
    waituntil: function (strip) {
        var b = strip.thisblock;
        if (truthy(b.evalSlot(0, strip.spr))) {
            nextBlock(strip);
        } else {
            strip.waitTimer = tinterval * 2;
            ScratchJr.runtime.yield = true;
        }
    },
    repeatuntil: function (strip) {
        var b = strip.thisblock;
        if (truthy(b.evalSlot(0, strip.spr))) {
            nextBlock(strip);
            return;
        }
        if (b.inside) {
            strip.stack.push(b);
            strip.thisblock = b.inside;
        }
        ScratchJr.runtime.yield = true;
    },
    stopblock: function (strip) {
        var s = strip.spr;
        var what = menuChoice(strip.thisblock, s);
        if (what == 'all') {
            strip.thisblock = strip.thisblock.next;
            ScratchJr.stopStrips();
            return;
        }
        if (what == 'this script') {
            strip.stop(false);
            return;
        }
        Prims.StopMine(strip);
    },

    ///////////////////////////
    // Sensing
    ///////////////////////////
    askwait: function (strip) {
        var b = strip.thisblock;
        if (strip.askDone) {
            Vars.setAnswer(strip.askValue);
            strip.askDone = false;
            strip.asking = false;
            nextBlock(strip);
            return;
        }
        if (!strip.asking) {
            strip.asking = true;
            var str = String(b.evalSlot(0, strip.spr));
            Prims2.openAskBox(str, function (val) {
                strip.askValue = val;
                strip.askDone = true;
            });
        }
        strip.waitTimer = tinterval * 2;
        ScratchJr.runtime.yield = true;
    },
    resettimer: function (strip) {
        timerStart = (new Date()) - 0;
        nextBlock(strip);
    },

    ///////////////////////////
    // Variables
    ///////////////////////////
    setvar: function (strip) {
        var b = strip.thisblock;
        Vars.set(menuChoice(b, strip.spr), b.evalSlot(1, strip.spr));
        nextBlock(strip);
    },
    changevar: function (strip) {
        var b = strip.thisblock;
        Vars.change(menuChoice(b, strip.spr), numOf(b.evalSlot(1, strip.spr)));
        nextBlock(strip);
    },
    showvar: function (strip) {
        Vars.showMonitor(menuChoice(strip.thisblock, strip.spr));
        nextBlock(strip);
    },
    hidevar: function (strip) {
        Vars.hideMonitor(menuChoice(strip.thisblock, strip.spr));
        nextBlock(strip);
    }
};

export default class Prims2 {
    static get keysDown () {
        return keysDown;
    }

    static get mouseState () {
        return mouseState;
    }

    static get reporters () {
        return reporters;
    }

    static register (table) {
        for (var key in prims) {
            table[key] = prims[key];
        }
        for (var rkey in reporters) {
            table[rkey] = Prims2.evalOnly;
        }
        // hats: just skip to the first command block
        table.onkey = Prims.Ignore;
        table.onpageswitch = Prims.Ignore;
        // green flag also resets the timer
        table.onflag = function (strip) {
            timerStart = (new Date()) - 0;
            strip.thisblock = strip.thisblock.next;
        };
        Prims2.ensureListeners();
    }

    static evalOnly () {
        // reporters are evaluated through Prims2.evalValue, never run directly
    }

    //////////////////////////////////////////
    //  Evaluation
    //////////////////////////////////////////

    static evalValue (b, spr) {
        if (b == null) {
            return '';
        }
        if (b.type == 'blockarg') {
            return b.reporter ? Prims2.evalValue(b.reporter, spr) : b.argValue;
        }
        var fcn = reporters[b.blocktype];
        if (!fcn) {
            return (b.getArgValue ? b.getArgValue() : '');
        }
        return fcn(b, spr || b.spriteOf());
    }

    static truthy (v) {
        return truthy(v);
    }

    //////////////////////////////////////////
    //  Hats
    //////////////////////////////////////////

    static dispatchKeyHats (key) {
        if (!ScratchJr.stage || !ScratchJr.stage.currentPage) {
            return;
        }
        Prims.applyToAllStrips(['onkey'], function (block, spr) {
            var k = String(block.evalSlot(0, spr));
            if ((k == 'any') || (k == key)) {
                ScratchJr.runtime.restartThread(spr, block, true);
            }
        });
    }

    static pageSwitched (page) {
        if (!ScratchJr.stage || !ScratchJr.stage.currentPage) {
            return;
        }
        var num = ScratchJr.stage.pages.indexOf(page) + 1;
        Prims.applyToAllStrips(['onpageswitch'], function (block, spr) {
            var n = String(block.evalSlot(0, spr));
            if (n == String(num)) {
                ScratchJr.runtime.restartThread(spr, block, true);
            }
        });
    }

    //////////////////////////////////////////
    //  Input listeners
    //////////////////////////////////////////

    static ensureListeners () {
        if (!listenersOn) {
            listenersOn = true;
            window.addEventListener('keydown', Prims2.onKeyDown, true);
            window.addEventListener('keyup', Prims2.onKeyUp, true);
            window.addEventListener('blur', Prims2.onBlur);
            window.PP_onPageSwitch = function (page) {
                Prims2.pageSwitched(page);
            };
        }
        Prims2.ensureStageListeners();
    }

    static ensureStageListeners () {
        if (stageListenersOn) {
            return;
        }
        var el = ScratchJr.stage ? ScratchJr.stage.div : null;
        if (!el) {
            return;
        }
        stageListenersOn = true;
        el.addEventListener('mousemove', Prims2.onMouseMove);
        el.addEventListener('mousedown', Prims2.onMouseDown);
        window.addEventListener('mouseup', Prims2.onMouseUp);
    }

    static stageCoords (e) {
        var el = ScratchJr.stage ? ScratchJr.stage.div : null;
        if (!el) {
            return null;
        }
        var r = el.getBoundingClientRect();
        if ((r.width <= 0) || (r.height <= 0)) {
            return null;
        }
        return {
            x: (e.clientX - r.left) / r.width * 480,
            y: (e.clientY - r.top) / r.height * 360
        };
    }

    static onMouseMove (e) {
        var p = Prims2.stageCoords(e);
        if (p) {
            mouseState.x = p.x;
            mouseState.y = p.y;
        }
    }

    static onMouseDown (e) {
        var p = Prims2.stageCoords(e);
        if (p) {
            mouseState.x = p.x;
            mouseState.y = p.y;
        }
        mouseState.down = true;
    }

    static onMouseUp () {
        mouseState.down = false;
    }

    static onBlur () {
        keysDown = {};
        mouseState.down = false;
    }

    static keyName (e) {
        var k = e.key;
        if (!k) {
            return null;
        }
        if (k == ' ') {
            return 'space';
        }
        if (k == 'ArrowUp') {
            return 'up arrow';
        }
        if (k == 'ArrowDown') {
            return 'down arrow';
        }
        if (k == 'ArrowLeft') {
            return 'left arrow';
        }
        if (k == 'ArrowRight') {
            return 'right arrow';
        }
        if ((k.length == 1) && ((k >= 'a' && k <= 'z') || (k >= 'A' && k <= 'Z') || (k >= '0' && k <= '9'))) {
            return k.toLowerCase();
        }
        return null;
    }

    static onKeyDown (e) {
        if (ScratchJr.activeFocus) {
            return;
        }
        if (document.activeElement && (document.activeElement.tagName == 'INPUT' ||
            document.activeElement.tagName == 'TEXTAREA')) {
            return;
        }
        var k = Prims2.keyName(e);
        if (!k) {
            return;
        }
        if (!keysDown[k]) {
            keysDown[k] = true;
            Prims2.dispatchKeyHats(k);
        }
    }

    static onKeyUp (e) {
        var k = Prims2.keyName(e);
        if (k) {
            keysDown[k] = false;
        }
    }

    //////////////////////////////////////////
    //  Ask prompt
    //////////////////////////////////////////

    static openAskBox (question, fcn) {
        Prims2.closeAskBox();
        var st = ScratchJr.stage ? ScratchJr.stage.div : null;
        if (!st) {
            fcn('');
            return;
        }
        var box = document.createElement('div');
        box.setAttribute('class', 'pp-askbox');
        var q = document.createElement('div');
        q.setAttribute('class', 'pp-askq');
        q.textContent = question;
        box.appendChild(q);
        var input = document.createElement('input');
        input.setAttribute('class', 'pp-askinput');
        input.setAttribute('type', 'text');
        box.appendChild(input);
        var btn = document.createElement('div');
        btn.setAttribute('class', 'pp-askbtn');
        btn.textContent = '\u2713';
        box.appendChild(btn);
        st.appendChild(box);
        answerBox = box;
        var done = function () {
            var val = input.value;
            Prims2.closeAskBox();
            fcn(val);
        };
        btn.onmousedown = function (e) {
            e.preventDefault();
            e.stopPropagation();
            done();
        };
        input.onkeydown = function (e) {
            e.stopPropagation();
            if (e.key == 'Enter') {
                done();
            }
        };
        setTimeout(function () {
            input.focus();
        }, 50);
    }

    static closeAskBox () {
        if (answerBox && answerBox.parentNode) {
            answerBox.parentNode.removeChild(answerBox);
        }
        answerBox = null;
    }
}
