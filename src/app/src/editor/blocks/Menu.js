import BlockSpecs from './BlockSpecs';
import Vars from '../engine/Vars';
import ScratchJr from '../ScratchJr';
import {
scaleMultiplier, setProps, setCanvasSize, newHTML, isTablet,
    newDiv, getDocumentHeight, drawThumbnail, frame, globalx, globaly
} from '../../utils/lib';

let openMenu;

export default class Menu {
    static get openMenu () {
        return openMenu;
    }

    static set openMenu (newOpenMenu) {
        openMenu = newOpenMenu;
    }

    static openDropDown (b, fcn) {
        var size = 50;
        var color = b.owner.blocktype == 'setspeed' ? 'orange' : 'yellow';
        var list = JSON.parse(b.owner.arg.list);
        var num = b.owner.arg.numperrow;
        var p = b.parentNode;
        var dh = size * Math.round(list.length / num);
        var rows = list.length / num;
        var w = size * list.length / rows;
        var scaledWidth = w * scaleMultiplier;
        var dx = b.left + (b.offsetWidth - scaledWidth) / 2;
        if ((dx + scaledWidth) > p.width) {
            dx -= ((dx + scaledWidth) - p.width);
        }
        if (dx < 5) {
            dx = 5;
        }
        dx += globalx(p, 0);
        var dy = b.top + b.offsetHeight - ((10 + 18) * scaleMultiplier) + globaly(p, 0);
        if ((dy + ((10 + dh) * scaleMultiplier)) > getDocumentHeight()) {
            dy = getDocumentHeight() - ((15 + dh) * scaleMultiplier);
        }
        var mu = newDiv(frame, dx, dy, w, dh, {
            position: 'absolute',
            zIndex: 100000,
            webkitTransform: 'translate(' + (-w / 2) + 'px,' + (-dh / 2) + 'px) ' +
                'scale(' + scaleMultiplier + ', ' + scaleMultiplier + ') ' +
                'translate(' + (w / 2) + 'px, ' + (dh / 2) + 'px)'
        });
        mu.setAttribute('class', 'menustyle ' + color);
        mu.active = b;
        for (var i = 0; i < list.length; i++) {
            Menu.addImageToDropDown(mu, list[i], b, fcn);
        }
        openMenu = mu;
    }

