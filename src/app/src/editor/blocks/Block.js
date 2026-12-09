import BlockSpecs from './BlockSpecs';
import BlockDefs from './BlockDefs';
import BlockArg from './BlockArg';
import BlockSlot from './BlockSlot';
import BlockIcons from './BlockIcons';
import ScratchJr from '../ScratchJr';
import Prims2 from '../engine/Prims2';
import {setProps, setCanvasSize, scaleMultiplier} from '../../utils/lib';

let scratchCanvas = null;

function measureCtx () {
    if (!scratchCanvas) {
        scratchCanvas = document.createElement('canvas');
    }
    return scratchCanvas.getContext('2d');
}

export default class Block {
    constructor (spec, isPalette, scale) {
        this.div = document.createElement('div');

        // Top-level block parent shouldn't accept pointer events
        setProps(this.div.style, {
            pointerEvents: 'none'
        });

        this.setBlockshapeFromSpecs(spec, isPalette, scale);
        this.blockshape = document.createElement('canvas');
        setCanvasSize(this.div, this.getWidth() * this.scale, this.getHeight() * this.scale);
        setCanvasSize(
this.blockshape, this.getWidth() * this.scale * window.devicePixelRatio,
            this.getHeight() * this.scale * window.devicePixelRatio
);
        this.addShadow();
        this.div.appendChild(this.blockshape);
        setProps(this.blockshape.style, {
            position: 'absolute',
            left: '0px',
            top: '0px',
            webkitTransform: 'translate(' + (-this.blockshape.width / 2) + 'px, ' +
                (-this.blockshape.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)',
            pointerEvents: 'all'
        });
        this.addHighlight();
        this.drawBlock();
        setCanvasSize(
this.div, this.blockshape.width / window.devicePixelRatio,
            this.blockshape.height / window.devicePixelRatio
);
        if (this.isCaret) {
            return;
        }
        this.createArgument();
        this.div.owner = this;
    }

    getWidth () {
        if (this.def) {
            return this.bw;
        }
        if (this.blocktype == 'repeat') {
            return 176;
        }
        if (this.blocktype == 'gotopage') {
            return 86;
        }
        if (this.aStart || this.anEnd) {
            return 84;
        }
        return 76;
    }

    getHeight () {
        if (this.def) {
            return this.bh;
        }
        if (this.blocktype == 'repeat') {
            return 82;
        }
        return 66;
    }

    setBlockshapeFromSpecs (spec, isPalette, scale) {
        if (BlockDefs.isDef(spec)) {
            this.setNewSpec(spec, isPalette, scale);
            return;
        }
        var [specType, specIcon, specImage, , , , specMin, specMax] = spec;
        this.def = null;
        this.spec = spec;
        this.isReporter = (specIcon == 'reporter');
        this.blocktype = specType;
        this.icon = specIcon;
        this.image = specImage;
        this.aStart = (this.blocktype == 'caretstart') || (this.image == BlockSpecs.yellowStart);
        this.anEnd = (this.blocktype == 'caretend')
            || (this.image == BlockSpecs.redEnd)
            || (this.image == BlockSpecs.redEndLong
        );
        this.cShape = (this.blocktype == 'repeat') || (this.blocktype == 'caretrepeat');
        this.cShape2 = false;
        this.prev = null;
        this.next = null;
        this.inside = null;
        this.inside2 = null;
        this.isCaret = this.blocktype.indexOf('caret') > -1;
        this.type = 'block';
        this.arg = null;
        this.args = [];
        this.slotReporters = [];
        this.daddy = null;
        this.scale = scale || 1;
        this.repeatCounter = -1;
        this.originalCount = -1;
        this.threads = [];
        this.inpalette = isPalette;
        this.min = specMin;
        this.max = specMax;
        this.shadowimg = (spec.length < 9) ? null : spec[8];
        this.hrubberband = 0;
        this.vrubberband = 0;
        this.done = false;
        this.geometryDirty = false;
    }

    //////////////////////////////////////////
    // PlusPlus (Scratch-style) blocks
    /////////////////////////////////////////

    setNewSpec (spec, isPalette, scale) {
        this.def = spec;
        this.blocktype = spec.op;
        this.spec = [spec.op, spec.kind, null, spec.args.length ? spec.args[0].t : null,
            spec.args.length ? spec.args[0].v : null, null, null, null, null];
        this.isReporter = (spec.kind == 'rep') || (spec.kind == 'bool');
        this.icon = null;
        this.image = null;
        this.aStart = (spec.kind == 'hat');
        this.anEnd = (spec.kind == 'cap');
        this.cShape = (spec.kind == 'cshape') || (spec.kind == 'cshape2');
        this.cShape2 = (spec.kind == 'cshape2');
        this.prev = null;
        this.next = null;
        this.inside = null;
        this.inside2 = null;
        this.isCaret = false;
        this.type = 'block';
        this.arg = null;
        this.args = [];
        this.slotReporters = new Array(spec.args.length);
        for (var i = 0; i < this.slotReporters.length; i++) {
            this.slotReporters[i] = null;
        }
        this.daddy = null;
        this.scale = scale || 1;
        this.repeatCounter = -1;
        this.originalCount = -1;
        this.threads = [];
        this.inpalette = isPalette;
        this.min = null;
        this.max = null;
        this.shadowimg = null;
        this.hrubberband = 0;
        this.vrubberband = 0;
        this.done = false;
        this.geometryDirty = false;
        this.mouthMetrics = {
h1: 0, w1: 0, h2: 0, w2: 0
};
        this.computeNewGeometry();
    }

