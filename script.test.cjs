const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

// Un DOM mínimo para ejercitar los eventos reales de la aplicación sin dependencias.
function setup(saved = null, blockedStorage = false) {
  const makeElement = () => ({
    children: [], listeners: {}, attributes: {}, style: {}, hidden: true,
    append(...children) { this.children.push(...children); },
    addEventListener(name, handler) { this.listeners[name] = handler; },
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelectorAll() { return this.children.map((child) => child.children[0]); },
    focus() {}, closest() { return null; },
  });
  const elements = Object.fromEntries(['numberButton', 'number', 'menuButton', 'numberMenu',
    'numberOptions', 'allButton', 'closeButton', 'selectionNote'].map((id) => [id, makeElement()]));
  const document = { querySelector: (selector) => elements[selector.slice(1)],
    createElement: makeElement, addEventListener(name, handler) { this[name] = handler; } };
  let stored = saved;
  const context = vm.createContext({ document, localStorage: {
    getItem() { if (blockedStorage) throw Error('blocked'); return stored; },
    setItem(key, value) { if (blockedStorage) throw Error('blocked'); stored = value; },
  } });
  vm.runInContext(readFileSync(`${__dirname}/script.js`, 'utf8'), context);
  const click = (id) => elements[id].listeners.click();
  const toggle = (number, checked) => {
    const input = elements.numberOptions.children[number].children[0];
    input.checked = checked;
    input.listeners.change();
    return input;
  };
  return { elements, document, click, toggle, value: () => Number(elements.number.textContent), stored: () => stored };
}

test('solo 0–9; la cola excluye el actual y no repite números entre rellenos', () => {
  const app = setup();
  assert.equal(app.elements.numberOptions.children.length, 10);
  for (let round = 0; round < 100; round++) {
    const previous = app.value();
    assert.ok(previous >= 0 && previous <= 9);
    const batch = [];
    for (let i = 0; i < 9; i++) {
      const oldFont = app.elements.number.style.fontFamily;
      app.click('numberButton');
      batch.push(app.value());
      assert.notEqual(app.elements.number.style.fontFamily, oldFont);
    }
    assert.equal(new Set(batch).size, 9);
    assert.ok(!batch.includes(previous));
  }
});

test('selección de dos, mínimo protegido, persistencia y activar todos', () => {
  const app = setup(JSON.stringify([2, 7]));
  for (let i = 0; i < 100; i++) {
    const previous = app.value();
    app.click('numberButton');
    assert.equal(app.value(), previous === 2 ? 7 : 2);
  }
  assert.equal(app.toggle(2, false).checked, true);
  app.toggle(5, true);
  app.toggle(2, false);
  assert.deepEqual(JSON.parse(app.stored()), [5, 7]);
  for (let i = 0; i < 20; i++) {
    app.click('numberButton');
    assert.ok([5, 7].includes(app.value()));
  }
  app.click('allButton');
  assert.equal(JSON.parse(app.stored()).length, 10);
});

test('al excluir el número visible se muestra uno permitido inmediatamente', () => {
  const app = setup();
  const previous = app.value();
  app.toggle(previous, false);
  assert.notEqual(app.value(), previous);
});

test('abrir, ajustar y cerrar el menú no avanza el número', () => {
  const app = setup();
  const previous = app.value();
  app.click('menuButton');
  assert.equal(app.elements.numberMenu.hidden, false);
  app.click('numberButton');
  assert.equal(app.elements.numberMenu.hidden, true);
  assert.equal(app.value(), previous);
  app.click('menuButton');
  app.document.keydown({ key: 'Escape' });
  assert.equal(app.elements.menuButton.attributes['aria-expanded'], 'false');
});

test('teclado: avanzar sin activar mientras se configura ni con tecla mantenida', () => {
  const app = setup();
  const event = { key: ' ', target: { closest: () => null }, preventDefault() {} };
  const previous = app.value();
  app.document.keydown(event);
  assert.notEqual(app.value(), previous);
  const next = app.value();
  app.document.keydown({ ...event, repeat: true });
  assert.equal(app.value(), next);
  app.click('menuButton');
  app.document.keydown(event);
  assert.equal(app.value(), next);
});

test('preferencias corruptas o almacenamiento bloqueado no impiden usar la web', () => {
  for (const saved of ['{broken', '[99,100]', '[3,3]', 'null', '"text"']) {
    assert.equal(setup(saved).elements.allButton.disabled, true);
  }
  const app = setup(null, true);
  app.toggle(0, false);
  app.click('numberButton');
  assert.ok(app.value() >= 1 && app.value() <= 9);
});
