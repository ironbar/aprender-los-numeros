(function () {
  'use strict';

  const defaultSpeechRate = 0.8;
  const speechRates = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2];
  const speechRateKey = 'aprender-los-numeros.speech-rate.v1';

  const targets = Array.from({ length: 99 }, (_, index) => index + 1);
  const tensTargets = targets.filter(number => number % 10 === 0);
  const smallNames = [
    'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
    'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis',
    'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós',
    'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete',
    'veintiocho', 'veintinueve',
  ];
  const tensNames = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];

  function numberToSpanish(number) {
    if (!Number.isInteger(number) || number < 1 || number > 99) throw new RangeError('Número fuera del intervalo 1–99');
    if (number < 30) return smallNames[number];
    const tens = Math.floor(number / 10);
    const units = number % 10;
    return tensNames[tens] + (units ? ' y ' + smallNames[units] : '');
  }

  function shuffle(values, random = Math.random) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function makeDeck(previous, random = Math.random, pool = targets) {
    const deck = shuffle(pool, random);
    // Cada vuelta contiene todos los números del modo; evita repetir al cambiar de vuelta.
    if (deck[0] === previous) [deck[0], deck[1]] = [deck[1], deck[0]];
    return deck;
  }

  function makeOptions(target, random = Math.random) {
    if (!Number.isInteger(target) || target < 1 || target > 99) throw new RangeError('Número fuera del intervalo 1–99');
    const chosen = new Set([target]);
    const take = (pool, count) => {
      for (const candidate of shuffle(pool.filter(n => !chosen.has(n)), random).slice(0, count)) {
        chosen.add(candidate);
      }
    };

    if (target < 10) {
      // Evita que la respuesta sea la única cifra de la pantalla.
      // Mezcla otras cifras con números que empiezan o acaban igual.
      take(targets.filter(n => n < 10), 2);
      chosen.add(target * 10);
      take(targets.filter(n => n >= 10 && Math.floor(n / 10) === target), 1);
      take(targets.filter(n => n >= 10 && n % 10 === target), 1);
    } else {
      const tens = Math.floor(target / 10);
      const units = target % 10;
      const reverse = units * 10 + tens;
      if (reverse !== target) chosen.add(reverse); // 30 → 3 también es una confusión plausible.
      const sameTens = targets.filter(n => n >= 10 && Math.floor(n / 10) === tens);
      const sameUnits = targets.filter(n => n >= 10 && n % 10 === units);
      // Distractores de ambos grupos, nunca solo de uno. En 11, 22, etc.
      // sobran cinco huecos en vez de cuatro: reparte el extra al azar.
      take(sameTens, 2);
      take(sameUnits, 2);
      if (chosen.size < 6) take([...sameTens, ...sameUnits], 1);
    }
    return shuffle([...chosen], random);
  }

  function makeTensOptions(target, random = Math.random) {
    if (!tensTargets.includes(target)) throw new RangeError('Se esperaba una decena del 10 al 90');
    const chosen = [target];
    // «Sesenta» y «setenta» son especialmente fáciles de confundir al escucharlas.
    if (target === 60) chosen.push(70);
    if (target === 70) chosen.push(60);
    const remaining = shuffle(tensTargets.filter(n => !chosen.includes(n)), random);
    return shuffle([...chosen, ...remaining.slice(0, 6 - chosen.length)], random);
  }

  // Efectos breves y distintos, generados localmente sin archivos ni servicios de audio.
  function createFeedbackSound(win) {
    let context = null;
    const activeNotes = new Set();

    function prepare() {
      const AudioContext = win.AudioContext || win.webkitAudioContext;
      if (!AudioContext) return;
      try {
        if (!context) context = new AudioContext();
        // La activación debe ocurrir durante el clic, antes de esperar a la voz.
        if (context.state === 'suspended') context.resume().catch(() => {});
      } catch { /* La corrección visual y la voz siguen funcionando. */ }
    }

    function stop() {
      for (const note of activeNotes) {
        try { note.oscillator.stop(); } catch { /* Ya había terminado. */ }
        note.oscillator.disconnect();
        note.gain.disconnect();
      }
      activeNotes.clear();
    }

    function play(correct) {
      if (!context || context.state !== 'running') return;
      stop();
      // Tres notas ascendentes de acierto y dos descendentes, suaves, de error.
      const frequencies = correct ? [523.25, 659.25, 783.99] : [392, 261.63];
      const start = context.currentTime + 0.015;
      try {
        frequencies.forEach((frequency, index) => {
          const noteStart = start + index * 0.115;
          const noteEnd = noteStart + 0.17;
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const note = { oscillator, gain };
          oscillator.type = 'triangle';
          oscillator.frequency.setValueAtTime(frequency, noteStart);
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.exponentialRampToValueAtTime(0.09, noteStart + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
          oscillator.connect(gain);
          gain.connect(context.destination);
          activeNotes.add(note);
          oscillator.onended = () => {
            if (activeNotes.delete(note)) {
              oscillator.disconnect();
              gain.disconnect();
            }
          };
          oscillator.start(noteStart);
          oscillator.stop(noteEnd);
        });
      } catch { stop(); }
    }

    return { prepare, play, stop };
  }

  function initAdvancedGame(doc, win, mode = 'advanced') {
    const tensMode = mode === 'tens';
    const pool = tensMode ? tensTargets : targets;
    const generateOptions = tensMode ? makeTensOptions : makeOptions;
    const initialPrompt = tensMode
      ? 'Escucha la decena y elige una de las seis opciones.'
      : 'Escucha el número y elige una de las seis opciones.';
    const el = id => doc.getElementById(id);
    const correctCount = el('correctCount');
    const wrongCount = el('wrongCount');
    const resetButton = el('resetGame');
    const listenButton = el('listenNumber');
    const listenLabel = el('listenLabel');
    const nextButton = el('nextNumber');
    const rateSelect = el('speechRate');
    const optionsContainer = el('answerOptions');
    const status = el('advancedStatus');
    const supported = Boolean(win.speechSynthesis && win.SpeechSynthesisUtterance);
    const synthesis = supported ? win.speechSynthesis : null;
    const feedbackSound = createFeedbackSound(win);

    let speechRate = defaultSpeechRate;
    try {
      const storedRate = Number(win.localStorage.getItem(speechRateKey));
      if (speechRates.includes(storedRate)) speechRate = storedRate;
    } catch { /* El juego funciona también sin almacenamiento. */ }
    rateSelect.value = String(speechRate);
    rateSelect.disabled = !supported;
    rateSelect.addEventListener('change', () => {
      const rate = Number(rateSelect.value);
      if (!speechRates.includes(rate)) {
        rateSelect.value = String(speechRate);
        return;
      }
      speechRate = rate;
      try { win.localStorage.setItem(speechRateKey, String(speechRate)); } catch { /* Opcional. */ }
    });

    let target = null;
    let deck = [];
    let options = [];
    let correct = 0;
    let wrong = 0;
    let answered = false;
    let answerWasCorrect = false;
    let heard = false;
    let activeSpeech = null;

    function setStatus(message, state = '') {
      status.textContent = message;
      status.dataset.state = state;
    }

    function updateControls() {
      listenButton.disabled = !supported || Boolean(activeSpeech);
      listenButton.dataset.answered = String(answered);
      listenLabel.textContent = activeSpeech ? 'Escuchando…' : (target === null || !heard ? 'Escuchar número' : 'Volver a escuchar');
      nextButton.hidden = !answered;
      resetButton.disabled = target === null;
      // Tras contestar, las mismas tarjetas pasan a ser botones de escucha.
      options.forEach(button => { button.disabled = !heard || Boolean(activeSpeech); });
    }

    function updateScore() {
      correctCount.textContent = String(correct);
      wrongCount.textContent = String(wrong);
    }

    function cancelSpeech() {
      feedbackSound.stop();
      if (!activeSpeech) return;
      const previous = activeSpeech;
      activeSpeech = null;
      previous.onend = previous.onerror = null;
      synthesis.cancel();
    }

    function playNumber(number = target, focusOptions = false, feedback = null, reviewButton = null) {
      if (!supported || number === null || activeSpeech) return;
      feedbackSound.stop();
      const utterance = new win.SpeechSynthesisUtterance(numberToSpanish(number));
      utterance.lang = 'es-ES';
      utterance.rate = speechRate;
      const voices = synthesis.getVoices();
      const spanishVoice = voices.find(voice => voice.lang.toLowerCase() === 'es-es')
        || voices.find(voice => voice.lang.toLowerCase().startsWith('es'));
      if (spanishVoice) utterance.voice = spanishVoice;
      activeSpeech = utterance;
      updateControls();

      function finish(success) {
        if (activeSpeech !== utterance) return;
        activeSpeech = null;
        if (success) {
          heard = true;
          if (!answered) setStatus(tensMode ? 'Elige la decena que has escuchado.' : 'Elige el número que has escuchado.');
          else showAnswerFeedback();
        } else {
          setStatus('No se ha podido reproducir el audio. Vuelve a intentarlo.', 'error');
        }
        updateControls();
        // Solo una respuesta nueva emite el efecto, después de pronunciarla.
        // Las escuchas posteriores sirven para practicar sin puntuar.
        if (feedback !== null) feedbackSound.play(feedback);
        if (success && focusOptions && !answered) options[0].focus({ preventScroll: true });
        else if (reviewButton && (doc.activeElement === doc.body || doc.activeElement === reviewButton)) {
          reviewButton.focus({ preventScroll: true });
        } else if (!success || !answered) listenButton.focus({ preventScroll: true });
      }
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      if (!answered) setStatus('Escucha con atención.');
      try {
        synthesis.speak(utterance);
      } catch {
        finish(false);
      }
    }

    function showAnswerFeedback() {
      if (answerWasCorrect) setStatus('¡Muy bien! Pulsa los altavoces para practicar.', 'correct');
      else setStatus('El número era el ' + target + '. Escucha las opciones para comparar.', 'wrong');
    }

    function choose(number) {
      if (!heard || answered || activeSpeech) return;
      answered = true;
      answerWasCorrect = number === target;
      if (answerWasCorrect) correct++;
      else wrong++;
      showAnswerFeedback();
      options.forEach(button => {
        const value = Number(button.textContent);
        button.dataset.listenable = 'true';
        let description = '';
        if (value === target) {
          button.dataset.result = 'correct';
          description = ', respuesta correcta';
        } else if (value === number) {
          button.dataset.result = 'wrong';
          description = ', respuesta incorrecta';
        }
        button.setAttribute('aria-label', 'Escuchar ' + value + description);
      });
      updateScore();
      feedbackSound.prepare();
      playNumber(number, false, answerWasCorrect);
      updateControls();
      nextButton.focus({ preventScroll: true });
    }

    function startRound() {
      if (!supported) return;
      cancelSpeech();
      if (!deck.length) deck = makeDeck(target, Math.random, pool);
      target = deck.shift();
      answered = false;
      heard = false;
      options = generateOptions(target).map(number => {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'answer-option';
        button.textContent = String(number);
        button.addEventListener('click', () => {
          if (answered) playNumber(number, false, null, button);
          else choose(number);
        });
        return button;
      });
      optionsContainer.replaceChildren(...options);
      optionsContainer.hidden = false;
      playNumber(target, true);
    }

    function resetGame() {
      cancelSpeech();
      target = null;
      deck = [];
      options = [];
      correct = wrong = 0;
      answered = heard = false;
      optionsContainer.replaceChildren();
      optionsContainer.hidden = true;
      setStatus(initialPrompt);
      updateScore();
      updateControls();
      listenButton.focus({ preventScroll: true });
    }

    listenButton.addEventListener('click', () => {
      if (target === null) startRound();
      else playNumber();
    });
    nextButton.addEventListener('click', () => {
      if (answered) startRound();
    });
    resetButton.addEventListener('click', resetGame);
    win.addEventListener('pagehide', () => {
      cancelSpeech();
      updateControls();
      if (target !== null && !heard) setStatus('Pulsa Escuchar número para volver a intentar.');
    });

    if (!supported) setStatus('Este navegador no permite leer en voz alta. Prueba con otro navegador.', 'error');
    updateControls();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { numberToSpanish, makeOptions, makeTensOptions, makeDeck, initAdvancedGame };
  } else {
    initAdvancedGame(document, window, document.body.dataset.mode);
  }
})();