    isLabelOnly () {
        return this.inpalette;
    }

    labelFont () {
        return 'bold 13px Verdana';
    }

    // Split label into segments around '%' placeholders
    labelSegments () {
        return String(this.def.label).split('%');
    }

    computeNewGeometry () {
        var {def} = this;
        var isRep = this.isReporter;
        this.slotLayout = [];
        var w = 0;
        if (isRep) {
            // glyph at the left, args inline after it
            var x = 34;
            for (var i = 0; i < def.args.length; i++) {
                var sw = this.slotWidthFor(i);
                this.slotLayout.push({
x: x, y: 3, w: sw, h: 24
});
                x += sw + 5;
            }
            w = (def.args.length > 0) ? (x - 5 + 10) : 62;
            if (w < 56) {
                w = 56;
            }
            this.bw = Math.ceil(w);
            this.bh = 30;
            return;
        }
        if (this.cShape) {
            // glyph on the header bar, args on the header right of it
            var x2 = 50;
            for (var j = 0; j < def.args.length; j++) {
                var sw2 = this.slotWidthFor(j);
                this.slotLayout.push({
x: x2, y: 25 - 15, w: sw2, h: 30
});
                x2 += sw2 + 6;
            }
            w = (def.args.length > 0) ? (x2 - 6 + 14) : 84;
            var mm = this.mouthMetrics;
            var mouthW = 41 + Math.max(mm.w1, mm.w2, 40) + 26;
            if (w < mouthW) {
                w = mouthW;
            }
            this.bw = Math.ceil(w);
            var h = 49 + mm.h1 + (this.cShape2 ? (28 + mm.h2) : 0) + 30;
            if (this.cShape2 && (mm.h1 == 0) && (mm.h2 == 0)) {
                h = 49 + 28 + 30;
            }
            this.bh = Math.ceil(h);
            return;
        }
        // command / hat / cap: glyph on top, arg pills along the bottom
        var rowW = 0;
        for (var k = 0; k < def.args.length; k++) {
            rowW += this.slotWidthFor(k) + (k > 0 ? 5 : 0);
        }
        w = Math.max(84, Math.max(44, rowW) + 24);
        this.bw = Math.ceil(w);
        this.bh = 66;
        var x3 = (this.bw - rowW) / 2;
        for (var m = 0; m < def.args.length; m++) {
            var sw3 = this.slotWidthFor(m);
            this.slotLayout.push({
x: x3, y: 40, w: sw3, h: 22
});
            x3 += sw3 + 5;
        }
    }

    measureWidth (str) {
        var ctx = measureCtx();
        ctx.font = this.labelFont();
        return ctx.measureText(str).width;
    }

    slotWidthFor (i) {
        var rep = this.slotReporters[i];
        if (rep) {
            return rep.getWidth() + 4;
        }
        return this.def.args[i].w;
    }

    slotGeometry (i) {
        if (!this.slotLayout || !this.slotLayout[i]) {
            return null;
        }
        return this.slotLayout[i];
    }

    // per-kind colors (fill + darker outline, like the legacy block SVGs)
    shapeColors () {
        var base = this.def.color;
        return {
            fill: base,
            border: Block.shadeColor(base, -0.30)
        };
    }

    static shadeColor (hex, amt) {
        var c = hex.replace('#', '');
        if (c.length == 3) {
            c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        }
        var n = parseInt(c, 16);
        var r = (n >> 16) & 255;
        var g = (n >> 8) & 255;
        var b = n & 255;
        if (amt >= 0) {
            r = Math.round(r + (255 - r) * amt);
            g = Math.round(g + (255 - g) * amt);
            b = Math.round(b + (255 - b) * amt);
        } else {
            r = Math.round(r * (1 + amt));
            g = Math.round(g * (1 + amt));
            b = Math.round(b * (1 + amt));
        }
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    // Build the outline path for stack blocks. Notch anatomy matches the
    // legacy SVGs: left edge = inny (cut), right edge = outty (bump), at y=33.
    stackPath (w, h) {
        var p = new Path2D();
        var r = 10;
        var ny = 33;
        var nr = 7;
        p.moveTo(r, 0);
        p.lineTo(w - r, 0);
        p.arcTo(w, 0, w, r, r);
        if (!this.anEnd) {
            // outty bump on the right edge
            p.lineTo(w, ny - nr - 2);
            p.arc(w, ny, nr, -Math.PI / 2, Math.PI / 2, false);
            p.lineTo(w, ny + nr);
        } else {
            p.lineTo(w, h - r);
        }
        p.arcTo(w, h, w - r, h, r);
        p.lineTo(r, h);
        p.arcTo(0, h, 0, h - r, r);
        if (!this.aStart) {
            // inny cut on the left edge
            p.lineTo(0, ny + nr);
            p.arc(0, ny, nr, Math.PI / 2, -Math.PI / 2, true);
        } else {
            p.lineTo(0, r);
        }
        p.arcTo(0, 0, r, 0, r);
        p.closePath();
        return p;
    }

    drawNew () {
        var dpr = window.devicePixelRatio;
        var s = this.scale * dpr;
        var w = this.bw;
        var h = this.bh;
        this.drawShapeInto(this.blockshape.getContext('2d'), w, h, s, 'normal');
        if (this.shadow) {
            this.drawShapeInto(this.shadow.getContext('2d'), w, h, s, 'shadow');
        }
        if (this.shine) {
            this.drawShapeInto(this.shine.getContext('2d'), w, h, s, 'shine');
        }
        this.done = true;
    }

    drawShapeInto (ctx, w, h, s, mode) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.save();
        ctx.setTransform(s, 0, 0, s, 0, 0);
        var p = this.buildShapePath(w, h);
        if (mode == 'shadow') {
            ctx.fillStyle = 'rgba(0,0,0,0.32)';
            ctx.fill(p, 'evenodd');
        } else if (mode == 'shine') {
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fill(p, 'evenodd');
        } else {
            // flat fill + darker outline, like the legacy ScratchJr block SVGs
            var cols = this.shapeColors();
            ctx.fillStyle = cols.fill;
            ctx.fill(p, 'evenodd');
            ctx.lineWidth = 2;
            ctx.lineJoin = 'round';
            ctx.strokeStyle = cols.border;
            ctx.stroke(p);
            this.drawGlyphAndFields(ctx);
        }
        ctx.restore();
    }

