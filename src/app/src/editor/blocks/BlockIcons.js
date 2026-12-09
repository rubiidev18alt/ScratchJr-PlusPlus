///////////////////////////////////////////////
//  BlockIcons
//  White line-art glyphs for the Scratch-style
//  blocks, drawn on the block canvas the way the
//  original ScratchJr block icons look: thick
//  white strokes in a 24x24 design box.
///////////////////////////////////////////////

var TAU = Math.PI * 2;

function stroke (ctx) {
    ctx.stroke();
}

function circle (ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
}

function line (ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
    }
}

// solid triangle arrowhead at (x,y) pointing at angle a
function head (ctx, x, y, a, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s, -s * 0.62);
    ctx.lineTo(-s, s * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function arrowShaft (ctx, x1, y1, x2, y2, hs) {
    line(ctx, [[x1, y1], [x2, y2]]);
    stroke(ctx);
    head(ctx, x2, y2, Math.atan2(y2 - y1, x2 - x1), hs || 4);
}

function glyphText (ctx, s, x, y, size) {
    ctx.save();
    ctx.font = 'bold ' + (size || 15) + 'px Verdana';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
}

// rounded square
function rsq (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// speech bubble with tail ('think' gets cloud circles instead)
function bubble (ctx, think) {
    if (think) {
        circle(ctx, 9, 12.5, 5.4);
        stroke(ctx);
        circle(ctx, 15.6, 10, 5.8);
        stroke(ctx);
        circle(ctx, 14.6, 16, 4.8);
        stroke(ctx);
        circle(ctx, 5.5, 19.5, 2.1);
        stroke(ctx);
        circle(ctx, 2.2, 22, 1.4);
        stroke(ctx);
        return;
    }
    rsq(ctx, 2.5, 3.5, 19, 13, 4.5);
    stroke(ctx);
    line(ctx, [[8, 16.5], [6.8, 21.2], [12.8, 16.5]]);
    stroke(ctx);
}

// circular arrow (loop) with head; sweep controls direction
function loopArrow (ctx, dir, full) {
    var r = 7.4;
    var start = dir > 0 ? Math.PI * 1.1 : Math.PI * -0.1;
    var end = dir > 0 ? (full ? Math.PI * 2.8 : Math.PI * 2.35) : (full ? Math.PI * -0.8 : Math.PI * -0.35);
    ctx.beginPath();
    ctx.arc(12, 12, r, start, end, dir < 0);
    stroke(ctx);
    var ha = end + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    head(ctx, 12 + (r + 1.2) * Math.cos(end), 12 + (r + 1.2) * Math.sin(end), ha, 5);
}

function speaker (ctx, waves) {
    line(ctx, [[3, 10], [7, 10], [12, 5.5], [12, 18.5], [7, 14], [3, 14], [3, 10]]);
    ctx.closePath();
    ctx.fill();
    for (var i = 1; i <= (waves || 1); i++) {
        ctx.beginPath();
        ctx.arc(12.5, 12, 3.6 + i * 3, -0.75, 0.75);
        stroke(ctx);
    }
}

function mouseArrow (ctx) {
    ctx.beginPath();
    ctx.moveTo(7, 3);
    ctx.lineTo(18.5, 13);
    ctx.lineTo(12.2, 13.4);
    ctx.lineTo(15, 20.5);
    ctx.lineTo(11.6, 21.6);
    ctx.lineTo(9, 14.6);
    ctx.lineTo(7, 20);
    ctx.closePath();
    ctx.fill();
}

function clock (ctx) {
    circle(ctx, 12, 12.6, 8.4);
    stroke(ctx);
    line(ctx, [[12, 7], [12, 12.8], [16, 14.8]]);
    stroke(ctx);
    line(ctx, [[9.4, 2.6], [14.6, 2.6]]);
    stroke(ctx);
}

// registry: name -> draw fn in the 24x24 box (white paint pre-set)
var GLYPHS = {
    arrowR: function (ctx) {
        arrowShaft(ctx, 3.5, 12, 19.5, 12);
    },
    arrowL: function (ctx) {
        arrowShaft(ctx, 20.5, 12, 4.5, 12);
    },
    arrowU: function (ctx) {
        arrowShaft(ctx, 12, 20.5, 12, 4.5);
    },
    arrowD: function (ctx) {
        arrowShaft(ctx, 12, 3.5, 12, 19.5);
    },
    turnR: function (ctx) {
        loopArrow(ctx, 1, false);
    },
    turnL: function (ctx) {
        loopArrow(ctx, -1, false);
    },
    loop: function (ctx) {
        loopArrow(ctx, 1, true);
    },
    dir: function (ctx) {
        circle(ctx, 12, 12, 8.6);
        stroke(ctx);
        arrowShaft(ctx, 12, 12, 17.2, 6.8, 3.6);
        circle(ctx, 12, 12, 1.5);
        ctx.fill();
    },
    target: function (ctx) {
        circle(ctx, 12, 12, 8.6);
        stroke(ctx);
        circle(ctx, 12, 12, 4.6);
        stroke(ctx);
        circle(ctx, 12, 12, 1.7);
        ctx.fill();
    },
    teleport: function (ctx) {
        arrowShaft(ctx, 3.5, 12, 10, 12, 3.6);
        arrowShaft(ctx, 20.5, 12, 14, 12, 3.6);
        arrowShaft(ctx, 12, 3.5, 12, 10, 3.6);
        arrowShaft(ctx, 12, 20.5, 12, 14, 3.6);
    },
    glide: function (ctx) {
        arrowShaft(ctx, 8, 12, 20, 12);
        line(ctx, [[2, 9], [5, 9]]);
        stroke(ctx);
        line(ctx, [[1, 12], [4.5, 12]]);
        stroke(ctx);
        line(ctx, [[2, 15], [5, 15]]);
        stroke(ctx);
    },
    xy: function (ctx) {
        arrowShaft(ctx, 3, 17, 21, 17, 3.8);
        arrowShaft(ctx, 7, 21, 7, 3, 3.8);
    },
    dx: function (ctx) {
        arrowShaft(ctx, 3, 12, 20, 12, 4);
        line(ctx, [[11.5, 7], [11.5, 17]]);
        stroke(ctx);
    },
    dy: function (ctx) {
        arrowShaft(ctx, 12, 21, 12, 4, 4);
        line(ctx, [[7, 11.5], [17, 11.5]]);
        stroke(ctx);
    },
    setx: function (ctx) {
        arrowShaft(ctx, 3, 12, 16, 12);
        line(ctx, [[20, 5], [20, 19]]);
        stroke(ctx);
    },
    sety: function (ctx) {
        arrowShaft(ctx, 12, 21, 12, 8);
        line(ctx, [[5, 4], [19, 4]]);
        stroke(ctx);
    },
    bounce: function (ctx) {
        line(ctx, [[20, 3], [20, 21]]);
        stroke(ctx);
        ctx.beginPath();
        ctx.moveTo(3, 6);
        ctx.lineTo(13, 12);
        ctx.lineTo(3, 18);
        stroke(ctx);
        head(ctx, 3, 18, Math.PI - 0.55, 4);
    },
    rotstyle: function (ctx) {
        loopArrow(ctx, 1, true);
        circle(ctx, 12, 12, 2.2);
        ctx.fill();
    },
    say: function (ctx) {
        bubble(ctx, false);
    },
    think: function (ctx) {
        bubble(ctx, true);
    },
    grow: function (ctx) {
        arrowShaft(ctx, 12, 19, 12, 5, 4.2);
        line(ctx, [[7, 10], [17, 10]]);
        stroke(ctx);
    },
    shrink: function (ctx) {
        arrowShaft(ctx, 12, 5, 12, 19, 4.2);
        line(ctx, [[7, 14], [17, 14]]);
        stroke(ctx);
    },
    setsize: function (ctx) {
        rsq(ctx, 5, 5, 14, 14, 2);
        stroke(ctx);
        arrowShaft(ctx, 3, 3, 8.4, 8.4, 3.4);
        arrowShaft(ctx, 21, 21, 15.6, 15.6, 3.4);
    },
    effects: function (ctx) {
        // 4-point sparkle
        ctx.beginPath();
        ctx.moveTo(12, 2.5);
        ctx.quadraticCurveTo(13.4, 10.4, 21.5, 12);
        ctx.quadraticCurveTo(13.4, 13.6, 12, 21.5);
        ctx.quadraticCurveTo(10.6, 13.6, 2.5, 12);
        ctx.quadraticCurveTo(10.6, 10.4, 12, 2.5);
        ctx.closePath();
        ctx.fill();
    },
    clearfx: function (ctx) {
        circle(ctx, 12, 12, 8.6);
        stroke(ctx);
        line(ctx, [[6, 18], [18, 6]]);
        stroke(ctx);
    },
    front: function (ctx) {
        rsq(ctx, 3, 13, 11, 8, 1.5);
        stroke(ctx);
        arrowShaft(ctx, 19, 19, 19, 5, 4);
    },
    back: function (ctx) {
        rsq(ctx, 10, 13, 11, 8, 1.5);
        stroke(ctx);
        arrowShaft(ctx, 5, 5, 5, 19, 4);
    },
    nextbg: function (ctx) {
        rsq(ctx, 2.5, 5, 13, 14, 2);
        stroke(ctx);
        line(ctx, [[2.5, 15], [7, 11], [10, 14], [12.5, 11.6]]);
        stroke(ctx);
        circle(ctx, 7, 9, 1.4);
        ctx.fill();
        arrowShaft(ctx, 17, 12, 21.5, 12, 3.6);
    },
    sound: function (ctx) {
        speaker(ctx, 1);
    },
    mute: function (ctx) {
        speaker(ctx, 0);
        line(ctx, [[16.5, 8.5], [21.5, 15.5]]);
        stroke(ctx);
        line(ctx, [[21.5, 8.5], [16.5, 15.5]]);
        stroke(ctx);
    },
    volup: function (ctx) {
        speaker(ctx, 2);
    },
    voldown: function (ctx) {
        speaker(ctx, 1);
        line(ctx, [[3, 21], [13, 21]]);
        stroke(ctx);
    },
    volset: function (ctx) {
        speaker(ctx, 2);
        line(ctx, [[3, 21], [13, 21]]);
        stroke(ctx);
    },
    stopsign: function (ctx) {
        // octagon
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
            var a = Math.PI / 8 + i * Math.PI / 4;
            var x = 12 + 9 * Math.cos(a);
            var y = 12 + 9 * Math.sin(a);
            if (i == 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        stroke(ctx);
    },
    clock: function (ctx) {
        clock(ctx);
    },
    ifq: function (ctx) {
        glyphText(ctx, '?', 12, 12.5, 19);
    },
    keycap: function (ctx) {
        rsq(ctx, 2.5, 6, 19, 12, 2.5);
        stroke(ctx);
        circle(ctx, 8, 12, 2.2);
        ctx.fill();
        line(ctx, [[13, 12], [18, 12]]);
        stroke(ctx);
    },
    mouse: function (ctx) {
        mouseArrow(ctx);
    },
    mousex: function (ctx) {
        mouseArrow(ctx);
        glyphText(ctx, 'x', 20, 19.5, 11);
    },
    mousey: function (ctx) {
        mouseArrow(ctx);
        glyphText(ctx, 'y', 20, 19.5, 11);
    },
    ask: function (ctx) {
        bubble(ctx, false);
        glyphText(ctx, '?', 12, 10, 11);
    },
    answer: function (ctx) {
        bubble(ctx, false);
        line(ctx, [[7, 8.5], [17, 8.5]]);
        stroke(ctx);
        line(ctx, [[7, 12], [14, 12]]);
        stroke(ctx);
    },
    timer: function (ctx) {
        clock(ctx);
    },
    calendar: function (ctx) {
        rsq(ctx, 3, 5, 18, 16, 2);
        stroke(ctx);
        line(ctx, [[3, 10], [21, 10]]);
        stroke(ctx);
        line(ctx, [[8, 2.5], [8, 6.5]]);
        stroke(ctx);
        line(ctx, [[16, 2.5], [16, 6.5]]);
        stroke(ctx);
    },
    touching: function (ctx) {
        circle(ctx, 9, 12, 6.4);
        stroke(ctx);
        circle(ctx, 15.5, 12, 6.4);
        stroke(ctx);
    },
    distance: function (ctx) {
        ctx.save();
        ctx.rotate(-0.32);
        rsq(ctx, 1.5, 8.5, 21, 7, 1.6);
        stroke(ctx);
        line(ctx, [[6, 8.5], [6, 12]]);
        stroke(ctx);
        line(ctx, [[10, 8.5], [10, 12]]);
        stroke(ctx);
        line(ctx, [[14, 8.5], [14, 12]]);
        stroke(ctx);
        line(ctx, [[18, 8.5], [18, 12]]);
        stroke(ctx);
        ctx.restore();
    },
    ruler: function (ctx) {
        rsq(ctx, 2, 8, 20, 8, 1.6);
        stroke(ctx);
        line(ctx, [[7, 8], [7, 12]]);
        stroke(ctx);
        line(ctx, [[12, 8], [12, 12]]);
        stroke(ctx);
        line(ctx, [[17, 8], [17, 12]]);
        stroke(ctx);
    },
    join: function (ctx) {
        rsq(ctx, 1.5, 7, 12, 10, 5);
        stroke(ctx);
        rsq(ctx, 10.5, 7, 12, 10, 5);
        stroke(ctx);
    },
    letter: function (ctx) {
        glyphText(ctx, 'A', 12, 12.5, 17);
    },
    dice: function (ctx) {
        rsq(ctx, 3.5, 3.5, 17, 17, 3);
        stroke(ctx);
        circle(ctx, 8.5, 8.5, 1.8);
        ctx.fill();
        circle(ctx, 15.5, 15.5, 1.8);
        ctx.fill();
        circle(ctx, 12, 12, 1.8);
        ctx.fill();
    },
    roundc: function (ctx) {
        circle(ctx, 12, 12, 8.4);
        stroke(ctx);
        line(ctx, [[8, 12], [16, 12]]);
        stroke(ctx);
    },
    tag: function (ctx) {
        rsq(ctx, 2, 6, 17, 12, 2.5);
        stroke(ctx);
        circle(ctx, 6, 12, 1.6);
        ctx.fill();
        arrowShaft(ctx, 18, 12, 22, 12, 3.2);
    },
    showv: function (ctx) {
        rsq(ctx, 2, 5, 14, 9, 2);
        stroke(ctx);
        circle(ctx, 16.5, 16.5, 4.6);
        stroke(ctx);
        circle(ctx, 16.5, 16.5, 1.7);
        ctx.fill();
    },
    hidev: function (ctx) {
        rsq(ctx, 2, 5, 14, 9, 2);
        stroke(ctx);
        circle(ctx, 16.5, 16.5, 4.6);
        stroke(ctx);
        line(ctx, [[13.4, 13.4], [19.6, 19.6]]);
        stroke(ctx);
    },
    antenna: function (ctx) {
        line(ctx, [[12, 4], [12, 20]]);
        stroke(ctx);
        ctx.beginPath();
        ctx.arc(12, 4, 4, -0.9, 0.9);
        stroke(ctx);
        ctx.beginPath();
        ctx.arc(12, 4, 8, -0.9, 0.9);
        stroke(ctx);
    },
    pagesw: function (ctx) {
        rsq(ctx, 2.5, 5, 13, 14, 2);
        stroke(ctx);
        loopArrow(ctx, 1, false);
    },
    plus: function (ctx) {
        glyphText(ctx, '+', 12, 12, 19);
    },
    minus: function (ctx) {
        glyphText(ctx, '\u2212', 12, 12, 19);
    },
    times: function (ctx) {
        glyphText(ctx, '\u00d7', 12, 12, 19);
    },
    divide: function (ctx) {
        glyphText(ctx, '\u00f7', 12, 12, 19);
    },
    mod: function (ctx) {
        glyphText(ctx, '%', 12, 12, 17);
    },
    lt: function (ctx) {
        glyphText(ctx, '<', 12, 12, 19);
    },
    eq: function (ctx) {
        glyphText(ctx, '=', 12, 12, 19);
    },
    gt: function (ctx) {
        glyphText(ctx, '>', 12, 12, 19);
    },
    andg: function (ctx) {
        glyphText(ctx, '\u2227', 12, 12, 19);
    },
    org: function (ctx) {
        glyphText(ctx, '\u2228', 12, 12, 19);
    },
    notg: function (ctx) {
        glyphText(ctx, '\u00ac', 12, 12, 19);
    },
    random: function (ctx) {
        GLYPHS.dice(ctx);
    }
};

// opcode -> glyph name
export const OP_GLYPH = {
    onkey: 'keycap',
    onpageswitch: 'pagesw',
    broadcastnw: 'antenna',
    movesteps: 'arrowR',
    turncw: 'turnR',
    turnccw: 'turnL',
    pointdir: 'dir',
    pointtowards: 'target',
    gotoxy: 'xy',
    glidexy: 'glide',
    goto: 'teleport',
    changex: 'dx',
    setx: 'setx',
    changey: 'dy',
    sety: 'sety',
    bounce: 'bounce',
    setrotstyle: 'rotstyle',
    sayfor: 'say',
    think: 'think',
    thinkfor: 'think',
    changesize: 'grow',
    setsize: 'setsize',
    seteffect: 'effects',
    changeeffect: 'effects',
    cleareffects: 'clearfx',
    gotofront: 'front',
    goback: 'back',
    nextbackdrop: 'nextbg',
    startsnd: 'sound',
    stopallsnd: 'mute',
    changevol: 'voldown',
    setvol: 'volset',
    if: 'ifq',
    ifelse: 'ifq',
    waituntil: 'clock',
    repeatuntil: 'loop',
    stopblock: 'stopsign',
    touching: 'touching',
    distanceto: 'distance',
    keypressed: 'keycap',
    mousedown: 'mouse',
    mousex: 'mousex',
    mousey: 'mousey',
    askwait: 'ask',
    answer: 'answer',
    timer: 'timer',
    resettimer: 'timer',
    current: 'calendar',
    add: 'plus',
    sub: 'minus',
    mul: 'times',
    div: 'divide',
    mod: 'mod',
    round: 'roundc',
    random: 'dice',
    lt: 'lt',
    eq: 'eq',
    gt: 'gt',
    and: 'andg',
    or: 'org',
    not: 'notg',
    join: 'join',
    letterof: 'letter',
    lengthof: 'ruler',
    setvar: 'tag',
    changevar: 'tag',
    showvar: 'showv',
    hidevar: 'hidev',
    varreporter: 'tag'
};

export default class BlockIcons {
    static draw (ctx, name, cx, cy, size, color) {
        var fn = GLYPHS[name];
        if (!fn) {
            return;
        }
        ctx.save();
        ctx.translate(cx - size / 2, cy - size / 2);
        ctx.scale(size / 24, size / 24);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        try {
            fn(ctx);
        } catch (e) {
            // a broken glyph must never break the block
        }
        ctx.restore();
    }

    static forOp (op) {
        return OP_GLYPH[op];
    }
}