    static addImageToDropDown (mu, c, block, fcn) {
        var img = BlockSpecs.getImageFrom('assets/blockicons/' + c, 'svg');
        var cs = newHTML('div', 'ddchoice', mu);
        var micon = newHTML('canvas', undefined, cs);
        var iconSize = 42;
        var scaledIconSize = iconSize * window.devicePixelRatio;
        setCanvasSize(micon, scaledIconSize, scaledIconSize);
        setProps(micon.style, {
            webkitTransform: 'translate(' + (-scaledIconSize / 2) + 'px, ' + (-scaledIconSize / 2) + 'px) ' +
                'scale(' + (1 / window.devicePixelRatio) + ', ' + (1 / window.devicePixelRatio) + ') ' +
                'translate(' + (scaledIconSize / 2) + 'px, ' + (scaledIconSize / 2) + 'px)'
        });
        if (!img.complete) {
            img.onload = function () {
                drawThumbnail(img, micon);
            };
        } else {
            drawThumbnail(img, micon);
        }
        if (isTablet) {
            cs.onmousedown = function (evt) {
                handleTouchStart(evt);
            };
        } else {
            cs.onmouseover = function (evt) {
                Menu.highlightdot(evt);
            };
            cs.onmouseout = function (evt) {
                Menu.unhighlightdot(evt);
            };
            cs.onmousedown = function (evt) {
                fcn(evt, mu, block, c);
            };
        }
        function handleTouchStart (e) {
            if (isTablet && e.touches && (e.touches.length > 1)) {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
            fcn(e, mu, block, c);
        }
    }

    static closeMyOpenMenu () {
        if (!openMenu) {
            return;
        }
        openMenu.parentNode.removeChild(openMenu);
        openMenu = undefined;
    }

    //////////////////////////////////////////
    //  Text drop downs (PlusPlus blocks)
    //////////////////////////////////////////

    static resolveChoices (slot) {
        var ch = slot.slotDef.choices;
        if (Array.isArray(ch)) {
            // expand dynamic markers mixed into a static list
            var out = [];
            for (var j = 0; j < ch.length; j++) {
                if ((ch[j] == 'sprites') || (ch[j] == 'vars') || (ch[j] == 'keys')
                    || (ch[j] == 'pages') || (ch[j] == 'msgs') || (ch[j] == 'sounds')) {
                    var expanded = Menu.expandMarker(ch[j], slot);
                    for (var k = 0; k < expanded.length; k++) {
                        if (out.indexOf(expanded[k]) < 0) {
                            out.push(expanded[k]);
                        }
                    }
                } else {
                    out.push(ch[j]);
                }
            }
            return out;
        }
        return Menu.expandMarker(ch, slot);
    }

    static expandMarker (ch, slot) {
        var spr = slot.spriteOf();
        switch (ch) {
        case 'sprites': {
            var names = [];
            if (ScratchJr.stage && ScratchJr.stage.currentPage) {
                var page = ScratchJr.stage.currentPage;
                for (var i = 0; i < page.div.childElementCount; i++) {
                    var other = page.div.childNodes[i].owner;
                    if (other && (other.type == 'sprite') && (other != spr)) {
                        names.push(other.name);
                    }
                }
            }
            return names;
        }
        case 'vars':
            return Vars.names().concat(['+ new variable']);
        case 'pages': {
            var res = [];
            if (ScratchJr.stage) {
                for (var p = 1; p <= ScratchJr.stage.pages.length; p++) {
                    res.push(String(p));
                }
            }
            return res;
        }
        case 'sounds':
            return spr ? spr.sounds.concat() : ['pop.mp3'];
        case 'msgs':
            return ['Orange', 'Red', 'Yellow', 'Green', 'Blue', 'Purple'];
        default:
            return [];
        }
    }

    static openSlotMenu (slot) {
        Menu.closeMyOpenMenu();
        var list = Menu.resolveChoices(slot);
        if (list.length == 0) {
            return;
        }
        var w = 130;
        var rowH = 26;
        var dh = rowH * list.length + 6;
        var x = globalx(slot.daddy.div) + (slot.div.offsetLeft + 10) * slot.daddy.scale;
        var y = globaly(slot.daddy.div) + (slot.div.offsetTop + slot.div.offsetHeight) * slot.daddy.scale;
        if ((x + w * scaleMultiplier) > window.innerWidth) {
            x = window.innerWidth - w * scaleMultiplier - 5;
        }
        if ((y + dh * scaleMultiplier) > getDocumentHeight()) {
            y = Math.max(5, getDocumentHeight() - dh * scaleMultiplier - 5);
        }
        var mu = newDiv(frame, x, y, w, dh, {
            position: 'absolute',
            zIndex: 100000,
            webkitTransform: 'translate(' + (-w / 2) + 'px,' + (-dh / 2) + 'px) ' +
                'scale(' + scaleMultiplier + ', ' + scaleMultiplier + ') ' +
                'translate(' + (w / 2) + 'px, ' + (dh / 2) + 'px)'
        });
        mu.setAttribute('class', 'pp-menustyle');
        mu.active = slot.daddy.div;
        for (var i = 0; i < list.length; i++) {
            Menu.addTextToDropDown(mu, list[i], i * rowH + 3, rowH, slot);
        }
        openMenu = mu;
    }

    static addTextToDropDown (mu, choice, dy, rowH, slot) {
        var row = newDiv(mu, 3, dy, (mu.offsetWidth || 130) - 6, rowH, {
            position: 'absolute'
        });
        row.setAttribute('class', 'pp-menuitem');
        row.textContent = choice;
        row.onmousedown = function (evt) {
            evt.preventDefault();
            evt.stopPropagation();
            if (choice == '+ new variable') {
                Menu.closeMyOpenMenu();
                Menu.askForName('New variable name:', function (name) {
                    name = Vars.create(name);
                    if (name) {
                        slot.setValue(name);
                        slot.recordUndo();
                    }
                });
                return;
            }
            slot.setValue(choice);
            slot.recordUndo();
            Menu.closeMyOpenMenu();
        };
    }

    static askForName (title, fcn) {
        var overlay = newDiv(frame, 0, 0, window.innerWidth, window.innerHeight, {
            position: 'absolute',
            zIndex: 100001
        });
        overlay.setAttribute('class', 'pp-promptback');
        var box = newDiv(overlay, 0, 0, 280, 110, {
            position: 'absolute',
            left: Math.round((window.innerWidth - 280) / 2) + 'px',
            top: Math.round((window.innerHeight - 110) / 2) + 'px'
        });
        box.setAttribute('class', 'pp-promptbox');
        var lab = newHTML('div', 'pp-prompttitle', box);
        lab.textContent = title;
        var input = newHTML('input', 'pp-promptinput', box);
        input.setAttribute('type', 'text');
        input.setAttribute('maxlength', '24');
        var ok = newHTML('div', 'pp-promptok', box);
        ok.textContent = 'OK';
        var close = function () {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
            }
        };
        ok.onmousedown = function (evt) {
            evt.preventDefault();
            evt.stopPropagation();
            var v = input.value;
            close();
            fcn(v);
        };
        input.onkeydown = function (evt) {
            evt.stopPropagation();
            if (evt.key == 'Enter') {
                var v = input.value;
                close();
                fcn(v);
            } else if (evt.key == 'Escape') {
                close();
            }
        };
        overlay.onmousedown = function (evt) {
            evt.preventDefault();
            close();
        };
        setTimeout(function () {
            input.focus();
        }, 50);
    }
}