    buildShapePath (w, h) {
        if (this.cShape) {
            return this.cshapePath(w, h);
        }
        if (this.def.kind == 'bool') {
            return this.hexPath(w, h);
        }
        if (this.isReporter) {
            return this.roundPath(w, h);
        }
        return this.stackPath(w, h);
    }

    roundPath (w, h) {
        var p = new Path2D();
        var r = 8;
        p.moveTo(r, 0);
        p.lineTo(w - r, 0);
        p.arcTo(w, 0, w, r, r);
        p.lineTo(w, h - r);
        p.arcTo(w, h, w - r, h, r);
        p.lineTo(r, h);
        p.arcTo(0, h, 0, h - r, r);
        p.lineTo(0, r);
        p.arcTo(0, 0, r, 0, r);
        p.closePath();
        return p;
    }

    hexPath (w, h) {
        var k = h * 0.5;
        var p = new Path2D();
        p.moveTo(k, 0);
        p.lineTo(w - k, 0);
        p.lineTo(w, h / 2);
        p.lineTo(w - k, h);
        p.lineTo(k, h);
        p.lineTo(0, h / 2);
        p.closePath();
        return p;
    }

    // C-shape outline: header + two legs, mouth open at the bottom.
    // For if/else the first mouth is a closed inner slot (evenodd).
    cshapePath (w, h) {
        var p = new Path2D();
        var r = 10;
        var ny = 33;
        var nr = 7;
        var mouthTop = 49;
        var mL = 41;
        var mR = w - 26;
        // outer boundary, clockwise from top-left
        p.moveTo(r, 0);
        p.lineTo(w - r, 0);
        p.arcTo(w, 0, w, r, r);
        p.lineTo(w, ny - nr - 2);
        p.arc(w, ny, nr, -Math.PI / 2, Math.PI / 2, false);
        p.lineTo(w, ny + nr);
        p.lineTo(w, h - 5);
        p.arcTo(w, h, w - 5, h, 5);
        // bottom of the right leg, up into the mouth
        p.lineTo(mR + 5, h);
        p.arcTo(mR, h, mR, h - 5, 5);
        if (this.cShape2) {
            var d1 = 49 + this.mouthMetrics.h1 + 28;
            p.lineTo(mR, d1 + 2);
            p.arcTo(mR, d1, mR - 2, d1, 2);
            p.lineTo(mL + 2, d1);
            p.arcTo(mL, d1, mL, d1 + 2, 2);
        } else {
            p.lineTo(mR, mouthTop + 2);
            p.arcTo(mR, mouthTop, mR - 2, mouthTop, 2);
            p.lineTo(mL + 2, mouthTop);
            p.arcTo(mL, mouthTop, mL, mouthTop + 2, 2);
        }
        // down the inner edge of the left leg
        p.lineTo(mL, h - 5);
        p.arcTo(mL, h, mL - 5, h, 5);
        p.lineTo(r, h);
        p.arcTo(0, h, 0, h - r, r);
        p.lineTo(0, ny + nr);
        p.arc(0, ny, nr, Math.PI / 2, -Math.PI / 2, true);
        p.lineTo(0, r);
        p.arcTo(0, 0, r, 0, r);
        p.closePath();
        if (this.cShape2) {
            var top = mouthTop;
            var bot = 49 + this.mouthMetrics.h1;
            if (bot - top > 8) {
                // upper mouth as a closed inner slot
                p.moveTo(mL + 2, top);
                p.lineTo(mR - 2, top);
                p.arcTo(mR, top, mR, top + 2, 2);
                p.lineTo(mR, bot - 2);
                p.arcTo(mR, bot, mR - 2, bot, 2);
                p.lineTo(mL + 2, bot);
                p.arcTo(mL, bot, mL, bot - 2, 2);
                p.lineTo(mL, top + 2);
                p.arcTo(mL, top, mL + 2, top, 2);
                p.closePath();
            }
        }
        return p;
    }

