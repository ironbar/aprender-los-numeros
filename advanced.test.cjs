const { test } = require('node:test');
const assert = require('node:assert/strict');
const { numberToSpanish, makeOptions, makeTensOptions, makeDeck, initAdvancedGame } = require('./advanced.js');

test('nombres en español del 1 al 99, incluidos casos irregulares y acentos', () => {
  const cases = {1:'uno', 9:'nueve', 10:'diez', 11:'once', 15:'quince', 16:'dieciséis',
    19:'diecinueve', 20:'veinte', 21:'veintiuno', 22:'veintidós', 23:'veintitrés',
    26:'veintiséis', 29:'veintinueve', 30:'treinta', 35:'treinta y cinco',
    40:'cuarenta', 53:'cincuenta y tres', 60:'sesenta', 71:'setenta y uno',
    80:'ochenta', 90:'noventa', 99:'noventa y nueve'};
  for (const [number, word] of Object.entries(cases)) assert.equal(numberToSpanish(Number(number)), word);
  assert.equal(new Set(Array.from({length: 99}, (_, i) => numberToSpanish(i + 1))).size, 99);
  assert.throws(() => numberToSpanish(0), RangeError);
  assert.throws(() => numberToSpanish(100), RangeError);
});

test('todos los objetivos: seis opciones válidas, únicas y una sola solución', () => {
  for (let target = 1; target <= 99; target++) {
    for (let i = 0; i < 100; i++) {
      const options = makeOptions(target);
      assert.equal(options.length, 6);
      assert.equal(new Set(options).size, 6);
      assert.ok(options.includes(target));
      assert.ok(options.every(n => Number.isInteger(n) && n >= 1 && n <= 99));
      const wrong = options.filter(n => n !== target);
      if (target < 10) {
        assert.equal(options.filter(n => n < 10).length, 3);
        assert.ok(wrong.includes(target * 10));
        assert.ok(wrong.some(n => n >= 10 && n % 10 === target));
        continue;
      }
      const tens = Math.floor(target / 10);
      const units = target % 10;
      const reverse = units * 10 + tens;
      if (reverse !== target) assert.ok(wrong.includes(reverse));
      assert.ok(wrong.filter(n => Math.floor(n / 10) === tens).length >= 2);
      assert.ok(wrong.filter(n => n % 10 === units).length >= 2);
      assert.ok(wrong.every(n => n === reverse || Math.floor(n / 10) === tens || n % 10 === units));
    }
  }
});

test('las posiciones de la respuesta varían y cada vuelta incluye los 99 objetivos', () => {
  const positions = new Set(Array.from({length: 100}, () => makeOptions(35).indexOf(35)));
  assert.equal(positions.size, 6);
  let previous = null;
  for (let i = 0; i < 100; i++) {
    const deck = makeDeck(previous);
    assert.deepEqual([...deck].sort((a,b) => a-b), Array.from({length: 99}, (_, index) => index + 1));
    assert.notEqual(deck[0], previous);
    previous = deck[98];
  }
  const first = makeDeck(null, () => 0)[0];
  assert.notEqual(makeDeck(first, () => 0)[0], first);
});

function setup(supported = true, savedRate = null, blockedStorage = false, mode = 'advanced') {
  function element() {
    return {
      children: [], events: {}, dataset: {}, attributes: {}, textContent: '', hidden: false,
      addEventListener(name, callback) { this.events[name] = callback; },
      setAttribute(name, value) { this.attributes[name] = value; },
      replaceChildren(...children) { this.children = children; },
      focus() { this.focused = true; },
      click() { if (!this.disabled) this.events.click(); }
    };
  }
  const ids = ['correctCount', 'wrongCount', 'resetGame', 'listenNumber', 'listenLabel', 'nextNumber', 'speechRate', 'answerOptions', 'advancedStatus'];
  const els = Object.fromEntries(ids.map(id => [id, element()]));
  const doc = { getElementById: id => els[id], createElement: element };
  let utterance;
  let cancels = 0;
  const tones = [];
  const win = {
    AudioContext: class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      createOscillator() {
        return {
          frequency: { setValueAtTime(value) { tones.push(value); } },
          connect() {}, disconnect() {}, start() {}, stop() {},
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {}, disconnect() {},
        };
      }
    },

    addEventListener(name, callback) { this[name] = callback; },
    localStorage: {
      getItem() { if (blockedStorage) throw Error('blocked'); return savedRate; },
      setItem(key, value) { if (blockedStorage) throw Error('blocked'); savedRate = value; }
    },
    ...(supported ? {
      SpeechSynthesisUtterance: function(text) { this.text = text; },
      speechSynthesis: {
        getVoices: () => [{lang:'en-US'}, {lang:'es-MX'}, {lang:'es-ES'}],
        speak(value) { utterance = value; },
        cancel() { cancels++; },
      }
    } : {})
  };
  els.correctCount.textContent = els.wrongCount.textContent = '0';
  els.answerOptions.hidden = true;
  initAdvancedGame(doc, win, mode);
  const target = () => Array.from({length: 99}, (_, i) => i + 1).find(n => numberToSpanish(n) === utterance.text);
  const select = correct => els.answerOptions.children.find(b => (Number(b.textContent) === target()) === correct);
  return { els, target, select, utterance: () => utterance, cancels: () => cancels, savedRate: () => savedRate, tones };
}

