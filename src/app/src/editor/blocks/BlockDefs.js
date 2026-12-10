///////////////////////////////////////////////
//  BlockDefs
//  Definitions for the Scratch-style (PlusPlus) blocks.
//
//  Spec format (plain object):
//    op     - blocktype name (opcode)
//    kind   - 'hat' | 'cmd' | 'cap' | 'cshape' | 'cshape2' | 'rep' | 'bool'
//    color  - base fill color
//    label  - text label with '%' placeholders for args (in order)
//    args   - list of slot definitions:
//             {t: 'num'|'text'|'menu'|'bool', v: default, w: width, choices: [...] | 'sprites' | ...}
//    desc   - help text
///////////////////////////////////////////////

let COLORS = {
    events: '#FFEA00',
    motion: '#43D3FF',
    looks: '#FF61F8',
    sound: '#8BEA28',
    control: '#FFAE1F',
    end: '#FF0000',
    sensing: '#5CB1D6',
    operators: '#59C059',
    variables: '#FF8C1A'
};

// Dynamic menu choice lists (resolved when the menu opens)
export const DYNAMIC_CHOICES = {
    sprites: 'sprites',
    vars: 'vars',
    keys: 'keys',
    pages: 'pages',
    msgs: 'msgs'
};

export const KEYS_LIST = ['space', 'up arrow', 'down arrow', 'left arrow', 'right arrow',
    'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
    'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'any'];

export const MSGS_LIST = ['Orange', 'Red', 'Yellow', 'Green', 'Blue', 'Purple'];

function def (op, kind, color, label, args, desc) {
    return {
        op: op,
        kind: kind,
        color: color,
        label: label,
        args: args || [],
        desc: desc
    };
}

function num (v, w) {
    return {t: 'num', v: v, w: w || 52};
}

function text (v, w) {
    return {t: 'text', v: v, w: w || 80};
}

function menu (choices, v, w) {
    return {
t: 'menu', v: v, w: w || 88, choices: choices
};
}

function boolslot () {
    return {t: 'bool', v: '', w: 66};
}

export default class BlockDefs {
    static get colors () {
        return COLORS;
    }

    static get table () {
        return {
            ///////////////////////////
            // Events
            ///////////////////////////
            'onkey': def(
'onkey', 'hat', COLORS.events, 'when % pressed',
                [menu(KEYS_LIST, 'space', 92)],
                'Starts the script when the chosen key is pressed.'
),
            'onpageswitch': def(
'onpageswitch', 'hat', COLORS.events, 'when backdrop switches to %',
                [menu('pages', '1', 92)],
                'Starts the script when the stage switches to the chosen page.'
),
            'broadcastnw': def(
'broadcastnw', 'cmd', COLORS.events, 'broadcast %',
                [menu(MSGS_LIST, 'Orange', 92)],
                'Sends a message to start other message scripts.'
),

            ///////////////////////////
            // Motion
            ///////////////////////////
            'movesteps': def(
'movesteps', 'cmd', COLORS.motion, 'move % steps',
                [num(10)],
                'Moves the character the number of steps in the direction it is pointing.'
),
            'turncw': def(
'turncw', 'cmd', COLORS.motion, 'turn right % degrees',
                [num(15)],
                'Turns the character clockwise by the given number of degrees.'
),
            'turnccw': def(
'turnccw', 'cmd', COLORS.motion, 'turn left % degrees',
                [num(15)],
                'Turns the character counter-clockwise by the given number of degrees.'
),
            'pointdir': def(
'pointdir', 'cmd', COLORS.motion, 'point in direction %',
                [num(90)],
                'Points the character in the given direction (90 is right, 0 is up).'
),
            'pointtowards': def(
'pointtowards', 'cmd', COLORS.motion, 'point towards %',
                [menu(['mouse-pointer', 'sprites'], 'mouse-pointer', 110)],
                'Turns the character to face the mouse pointer or another character.'
),
            'gotoxy': def(
'gotoxy', 'cmd', COLORS.motion, 'go to x: % y: %',
                [num(0), num(0)],
                'Puts the character at the given position on the stage.'
),
            'glidexy': def(
'glidexy', 'cmd', COLORS.motion, 'glide % secs to x: % y: %',
                [num(1), num(0), num(0)],
                'Glides the character smoothly to the given position.'
),
            'goto': def(
'goto', 'cmd', COLORS.motion, 'go to %',
                [menu(['random position', 'center', 'mouse-pointer', 'sprites'], 'random position', 118)],
                'Puts the character at a random position, the center, the mouse, or another character.'
),
            'changex': def(
'changex', 'cmd', COLORS.motion, 'change x by %',
                [num(10)],
                'Changes the horizontal position of the character.'
),
            'setx': def(
'setx', 'cmd', COLORS.motion, 'set x to %',
                [num(0)],
                'Sets the horizontal position of the character.'
),
            'changey': def(
'changey', 'cmd', COLORS.motion, 'change y by %',
                [num(10)],
                'Changes the vertical position of the character.'
),
            'sety': def(
'sety', 'cmd', COLORS.motion, 'set y to %',
                [num(0)],
                'Sets the vertical position of the character.'
),
            'bounce': def(
'bounce', 'cmd', COLORS.motion, 'if on edge, bounce',
                [],
                'Bounces the character back if it touches the edge of the stage.'
),
            'setrotstyle': def(
'setrotstyle', 'cmd', COLORS.motion, 'set rotation style %',
                [menu(['all around', 'left-right', 'don\'t rotate'], 'all around', 108)],
                'Sets how the character turns: spin, flip left-right, or stay still.'
),

            ///////////////////////////
            // Looks
            ///////////////////////////
            'sayfor': def(
'sayfor', 'cmd', COLORS.looks, 'say % for % seconds',
                [text('Hi!', 76), num(2)],
                'Shows a speech balloon for the given number of seconds.'
),
            'think': def(
'think', 'cmd', COLORS.looks, 'think %',
                [text('Hmm...', 84)],
                'Shows a thought balloon with the text.'
),
            'thinkfor': def(
'thinkfor', 'cmd', COLORS.looks, 'think % for % seconds',
                [text('Hmm...', 76), num(2)],
                'Shows a thought balloon for the given number of seconds.'
),
            'changesize': def(
'changesize', 'cmd', COLORS.looks, 'change size by %',
                [num(10)],
                'Changes the size of the character by the given amount.'
),
            'setsize': def(
'setsize', 'cmd', COLORS.looks, 'set size to % %%',
                [num(100)],
                'Sets the size of the character (100 is normal size).'
),
            'seteffect': def(
'seteffect', 'cmd', COLORS.looks, 'set % effect to %',
                [menu(['ghost', 'brightness', 'color'], 'ghost', 92), num(50)],
                'Sets a graphic effect on the character.'
),
            'changeeffect': def(
'changeeffect', 'cmd', COLORS.looks, 'change % effect by %',
                [menu(['ghost', 'brightness', 'color'], 'ghost', 92), num(25)],
                'Changes a graphic effect on the character.'
),
            'cleareffects': def(
'cleareffects', 'cmd', COLORS.looks, 'clear graphic effects',
                [],
                'Removes all graphic effects from the character.'
),
            'gotofront': def(
'gotofront', 'cmd', COLORS.looks, 'go to front layer',
                [],
                'Puts the character in front of everything else.'
),
            'goback': def(
'goback', 'cmd', COLORS.looks, 'go back % layers',
                [num(1)],
                'Moves the character behind other characters.'
),
            'nextbackdrop': def(
'nextbackdrop', 'cmd', COLORS.looks, 'next backdrop',
                [],
                'Switches the stage to the next page.'
),

            ///////////////////////////
            // Sound
            ///////////////////////////
            'startsnd': def(
'startsnd', 'cmd', COLORS.sound, 'start sound %',
                [menu('sounds', 'pop', 92)],
                'Starts playing a sound without waiting.'
),
            'stopallsnd': def(
'stopallsnd', 'cmd', COLORS.sound, 'stop all sounds',
                [],
                'Stops all sounds that are playing.'
),
            'changevol': def(
'changevol', 'cmd', COLORS.sound, 'change volume by %',
                [num(-10)],
                'Changes how loud sounds play.'
),
            'setvol': def(
'setvol', 'cmd', COLORS.sound, 'set volume to % %%',
                [num(100)],
                'Sets how loud sounds play.'
),

            ///////////////////////////
            // Control
            ///////////////////////////
            'if': def(
'if', 'cshape', COLORS.control, 'if % then',
                [boolslot()],
                'Runs the blocks inside if the condition is true.'
),
            'ifelse': def(
'ifelse', 'cshape2', COLORS.control, 'if % then',
                [boolslot()],
                'Runs the first set of blocks if true, otherwise the second set.'
),
            'waituntil': def(
'waituntil', 'cmd', COLORS.control, 'wait until %',
                [boolslot()],
                'Waits until the condition becomes true.'
),
            'repeatuntil': def(
'repeatuntil', 'cshape', COLORS.control, 'repeat until %',
                [boolslot()],
                'Repeats the blocks inside until the condition becomes true.'
),
            'stopblock': def(
'stopblock', 'cap', COLORS.control, 'stop %',
                [menu(['all', 'this script', 'other scripts in sprite'], 'all', 118)],
                'Stops everything, this script, or the other scripts of this character.'
),

            ///////////////////////////
            // Sensing
            ///////////////////////////
            'touching': def(
'touching', 'bool', COLORS.sensing, 'touching % ?',
                [menu(['mouse-pointer', 'edge', 'sprites'], 'mouse-pointer', 110)],
                'Reports whether the character is touching the mouse, the edge, or another character.'
),
            'distanceto': def(
'distanceto', 'rep', COLORS.sensing, 'distance to %',
                [menu(['mouse-pointer', 'sprites'], 'mouse-pointer', 110)],
                'Reports the distance to the mouse pointer or another character.'
),
            'keypressed': def(
'keypressed', 'bool', COLORS.sensing, 'key % pressed ?',
                [menu(KEYS_LIST, 'space', 92)],
                'Reports whether the chosen key is being held down.'
),
            'mousedown': def(
'mousedown', 'bool', COLORS.sensing, 'mouse down?', [],
                'Reports whether the mouse button is being held down.'
),
            'mousex': def(
'mousex', 'rep', COLORS.sensing, 'mouse x', [],
                'Reports the horizontal position of the mouse pointer.'
),
            'mousey': def(
'mousey', 'rep', COLORS.sensing, 'mouse y', [],
                'Reports the vertical position of the mouse pointer.'
),
            'askwait': def(
'askwait', 'cmd', COLORS.sensing, 'ask % and wait',
                [text('What\'s your name?', 120)],
                'Asks a question and waits for the answer.'
),
            'answer': def(
'answer', 'rep', COLORS.sensing, 'answer', [],
                'Reports the answer to the last question asked.'
),
            'timer': def(
'timer', 'rep', COLORS.sensing, 'timer', [],
                'Reports how many seconds have passed since the timer was reset.'
),
            'resettimer': def(
'resettimer', 'cmd', COLORS.sensing, 'reset timer', [],
                'Sets the timer back to zero.'
),
            'current': def(
'current', 'rep', COLORS.sensing, 'current %',
                [menu(['year', 'month', 'date', 'day of week', 'hour', 'minute', 'second'], 'year', 100)],
                'Reports the current date or time.'
),

            ///////////////////////////
            // Operators
            ///////////////////////////
            'add': def(
'add', 'rep', COLORS.operators, '% + %', [num(''), num('')],
                'Adds two numbers.'
),
            'sub': def(
'sub', 'rep', COLORS.operators, '% - %', [num(''), num('')],
                'Subtracts two numbers.'
),
            'mul': def(
'mul', 'rep', COLORS.operators, '% * %', [num(''), num('')],
                'Multiplies two numbers.'
),
            'div': def(
'div', 'rep', COLORS.operators, '% / %', [num(''), num('')],
                'Divides two numbers.'
),
            'mod': def(
'mod', 'rep', COLORS.operators, '% mod %', [num(''), num('')],
                'Reports the remainder of dividing two numbers.'
),
            'round': def(
'round', 'rep', COLORS.operators, 'round %', [num('')],
                'Rounds a number to the nearest whole number.'
),
            'random': def(
'random', 'rep', COLORS.operators, 'pick random % to %',
                [num(1), num(10)],
                'Reports a random number between the two numbers.'
),
            'lt': def(
'lt', 'bool', COLORS.operators, '% < %', [{t: 'num', v: '', w: 52}, {t: 'num', v: '', w: 52}],
                'Reports whether the first value is less than the second.'
),
            'eq': def(
'eq', 'bool', COLORS.operators, '% = %', [{t: 'num', v: '', w: 52}, {t: 'num', v: '', w: 52}],
                'Reports whether the two values are the same.'
),
            'gt': def(
'gt', 'bool', COLORS.operators, '% > %', [{t: 'num', v: '', w: 52}, {t: 'num', v: '', w: 52}],
                'Reports whether the first value is greater than the second.'
),
            'and': def(
'and', 'bool', COLORS.operators, '% and %', [boolslot(), boolslot()],
                'Reports true when both conditions are true.'
),
            'or': def(
'or', 'bool', COLORS.operators, '% or %', [boolslot(), boolslot()],
                'Reports true when either condition is true.'
),
            'not': def(
'not', 'bool', COLORS.operators, 'not %', [boolslot()],
                'Reports the opposite of a condition.'
),
            'join': def(
'join', 'rep', COLORS.operators, 'join % %',
                [text('apple ', 66), text('banana', 66)],
                'Joins two pieces of text together.'
),
            'letterof': def(
'letterof', 'rep', COLORS.operators, 'letter % of %',
                [num(1, 40), text('world', 66)],
                'Reports the letter at the given position of the text.'
),
            'lengthof': def(
'lengthof', 'rep', COLORS.operators, 'length of %',
                [text('world', 72)],
                'Reports how many letters the text has.'
),

            ///////////////////////////
            // Variables
            ///////////////////////////
            'setvar': def(
'setvar', 'cmd', COLORS.variables, 'set % to %',
                [menu('vars', 'my variable', 100), num(0)],
                'Sets the variable to the given value.'
),
            'changevar': def(
'changevar', 'cmd', COLORS.variables, 'change % by %',
                [menu('vars', 'my variable', 100), num(1)],
                'Changes the variable by the given amount.'
),
            'showvar': def(
'showvar', 'cmd', COLORS.variables, 'show variable %',
                [menu('vars', 'my variable', 100)],
                'Shows the variable on the stage.'
),
            'hidevar': def(
'hidevar', 'cmd', COLORS.variables, 'hide variable %',
                [menu('vars', 'my variable', 100)],
                'Hides the variable on the stage.'
),
            'varreporter': def(
'varreporter', 'rep', COLORS.variables, '%',
                [menu('vars', 'my variable', 100)],
                'Reports the value of the variable.'
)
        };
    }

    static isDef (spec) {
        return !!spec && !Array.isArray(spec);
    }

    static kindOf (op) {
        var d = BlockDefs.table[op];
        return d ? d.kind : null;
    }
}