    drawGlyphAndFields (ctx) {
        var {def} = this;
        var isRep = this.isReporter;
        var icon = BlockIcons.forOp(def.op);
        ctx.textBaseline = 'middle';
        if (icon) {
            if (isRep) {
                BlockIcons.draw(ctx, icon, 18, 15, 20, '#ffffff');
            } else if (this.cShape) {
                BlockIcons.draw(ctx, icon, 25, 24, 27, '#ffffff');
            } else {
                BlockIcons.draw(ctx, icon, this.bw / 2, 23, 33, '#ffffff');
            }
        } else {
            // fallback: white label text
            ctx.font = this.labelFont();
            ctx.textAlign = 'center';
            var cx = isRep ? 18 : this.bw / 2;
            ctx.fillText(String(def.label).replace(/%/g, ' ').trim() || def.op, cx, isRep ? 15 : 22);
        }
        for (var i = 0; i < def.args.length; i++) {
            var lay = this.slotLayout[i];
            if (!lay) {
                continue;
            }
            if (def.args[i].t == 'bool') {
                this.drawBoolHole(ctx, lay.x, lay.y, lay.w, lay.h);
            } else if (this.inpalette) {
                this.drawSlotValue(ctx, lay, i);
            }
        }
        if (this.cShape2) {
            ctx.fillStyle = '#ffffff';
            ctx.font = this.labelFont();
            ctx.textAlign = 'left';
            ctx.fillText('else', 12, 49 + this.mouthMetrics.h1 + 14);
        }
    }

    drawBoolHole (ctx, x, y, w, h) {
        var k = h * 0.5;
        var p = new Path2D();
        p.moveTo(x + k, y);
        p.lineTo(x + w - k, y);
        p.lineTo(x + w, y + h / 2);
        p.lineTo(x + w - k, y + h);
        p.lineTo(x + k, y + h);
        p.lineTo(x, y + h / 2);
        p.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill(p);
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#B0B3B6';
        ctx.stroke(p);
    }

    drawSlotValue (ctx, lay, i) {
        // palette preview pill: white rounded-full, dark grey bold text
        var v = String(this.def.args[i].v);
        if (v.length == 0) {
            return;
        }
        var r = lay.h / 2;
        var p = new Path2D();
        p.moveTo(lay.x + r, lay.y);
        p.arcTo(lay.x + lay.w, lay.y, lay.x + lay.w, lay.y + lay.h, r);
        p.arcTo(lay.x + lay.w, lay.y + lay.h, lay.x, lay.y + lay.h, r);
        p.arcTo(lay.x, lay.y + lay.h, lay.x, lay.y, r);
        p.arcTo(lay.x, lay.y, lay.x + lay.w, lay.y, r);
        p.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill(p);
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#B0B3B6';
        ctx.stroke(p);
        ctx.fillStyle = '#57585A';
        ctx.font = 'bold 11px Verdana';
        ctx.textAlign = 'center';
        ctx.fillText(v, lay.x + lay.w / 2, lay.y + lay.h / 2 + 0.5);
        ctx.textAlign = 'left';
    }

    redrawNew () {
        this.geometryDirty = false;
        var oldW = this.bw;
        var oldH = this.bh;
        this.computeNewGeometry();
        var dpr = window.devicePixelRatio;
        var s = this.scale * dpr;
        setCanvasSize(this.div, this.bw * this.scale, this.bh * this.scale);
        setCanvasSize(this.blockshape, this.bw * s, this.bh * s);
        setProps(this.blockshape.style, {
            webkitTransform: 'translate(' + (-this.blockshape.width / 2) + 'px, ' +
                (-this.blockshape.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)'
        });
        if (this.shadow) {
            setCanvasSize(this.shadow, this.bw * s, this.bh * s);
            setProps(this.shadow.style, {
                webkitTransform: 'translate(' + (-this.shadow.width / 2) + 'px, ' +
                    (-this.shadow.height / 2) + 'px) ' +
                    'scale(' + (1 / window.devicePixelRatio) + ') ' +
                    'translate(' + (this.shadow.width / 2) + 'px, ' + (this.shadow.height / 2) + 'px)'
            });
        }
        if (this.shine) {
            setCanvasSize(this.shine, this.bw * s, this.bh * s);
            setProps(this.shine.style, {
                webkitTransform: 'translate(' + (-this.shine.width / 2) + 'px, ' +
                    (-this.shine.height / 2) + 'px) ' +
                    'scale(' + (1 / window.devicePixelRatio) + ') ' +
                    'translate(' + (this.shine.width / 2) + 'px, ' + (this.shine.height / 2) + 'px)'
            });
        }
        this.drawNew();
        // reposition the arg fields
        for (var i = 0; i < this.args.length; i++) {
            var slot = this.args[i];
            var lay = this.slotLayout[i];
            if (slot && slot.div && lay) {
                setProps(slot.div.style, {
                    left: lay.x + 'px',
                    top: lay.y + 'px',
                    width: lay.w + 'px',
                    height: lay.h + 'px'
                });
            }
        }
        return (oldW != this.bw) || (oldH != this.bh);
    }

    setSlotReporter (i, rep) {
        var old = this.slotReporters[i];
        if (old && (old != rep)) {
            old.daddy = null;
        }
        this.slotReporters[i] = rep;
        if (rep) {
            rep.daddy = this;
        }
        if ((i == 0) && this.arg && this.arg.setReporter) {
            this.arg.setReporter(rep);
        }
        if (this.def && this.args[i]) {
            if (rep) {
                this.args[i].attachReporter(rep);
            } else {
                this.args[i].detachReporter();
            }
        }
        this.geometryDirty = true;
    }