test('reproducción en español, repetición, acierto, error y bloqueo de doble respuesta', () => {
  const app = setup();
  const e = app.els;
  e.listenNumber.click();
  const initial = app.target();
  assert.equal(e.answerOptions.children.length, 6);
  assert.ok(e.answerOptions.children.every(b => b.disabled));
  assert.equal(app.utterance().lang, 'es-ES');
  assert.equal(app.utterance().voice.lang, 'es-ES');
  app.utterance().onend();
  assert.ok(e.answerOptions.children.every(b => !b.disabled));
  const options = e.answerOptions.children;
  e.listenNumber.click();
  assert.equal(app.target(), initial);
  assert.equal(e.answerOptions.children, options);
  app.utterance().onend();
  const answer = app.select(true);
  answer.click();
  assert.equal(e.correctCount.textContent, '1');
  assert.equal(e.wrongCount.textContent, '0');
  assert.equal(answer.dataset.result, 'correct');
  answer.events.click(); // Ni siquiera un evento duplicado aumenta el marcador.
  assert.equal(e.correctCount.textContent, '1');
  assert.equal(e.nextNumber.hidden, false);
  e.nextNumber.click();
  assert.notEqual(app.target(), initial);
  app.utterance().onend();
  const targetBeforeMistake = app.target();
  const correctOption = app.select(true);
  const mistake = app.select(false);
  mistake.click();
  assert.equal(e.correctCount.textContent, '1');
  assert.equal(e.wrongCount.textContent, '1');
  assert.equal(mistake.dataset.result, 'wrong');
  assert.equal(correctOption.dataset.result, 'correct');
  assert.ok(e.advancedStatus.textContent.includes(String(targetBeforeMistake)));
  e.resetGame.click();
  assert.equal(e.correctCount.textContent, '0');
  assert.equal(e.wrongCount.textContent, '0');
  assert.equal(e.answerOptions.hidden, true);
  assert.equal(e.nextNumber.hidden, true);
});

test('fallo de síntesis: reintentar sin revelar la solución ni contar una respuesta', () => {
  const app = setup();
  const e = app.els;
  e.listenNumber.click();
  const target = app.target();
  app.utterance().onerror();
  assert.equal(e.advancedStatus.dataset.state, 'error');
  assert.ok(e.answerOptions.children.every(b => b.disabled));
  assert.equal(e.listenNumber.disabled, false);
  e.listenNumber.click();
  assert.equal(app.target(), target);
  app.utterance().onend();
  assert.ok(e.answerOptions.children.every(b => !b.disabled));
  assert.equal(e.correctCount.textContent, '0');
  assert.equal(e.wrongCount.textContent, '0');
});

test('reiniciar durante la reproducción ignora el final de una locución antigua', () => {
  const app = setup();
  const e = app.els;
  e.listenNumber.click();
  const staleEnd = app.utterance().onend;
  e.resetGame.click();
  assert.equal(app.cancels(), 1);
  staleEnd();
  assert.equal(e.answerOptions.hidden, true);
  assert.equal(e.listenNumber.disabled, false);
  e.listenNumber.click();
  app.utterance().onend();
  assert.ok(e.answerOptions.children.every(b => !b.disabled));
});

test('sin Web Speech API se muestra un aviso y es imposible iniciar una ronda', () => {
  const app = setup(false);
  assert.equal(app.els.listenNumber.disabled, true);
  assert.equal(app.els.advancedStatus.dataset.state, 'error');
  assert.equal(app.els.answerOptions.hidden, true);
});

test('velocidad inicial más lenta, ajustable, sin alterar la ronda ni el marcador', () => {
  const app = setup();
  const e = app.els;
  assert.equal(e.speechRate.value, '0.8');
  e.listenNumber.click();
  const target = app.target();
  assert.equal(app.utterance().rate, 0.8);
  e.speechRate.value = '0.6';
  e.speechRate.events.change();
  assert.equal(app.savedRate(), '0.6');
  app.utterance().onend();
  e.listenNumber.click();
  assert.equal(app.target(), target);
  assert.equal(app.utterance().rate, 0.6);
  app.utterance().onend();
  app.select(true).click();
  e.nextNumber.click();
  assert.equal(app.utterance().rate, 0.6);
  assert.equal(e.correctCount.textContent, '1');
  e.resetGame.click();
  assert.equal(e.speechRate.value, '0.6');
  assert.equal(setup(true, app.savedRate()).els.speechRate.value, '0.6');
});

