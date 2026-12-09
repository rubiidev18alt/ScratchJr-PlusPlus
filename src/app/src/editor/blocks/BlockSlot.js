///////////////////////////////////////////////
//  BlockSlot
//  Argument slots for the PlusPlus (Scratch-style) blocks.
//  Each slot is a literal input field (number, text or menu) that
//  can also hold a nested reporter block.
///////////////////////////////////////////////

import ScratchJr from '../ScratchJr';
import Menu from './Menu';
import Undo from '../ui/Undo';
import {setProps, newHTML, newDiv, globalx, globaly, scaleMultiplier} from '../../utils/lib';

export default class BlockSlot {
    constructor (block, index, slotDef) {
        this.daddy = block;
        this.type = 'blockarg';
        this.index = index;
        this.slotDef = slotDef;
        this.reporter = null;
        switch (slotDef.t) {
        case 'num':
            this.argType = 'n';
            break;
        case 'text':
            this.argType = 't';
            break;
        case 'menu':
            this.argType = 'm2';
            break;
        default:
            this.argType = 'b';
            break;
        }
        this.argValue = slotDef.v;
        this.div = null;
        this.input = null;
        this.button = null;
        this.numLimit = (slotDef.t == 'num') ? 9999 : 99;
        if (block.inpalette) {
            return;
        }
        if (slotDef.t == 'bool') {
            return;
        }
        this.build();
    }

    build () {
        var {scale} = this.daddy;
        var pos = this.daddy.slotGeometry(this.index);
        if (!pos) {
            return;
        }
        var isMenu = (this.slotDef.t == 'menu');
        var cls = isMenu ? 'pp-menufield' : (this.slotDef.t == 'num' ? 'pp-numfield' : 'pp-textfield');
        var div = newDiv(this.daddy.div, pos.x, pos.y, pos.w, pos.h, {
            position: 'absolute',
            zoom: (scale * 100) + '%',
            pointerEvents: 'all'
        });
        div.setAttribute('class', cls);
        this.div = div;
        if (isMenu) {
            var lab = newHTML('h3', undefined, div);
            this.input = lab;
            lab.owner = this;
            lab.textContent = this.displayValue();
            var btn = newHTML('div', 'pp-menubtn', div);
            this.button = btn;
            btn.owner = this;
            var me = this;
            btn.onmousedown = function (evt) {
                me.pressMenu(evt);
            };
        } else {
            var ti = newHTML('h3', undefined, div);
            this.input = ti;
            ti.owner = this;
            ti.textContent = this.argValue;
        }
    }

    displayValue () {
        var v = this.argValue;
        if (this.slotDef.choices == 'vars') {
            return String(v);
        }
        if (this.slotDef.choices == 'sounds') {
            return String(v).split('.')[0];
        }
        return String(v);
    }

    pressMenu (e) {
        e.preventDefault();
        e.stopPropagation();
        ScratchJr.unfocus(e);
        if (!this.daddy) {
            return;
        }
        Menu.openSlotMenu(this);
    }

    getScreenPt () {
        return {
            x: globalx(this.daddy.div),
            y: globaly(this.daddy.div)
        };
    }

    setValue (val) {
        this.argValue = val;
        if (this.input) {
            this.input.textContent = this.displayValue();
        }
    }

    isText () {
        return (this.argType != 'n');
    }

    // current width of the slot in block units
    width () {
        if (this.reporter) {
            return this.reporter.getWidth() + 4;
        }
        return this.slotDef.w;
    }

    height () {
        return this.slotDef.h || (this.daddy.isReporter ? 24 : 30);
    }

    acceptsReporter (rep) {
        if (this.slotDef.t == 'bool') {
            return rep.def && rep.def.kind == 'bool';
        }
        // literal slots accept round reporters, not booleans
        return rep.def && rep.def.kind == 'rep';
    }

    attachReporter (rep) {
        this.reporter = rep;
        if (this.div) {
            this.div.style.visibility = 'hidden';
        }
    }

    detachReporter () {
        var rep = this.reporter;
        this.reporter = null;
        if (this.div) {
            this.div.style.visibility = 'visible';
        }
        return rep;
    }

    // encoding of this slot's value is handled in Project.js (needs the nested strip format)
    literalValue () {
        return (this.argValue === null || this.argValue === undefined) ? 'null' : this.argValue;
    }

    recordUndo () {
        var spr = this.spriteOf();
        if (!spr) {
            return;
        }
        Undo.record({
            action: 'scripts',
            where: spr.div.parentNode.owner.id,
            who: spr.id
        });
        ScratchJr.storyStart('BlockSlot');
    }

    spriteOf () {
        var b = this.daddy;
        while (b.daddy) {
            b = b.daddy;
        }
        var p = b.div ? b.div.parentNode : null;
        return (p && p.owner) ? p.owner.spr : undefined;
    }

    duplicate (newDaddy) {
        var slot = new BlockSlot(newDaddy, this.index, this.slotDef);
        slot.argValue = this.argValue;
        return slot;
    }

    get left () {
        return this.div ? this.div.left : 0;
    }

    set left (v) {
        if (this.div) {
            this.div.left = v;
        }
    }

    static fromScale (scale) {
        return scale || scaleMultiplier;
    }

    setProps (obj, props) {
        setProps(obj, props);
    }
}