    slotReporterAt (i) {
        return this.slotReporters[i] || null;
    }

    spriteOf () {
        var b = this;
        while (b.daddy) {
            b = b.daddy;
        }
        var p = b.div ? b.div.parentNode : null;
        return (p && p.owner) ? p.owner.spr : undefined;
    }

    outDockNum () {
        if (this.cShape2) {
            return 3;
        }
        return this.cShape ? 2 : 1;
    }

    isMouthDock (n) {
        var d = this.resolveDocks()[n];
        return !!d && ((d[4] == 'inside') || (d[4] == 'inside2'));
    }

    addShadow () {
        this.shadow = document.createElement('canvas');
        this.div.appendChild(this.shadow);
        setProps(this.shadow.style, {
            position: 'absolute',
            left: '1px',
            top: '4px',
            opacity: this.inpalette ? window.Settings.paletteBlockShadowOpacity : 1,
            visibility: 'hidden',
            webkitTransform: 'translate(' + (-this.blockshape.width / 2) + 'px, ' +
                (-this.blockshape.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)',
            pointerEvents: 'all'
        });
        setCanvasSize(this.shadow, this.blockshape.width, this.blockshape.height);
        if (this.def) {
            return;
        }
        if (!this.shadowimg) {
            return;
        }
        var ctx = this.shadow.getContext('2d');
        var img = this.shadowimg;
        if (!img.complete) {
            img.onload = function () {
                ctx.drawImage(
img, 0, 0, img.width, img.height, 0, 0,
                    img.width * this.scale * window.devicePixelRatio,
                    img.height * this.scale * window.devicePixelRatio
);
            };
        } else {
            ctx.drawImage(
img, 0, 0, img.width, img.height, 0, 0,
                img.width * this.scale * window.devicePixelRatio, img.height * this.scale * window.devicePixelRatio
);
        }
    }

    lift () {
        this.shadow.style.visibility = 'visible';
    }

    drop () {
        this.shadow.style.visibility = 'hidden';
    }

    addHighlight () {
        if (this.def) {
            this.shine = document.createElement('canvas');
            this.div.appendChild(this.shine);
            setCanvasSize(this.shine, this.blockshape.width, this.blockshape.height);
            setProps(this.shine.style, {
                position: 'absolute',
                left: '0px',
                top: '0px',
                visibility: 'hidden',
                webkitTransform: 'translate(' + (-this.blockshape.width / 2) +
                    'px, ' + (-this.blockshape.height / 2) + 'px) ' +
                    'scale(' + (1 / window.devicePixelRatio) + ') ' +
                    'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)',
                pointerEvents: 'all'
            });
            return;
        }
        var img = this.spec[5];
        if (!img) {
            return;
        }
        this.shine = document.createElement('canvas');
        this.div.appendChild(this.shine);
        setCanvasSize(this.shine, this.blockshape.width, this.blockshape.height);
        setProps(this.shine.style, {
            position: 'absolute',
            left: '0px',
            top: '0px',
            visibility: 'hidden',
            webkitTransform: 'translate(' + (-this.blockshape.width / 2) +
                'px, ' + (-this.blockshape.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)',
            pointerEvents: 'all'
        });
        var ctx = this.shine.getContext('2d');
        if (!img.complete) {
            img.onload = function () {
                ctx.drawImage(
img, 0, 0, img.width, img.height, 0, 0,
                    img.width * this.scale * window.devicePixelRatio,
                    img.height * this.scale * window.devicePixelRatio
);
            };
        } else {
            ctx.drawImage(
img, 0, 0, img.width, img.height, 0, 0,
                img.width * this.scale * window.devicePixelRatio, img.height * this.scale * window.devicePixelRatio
);
        }
    }

    drawBlock () {
        if (this.def) {
            this.drawNew();
            return;
        }
        var cnv = this.blockshape;
        var ctx = this.blockshape.getContext('2d');
        ctx.clearRect(0, 0, cnv.width, cnv.height);
        var me = this;
        if (!this.image.complete) {
            this.image.onload = function () {
                me.drawBlockType();
            };
        } else {
            this.drawBlockType();
        }
    }