test('velocidad guardada válida, inválida y almacenamiento bloqueado', () => {
  const restored = setup(true, '1.2');
  restored.els.listenNumber.click();
  assert.equal(restored.utterance().rate, 1.2);
  assert.equal(setup(true, '4').els.speechRate.value, '0.8');
  const app = setup(true, null, true);
  app.els.speechRate.value = '0.7';
  app.els.speechRate.events.change();
  app.els.listenNumber.click();
  assert.equal(app.utterance().rate, 0.7);
  assert.equal(setup(false).els.speechRate.disabled, true);
});

test('modo intermedio: solo decenas, seis respuestas únicas y confusión 60/70', () => {
  const tens = [10,20,30,40,50,60,70,80,90];
  for (const target of tens) {
    for (let i = 0; i < 100; i++) {
      const options = makeTensOptions(target);
      assert.equal(options.length, 6);
      assert.equal(new Set(options).size, 6);
      assert.ok(options.includes(target));
      assert.ok(options.every(n => tens.includes(n)));
      if (target === 60) assert.ok(options.includes(70));
      if (target === 70) assert.ok(options.includes(60));
    }
  }
  assert.throws(() => makeTensOptions(35), RangeError);
});

test('modo intermedio: recorre las nueve decenas, mantiene sonido y marcador', () => {
  const tens = [10,20,30,40,50,60,70,80,90];
  const app = setup(true, '0.7', false, 'tens');
  const e = app.els;
  e.listenNumber.click();
  let previous = null;
  for (let cycle = 0; cycle < 3; cycle++) {
    const seen = [];
    for (let i = 0; i < 9; i++) {
      assert.ok(tens.includes(app.target()));
      assert.notEqual(app.target(), previous);
      assert.equal(app.utterance().rate, 0.7);
      const options = e.answerOptions.children.map(b => Number(b.textContent));
      assert.equal(options.length, 6);
      assert.equal(new Set(options).size, 6);
      assert.ok(options.every(n => tens.includes(n)));
      assert.ok(options.includes(app.target()));
      previous = app.target();
      seen.push(previous);
      app.utterance().onend();
      app.select(i !== 0).click();
      e.nextNumber.click();
    }
    assert.deepEqual(seen.sort((a,b) => a-b), tens);
  }
  assert.equal(e.correctCount.textContent, '24');
  assert.equal(e.wrongCount.textContent, '3');
  e.resetGame.click();
  assert.ok(e.advancedStatus.textContent.includes('decena'));
  assert.equal(e.correctCount.textContent, '0');
  assert.equal(e.wrongCount.textContent, '0');
});

for (const mode of ['advanced', 'tens']) {
  test('pronuncia la opción elegida, emite el efecto y permite comparar sin puntuar (' + mode + ')', () => {
    const app = setup(true, '0.7', false, mode);
    const e = app.els;
    e.listenNumber.click();
    const target = app.target();
    const buttons = e.answerOptions.children;
    assert.ok(buttons.every(b => b.dataset.listenable === undefined));
    app.utterance().onend();
    const mistake = app.select(false);
    const chosen = Number(mistake.textContent);
    mistake.click();
    assert.equal(app.utterance().text, numberToSpanish(chosen));
    assert.equal(app.utterance().rate, 0.7);
    assert.deepEqual(app.tones, []); // Primero se oye el número.
    assert.equal(e.wrongCount.textContent, '1');
    assert.ok(buttons.every(b => b.dataset.listenable === 'true'));
    assert.ok(buttons.every(b => b.disabled)); // No se solapan locuciones.
    app.utterance().onend();
    assert.deepEqual(app.tones, [392, 261.63]);
    assert.ok(buttons.every(b => !b.disabled));
    for (const button of buttons) {
      button.click();
      assert.equal(app.utterance().text, numberToSpanish(Number(button.textContent)));
      app.utterance().onend();
      assert.equal(e.correctCount.textContent, '0');
      assert.equal(e.wrongCount.textContent, '1');
      assert.deepEqual(app.tones, [392, 261.63]);
    }
    assert.equal(buttons.find(b => Number(b.textContent) === target).dataset.result, 'correct');
    assert.equal(mistake.dataset.result, 'wrong');
    e.nextNumber.click();
    assert.ok(e.answerOptions.children.every(b => b.dataset.listenable === undefined));
    app.utterance().onend();
    app.select(true).click();
    app.utterance().onend();
    assert.deepEqual(app.tones, [392, 261.63, 523.25, 659.25, 783.99]);
    assert.equal(e.correctCount.textContent, '1');
    assert.equal(e.wrongCount.textContent, '1');
  });
}

test('al avanzar durante la pronunciación de la respuesta no suena el efecto de la ronda anterior', () => {
  const app = setup();
  const e = app.els;
  e.listenNumber.click();
  app.utterance().onend();
  app.select(true).click();
  const staleSpeechEnd = app.utterance().onend;
  e.nextNumber.click();
  staleSpeechEnd();
  assert.deepEqual(app.tones, []);
  app.utterance().onend();
  assert.ok(e.answerOptions.children.every(b => !b.disabled && b.dataset.listenable === undefined));
  assert.equal(e.correctCount.textContent, '1');
});
