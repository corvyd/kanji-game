(function(){
  // ---- Kanji set: character + reading + English meaning ----
  const KANJI = [
    { kanji: '火', romaji: 'hi',     meaning: 'Fire' },
    { kanji: '水', romaji: 'mizu',   meaning: 'Water' },
    { kanji: '木', romaji: 'ki',     meaning: 'Tree' },
    { kanji: '金', romaji: 'kin',    meaning: 'Gold' },
    { kanji: '土', romaji: 'tsuchi', meaning: 'Earth' },
    { kanji: '山', romaji: 'yama',   meaning: 'Mountain' },
    { kanji: '川', romaji: 'kawa',   meaning: 'River' },
    { kanji: '雨', romaji: 'ame',    meaning: 'Rain' }
  ];

  const grid = document.getElementById('grid');
  const movesEl = document.getElementById('moves');
  const timerEl = document.getElementById('timer');
  const foundEl = document.getElementById('found');
  const bestEl = document.getElementById('best');
  const winOverlay = document.getElementById('winOverlay');
  const winStats = document.getElementById('winStats');

  let state = {};

  function loadBest(){
    const m = window.__kanjiBestMoves ?? null;
    bestEl.textContent = m ? m + ' mv' : '—';
  }

  function saveBest(moves){
    const currentBest = window.__kanjiBestMoves;
    if (!currentBest || moves < currentBest) {
      window.__kanjiBestMoves = moves;
    }
  }

  function shuffle(arr){
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function formatTime(sec){
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  // Each kanji entry becomes TWO cards: a "kanji" card and a "meaning" card.
  // They share the same id but carry different content, so a correct match
  // always pairs a character with its meaning (never two of the same type).
  function buildDeck(){
    const cards = [];
    KANJI.forEach((entry, i) => {
      cards.push({ id: i, type: 'kanji', ...entry });
      cards.push({ id: i, type: 'meaning', ...entry });
    });
    return shuffle(cards);
  }

  function startTimer(){
    stopTimer();
    state.startTime = Date.now();
    state.timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      timerEl.textContent = formatTime(elapsed);
    }, 1000);
  }

  function stopTimer(){
    if (state.timerInterval) clearInterval(state.timerInterval);
  }

  function init(){
    stopTimer();
    const deck = buildDeck();
    state = {
      deck,
      flipped: [],
      matchedCount: 0,
      moves: 0,
      lock: false,
      startTime: null,
      timerInterval: null
    };
    movesEl.textContent = '0';
    timerEl.textContent = '0:00';
    foundEl.textContent = '0';
    winOverlay.classList.remove('show');
    loadBest();
    render();
  }

  function render(){
    grid.innerHTML = '';
    state.deck.forEach((card, index) => {
      const el = document.createElement('div');
      el.className = 'card';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Card, face down');
      el.dataset.index = index;

      const frontInner = card.type === 'kanji'
        ? `<div class="card-kanji">${card.kanji}</div>
           <div class="card-romaji">${card.romaji}</div>`
        : `<div class="card-meaning">${card.meaning}</div>
           <div class="card-romaji">${card.romaji}</div>`;

      el.innerHTML = `
        <div class="card-face card-back"></div>
        <div class="card-face card-front">
          <span class="specimen-number">No. ${String(card.id + 1).padStart(2, '0')}</span>
          <span class="card-tag">${card.type === 'kanji' ? '字' : 'EN'}</span>
          ${frontInner}
          <div class="stamp"><span class="stamp-ring"></span></div>
        </div>
      `;

      el.addEventListener('click', () => handleFlip(index, el));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleFlip(index, el);
        }
      });

      grid.appendChild(el);
    });
  }

  function handleFlip(index, el){
    if (state.lock) return;
    if (el.classList.contains('flipped') || el.classList.contains('matched')) return;
    if (state.flipped.length === 2) return;

    if (!state.startTime) startTimer();

    el.classList.add('flipped');
    state.flipped.push({ index, el });

    if (state.flipped.length === 2) {
      state.moves++;
      movesEl.textContent = state.moves;
      checkMatch();
    }
  }

  function checkMatch(){
    state.lock = true;
    const [a, b] = state.flipped;
    const cardA = state.deck[a.index];
    const cardB = state.deck[b.index];

    // A correct match is same id + different type (kanji <-> meaning).
    const isMatch = cardA.id === cardB.id && cardA.type !== cardB.type;

    if (isMatch) {
      setTimeout(() => {
        a.el.classList.add('matched');
        b.el.classList.add('matched');
        a.el.setAttribute('aria-label', cardA.kanji + ' matched with ' + cardA.meaning);
        b.el.setAttribute('aria-label', cardB.kanji + ' matched with ' + cardB.meaning);
        state.matchedCount++;
        foundEl.textContent = state.matchedCount;
        state.flipped = [];
        state.lock = false;
        if (state.matchedCount === KANJI.length) {
          onWin();
        }
      }, 450);
    } else {
      setTimeout(() => {
        a.el.classList.remove('flipped');
        b.el.classList.remove('flipped');
        state.flipped = [];
        state.lock = false;
      }, 850);
    }
  }

  function onWin(){
    stopTimer();
    const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
    saveBest(state.moves);
    winStats.innerHTML = `Matched in <b>${state.moves}</b> moves<br>Elapsed time <b>${formatTime(elapsed)}</b>`;
    setTimeout(() => winOverlay.classList.add('show'), 300);
  }

  document.getElementById('restartBtn').addEventListener('click', init);
  document.getElementById('winRestartBtn').addEventListener('click', init);

  init();
})();