    drawBlockType () {
        var ctx = this.blockshape.getContext('2d');
        ctx.drawImage(
this.image, 0, 0, this.image.width, this.image.height, 0, 0,
            this.image.width * this.scale * window.devicePixelRatio,
            this.image.height * this.scale * window.devicePixelRatio
);
        var icnv = document.createElement('canvas');
        this.blockicon = icnv;
        this.div.appendChild(icnv);
        setCanvasSize(icnv, this.blockshape.width, this.blockshape.height);
        setProps(icnv.style, {
            position: 'absolute',
            left: '0px',
            top: '0px',
            webkitTransform: 'translate(' + (-this.blockshape.width / 2) + 'px, ' +
                (-this.blockshape.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (this.blockshape.width / 2) + 'px, ' + (this.blockshape.height / 2) + 'px)',
            pointerEvents: 'all'
        });
        if (this.icon && this.icon.tagName) {
            this.drawIcon();
        }
        this.done = true;
    }

    updateBlock () {
        if (this.arg && this.arg.argType == 'p') {
            this.arg.updateIcon();
        }
    }

    highlight () {
        if (this.blocktype.indexOf('caret') > -1) {
            return;
        }
        if (!this.div.parentNode) {
            return;
        } // deleted block
        if ((this.div.parentNode.id != 'palette') && (this.div.parentNode != ScratchJr.getActiveScript())) {
            return;
        }
        this.shine.style.visibility = 'visible';
    }

    unhighlight () {
        if (this.blocktype.indexOf('caret') > -1) {
            return;
        }
        this.shine.style.visibility = 'hidden';
    }

    drawIcon () {
        var dx = 0;
        var dy = 0;
        var ctx = this.blockicon.getContext('2d');
        switch (this.blocktype) {
          case 'repeat':
            var w = Math.round(74 * this.scale * window.devicePixelRatio);
            var h = Math.round(65 * this.scale * window.devicePixelRatio);
            setCanvasSize(this.blockicon, w, h);
            dx = 0;
            this.blockicon.style.left = (this.shine.width / window.devicePixelRatio -
                Math.round(this.scale * 77)) + 'px';
            dy = Math.round(this.scale * 14 * window.devicePixelRatio);
            setProps(this.blockicon.style, {
                position: 'absolute',
                webkitTransform: 'translate(' + (-w / 2) + 'px, ' + (-h / 2) + 'px) ' +
                    'scale(' + (1 / window.devicePixelRatio) + ') ' +
                    'translate(' + (w / 2) + 'px, ' + (h / 2) + 'px)'
            });
            break;
          default:
             break;
        }
        this.drawMyIcon(ctx, dx, dy);
    }

    drawMyIcon (ctx, dx, dy) {
        var me = this;
        var {icon} = this;
        if (!icon.complete) {
            icon.onload = function () {
                ctx.drawImage(
icon, 0, 0, icon.width, icon.height,
                    dx, dy, icon.width * me.scale * window.devicePixelRatio,
                    icon.height * me.scale * window.devicePixelRatio
);
            };
        } else {
            ctx.drawImage(
icon, 0, 0, icon.width, icon.height, dx, dy,
                icon.width * me.scale * window.devicePixelRatio,
                icon.height * me.scale * window.devicePixelRatio
);
        }
    }

    createArgument () {
        if (this.def) {
            for (var i = 0; i < this.def.args.length; i++) {
                var slot = new BlockSlot(this, i, this.def.args[i]);
                this.args.push(slot);
            }
            this.arg = this.args.length > 0 ? this.args[0] : null;
            return;
        }
        if (this.spec[4] == null) {
            return;
        }
        this.arg = new BlockArg(this);
    }

    getArgValue () {
        if (this.slotReporters && this.slotReporters[0]) {
            return Prims2.evalValue(this.slotReporters[0], this.spriteOf());
        }
        if (this.arg == null) {
            return null;
        }
        return this.arg.argValue;
    }

    getArgLiteral () {
        if (this.arg == null) {
            return null;
        }
        return this.arg.argValue;
    }

    // evaluate slot i (falls back to the literal when no reporter is plugged)
    evalSlot (i, spr) {
        if (this.slotReporters && this.slotReporters[i]) {
            return Prims2.evalValue(this.slotReporters[i], spr);
        }
        if (this.def) {
            return this.args[i].argValue;
        }
        return this.getArgLiteral();
    }

    getSoundName (list) {
        var val = this.getArgLiteral();
        if (Number(val).toString() == 'NaN') {
            return val;
        }
        if (list.length <= val) {
            return list[0];
        }
        return list[val];
    }

    update (spr) {
        if (this.arg && this.arg.update) {
            this.arg.update(spr);
        }
    }

    setSound (bt) {
        var p = this.arg.div;
        p.parentNode.removeChild(p);
        var icon = this.blockicon;
        icon.parentNode.removeChild(icon);
        var op = bt;
        var specs = BlockSpecs.defs[op];
        this.def = null;
        this.setBlockshapeFromSpecs(specs);
        this.drawBlock();
        this.createArgument();
    }

    duplicateBlock (dx, dy, spr) {
        var specs;
        if (this.def) {
            specs = this.def;
        } else {
            specs = BlockSpecs.defs[this.blocktype].concat();
            specs[4] = this.getArgLiteral();
        }
        var bbx = new Block(specs, false, scaleMultiplier);
        // copy argument values and nested reporters
        if (this.def) {
            for (var i = 0; i < this.args.length; i++) {
                bbx.args[i].argValue = this.args[i].argValue;
                if (this.args[i].reporter) {
                    var kid = this.args[i].reporter.duplicateBlock(0, 0, spr);
                    bbx.setSlotReporter(i, kid);
                    bbx.geometryDirty = true;
                }
            }
        } else if (this.slotReporters[0]) {
            var kid2 = this.slotReporters[0].duplicateBlock(0, 0, spr);
            bbx.setSlotReporter(0, kid2);
        }
        if (this.def) {
            bbx.redrawNew();
        }
        setProps(bbx.div.style, {
            position: 'absolute',
            left: '0px',
            top: '0px'
        });
        bbx.moveBlock(dx, dy);
        bbx.update(spr);
        return bbx;
    }

    // collect all blocks nested in argument slots (for dragging/saving)
    collectSlotReporters (res) {
        res = res || [];
        for (var i = 0; i < this.slotReporters.length; i++) {
            var rep = this.slotReporters[i];
            if (rep) {
                res.push(rep);
                rep.collectSlotReporters(res);
            }
        }
        return res;
    }

    resolveDocks () {
        if (this.def) {
            return this.resolveDocksNew();
        }
        var w = this.getWidth();
        var h = this.getHeight();
        var docks = [];
        if (this.aStart) {
            docks.push(['start', true, 0, h / 2, 'prev']);
            docks.push(['flow', false, w - this.notchSize(), h / 2, 'next']);
        } else if (this.anEnd) {
            docks.push(['flow', true, 0, h / 2, 'prev']);
            docks.push(['changestate', false, w - 3, h / 2, 'next']);
        } else if (this.isReporter) {
            docks.push(['input', true, 0, 0, 'prev']);
            docks.push(['input', false, w - this.notchSize(), h / 2, 'next']);
        } else if (this.cShape) {
            var cy = this.blockshape.height / this.scale / window.devicePixelRatio - 33;
            docks.push(['flow', true, 0, cy, 'prev']);
            docks.push(['flow', false, 35, cy, 'inside']);
            docks.push(['flow', false, w - this.notchSize(), cy, 'next']);
        } else {
            docks.push(['flow', true, 0, h / 2, 'prev']);
            docks.push(['flow', false, w - this.notchSize(), h / 2, 'next']);
        }
        // literal argument slot accepts reporter blocks
        if (this.arg && ((this.arg.argType == 'n') || (this.arg.argType == 't'))) {
            var cx = (this.blocktype == 'repeat') ? (w - 42) : 36;
            var cy2 = (this.blocktype == 'repeat') ? (h - 20) : 65;
            docks.push(['input', true, cx, cy2, 'slot:0']);
        }
        return docks;
    }

    resolveDocksNew () {
        var w = this.bw;
        var docks = [];
        if (this.aStart) {
            docks.push(['start', true, 0, 33, 'prev']);
        } else {
            docks.push(['flow', true, 0, 33, 'prev']);
        }
        if (this.cShape) {
            var mouthTop = 49;
            docks.push(['flow', false, 35, mouthTop + 33, 'inside']);
            if (this.cShape2) {
                docks.push(['flow', false, 35, mouthTop + this.mouthMetrics.h1 + 28 + 33, 'inside2']);
            }
        }
        if (this.anEnd) {
            docks.push(['changestate', false, w - 3, 33, 'next']);
        } else {
            docks.push(['flow', false, w - 11, 33, 'next']);
        }
        for (var i = 0; i < this.def.args.length; i++) {
            var lay = this.slotLayout[i];
            if (!lay) {
                continue;
            }
            var t = (this.def.args[i].t == 'bool') ? 'bool' : 'input';
            docks.push([t, true, lay.x + lay.w / 2, lay.y + lay.h / 2, 'slot:' + i]);
        }
        return docks;
    }

    getMyDock (dockn) {
        var d = this.resolveDocks()[dockn];
        if (!d) {
            return null;
        }
        var t = d[4];
        if (t == 'prev') {
            return this.prev;
        }
        if (t == 'next') {
            return this.next;
        }
        if (t == 'inside') {
            return this.inside;
        }
        if (t == 'inside2') {
            return this.inside2;
        }
        if ((typeof t == 'string') && (t.indexOf('slot:') == 0)) {
            return this.slotReporterAt(Number(t.substring(5)));
        }
        return null;
    }

    setMyDock (dockn, you) {
        var d = this.resolveDocks()[dockn];
        if (!d) {
            return;
        }
        var t = d[4];
        if (t == 'prev') {
            this.prev = you;
        } else if (t == 'next') {
            this.next = you;
        } else if (t == 'inside') {
            this.inside = you;
        } else if (t == 'inside2') {
            this.inside2 = you;
        } else if ((typeof t == 'string') && (t.indexOf('slot:') == 0)) {
            this.setSlotReporter(Number(t.substring(5)), you);
        }
    }

    getMyDockNum (you) {
        var docks = this.resolveDocks();
        for (var i = 0; i < docks.length; i++) {
            if (this.getMyDock(i) == you) {
                return i;
            }
        }
        return -1;
    }

    notchSize () {
        return 11;
    }

    //////////////////////////////////////////
    // Connect / Disconnect
    /////////////////////////////////////////

    connectBlock (myn, you, yourn) {
        var yourdock = you.resolveDocks()[yourn];
        if (yourdock && ((yourdock[0] == 'input') || (yourdock[0] == 'bool'))) {
            // a reporter dropped into an argument slot
            var old = you.getMyDock(yourn);
            if (old && (old != this)) {
                old.detachFromSlot();
            }
            this.prev = null;
            this.next = null;
            you.setMyDock(yourn, this);
            this.daddy = you;
            return;
        }
        if (this.isConnectedAfterFirst(myn, you, yourn)) {
            return;
        }
        this.connectLast(myn, you, yourn);
        this.setMyDock(myn, you);
        you.setMyDock(yourn, this);
        if (this.cShape && (myn == 1) && this.inside && this.inside.findLast().anEnd) {
            var theend = this.inside.findLast();
            theend.prev.next = null;
            var last = this.findLast();
            last.next = theend;
            theend.prev = last;
        }
    }

    detachFromSlot () {
        if (this.daddy) {
            var n = this.daddy.getMyDockNum(this);
            if (n >= 0) {
                this.daddy.setMyDock(n, null);
            }
            this.daddy = null;
        }
    }

    isConnectedAfterFirst (myn, you) {
        if (myn == 0) {
            return false;
        }
        var {prev} = you;
        if (prev == null) {
            return false;
        }
        if (this == prev) {
            return false;
        }
        var n = prev.getMyDockNum(you);
        var thefirst = this.findFirst();
        thefirst.connectBlock(0, prev, n);
        return true;
    }

    findLast () {
        if (this.next == null) {
            return this;
        }
        return this.next.findLast();
    }

    findFirst () {
        if (this.prev == null) {
            return this;
        }
        return this.prev.findFirst();
    }

    connectLast (myn, you, yourn) {
        if (myn != 0) {
            return;
        }
        var yourtail = you.getMyDock(yourn);
        var mylast = this.findLast();
        if (yourtail == mylast) {
            return;
        }
        if (this.cShape && (this.inside == null) && (yourtail != null) && !yourtail.anEnd) {
            var lastone = yourtail.findLast();
            this.inside = yourtail;
            yourtail.prev = this;
            if (lastone.anEnd) {
                mylast.next = lastone;
                var striplast = lastone.prev;
                if (striplast) {
                    striplast.next = null;
                }
                lastone.prev = mylast;
            }
        } else {
            mylast.next = yourtail;
            if (yourtail == null) {
                return;
            }
            yourtail.prev = mylast;
        }
    }

    detachBlock () {
        if (this.daddy) {
            this.detachFromSlot();
            return;
        }
        var you = this.prev;
        if (you == null) {
            return;
        }
        this.prev = null;
        var n = you.getMyDockNum(this);
        if (n >= 0) {
            you.setMyDock(n, null);
        }
    }

    //////////////////////////////////////////
    // Move
    /////////////////////////////////////////

    moveBlock (dx, dy) {
        this.div.top = dy;
        this.div.left = dx;
        this.div.style.webkitTransform = 'translate3d(' + this.div.left + 'px,' + this.div.top + 'px, 0)';
    }


    /////////////////////////////////
    // Forever and Repeat
    ////////////////////////////////

    // Repeat size 176 by 82

    redrawRepeat () {
        if (this.def) {
            this.redrawNew();
            return;
        }
        this.redrawShape(this.blockshape, this.image);
        if (this.blocktype.indexOf('caret') < 0) {
            this.redrawShape(this.shadow, this.shadowimg);
        }

        if (this.blocktype.indexOf('caret') > -1) {
            return;
        }
        var dx = this.blockshape.width / window.devicePixelRatio - 78 * this.scale;
        var dy = this.blockshape.height / window.devicePixelRatio - 82 * this.scale;
        this.blockicon.style.left = dx + 'px';
        this.arg.div.style.left = (this.blockshape.width / window.devicePixelRatio - 66 * this.scale) + 'px';
        this.blockicon.style.top = dy + 'px';
        this.arg.div.style.top = (this.blockshape.height / window.devicePixelRatio - 11 * this.scale) + 'px';
    }

    redrawShape (cnv, img) {
        setCanvasSize(
this.div,
            (92 + this.hrubberband + 84) * this.scale,
            (100 + this.vrubberband) * this.scale
);
        var scaleAndRatio = this.scale * window.devicePixelRatio;
        setCanvasSize(
cnv,
            (92 + this.hrubberband + 84) * scaleAndRatio,
            (82 + this.vrubberband) * scaleAndRatio
);
        setProps(cnv.style, {
            webkitTransform: 'translate(' + (-cnv.width / 2) + 'px, ' + (-cnv.height / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (cnv.width / 2) + 'px, ' + (cnv.height / 2) + 'px)'
        });
        var ctx = cnv.getContext('2d');
        // top line
        ctx.drawImage(img, 0, 0, 92, 29, 0, 0, 92 * scaleAndRatio, 29 * scaleAndRatio);
        ctx.drawImage(img, 92, 0, 1, 29, 92 * scaleAndRatio, 0, this.hrubberband * scaleAndRatio, 29 * scaleAndRatio);
        ctx.drawImage(
img, 93, 0, img.width - 93, 29,
            92 * scaleAndRatio + this.hrubberband * scaleAndRatio, 0, 83 * scaleAndRatio, 29 * scaleAndRatio
);

        // height streach
        ctx.drawImage(img, 0, 29, 92, 1, 0, 29 * scaleAndRatio, 92 * scaleAndRatio, this.vrubberband * scaleAndRatio);
        ctx.drawImage(
img, 93, 29, img.width - 93, 1,
            92 * scaleAndRatio + this.hrubberband * scaleAndRatio,
            29 * scaleAndRatio, 83 * scaleAndRatio, this.vrubberband * scaleAndRatio
);

        // bottom
        ctx.drawImage(
img, 0, 29, 45, 53, 0, 29 * scaleAndRatio + this.vrubberband * scaleAndRatio,
            45 * scaleAndRatio, 53 * scaleAndRatio
);
        ctx.drawImage(
img, 93, 29, img.width - 93, 53, 92 * scaleAndRatio + this.hrubberband * scaleAndRatio,
            29 * scaleAndRatio + this.vrubberband * scaleAndRatio, 83 * scaleAndRatio, 53 * scaleAndRatio
);
    }
}


