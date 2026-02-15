(function () {
  const PROGRESS_KEY = 'lingua_progress';
  const XP_PER_LEVEL = 100;
  const XP_PER_CARD = 5;
  const XP_CORRECT = 10;
  const XP_STREAK_BONUS = 5;

  function getLang() {
    var el = document.getElementById('languageSelect');
    return el ? el.value : (localStorage.getItem('lingua_lang') || 'en');
  }

  function getData() {
    return LINGUA_DATA[getLang()] || LINGUA_DATA.es;
  }

  function getProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      const data = raw ? JSON.parse(raw) : {};
      const lang = getLang();
      return data[lang] || { cardsViewed: 0, quizScore: 0, quizTotal: 0, xp: 0 };
    } catch {
      return { cardsViewed: 0, quizScore: 0, quizTotal: 0, xp: 0 };
    }
  }

  function saveProgress(update) {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const lang = getLang();
    data[lang] = { ...getProgress(), ...update };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
    renderXPBar();
  }

  function xpToLevel(xp) {
    return Math.floor(xp / XP_PER_LEVEL) + 1;
  }

  function xpInCurrentLevel(xp) {
    return xp % XP_PER_LEVEL;
  }

  function addXP(amount, sourceElement) {
    const progress = getProgress();
    const oldLevel = xpToLevel(progress.xp || 0);
    const newXP = (progress.xp || 0) + amount;
    const newLevel = xpToLevel(newXP);
    saveProgress({ xp: newXP });
    showXPPopup(amount, sourceElement);
    if (newLevel > oldLevel) {
      document.getElementById('xpBarFill').classList.add('level-up');
      setTimeout(function () {
        document.getElementById('xpBarFill').classList.remove('level-up');
      }, 600);
    }
  }

  function showXPPopup(amount, sourceElement) {
    const container = document.getElementById('xpPopups');
    if (!container) return;
    const pop = document.createElement('div');
    pop.className = 'xp-popup';
    pop.textContent = '+' + amount + ' XP';
    container.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 1200);
  }

  function renderXPBar() {
    const progress = getProgress();
    const xp = progress.xp || 0;
    const pct = xpInCurrentLevel(xp);
    const level = xpToLevel(xp);
    const fillEl = document.getElementById('xpBarFill');
    const badgeEl = document.getElementById('levelBadge');
    if (fillEl) {
      fillEl.style.width = pct + '%';
      fillEl.setAttribute('aria-valuenow', pct);
    }
    if (badgeEl) badgeEl.textContent = 'Lv.' + level;
  }

  // ——— Flashcards ———
  let currentDeck = [];
  let currentCardIndex = 0;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function initFlashcards() {
    const data = getData();
    currentDeck = data.flashcards ? shuffle(data.flashcards) : [];
    currentCardIndex = 0;
    const card = document.getElementById('flashcard');
    if (card) card.classList.remove('flipped');
    showCard();
  }

  function showCard(justAdvanced) {
    const wordEl = document.getElementById('cardWord');
    const transEl = document.getElementById('cardTranslation');
    const phonEl = document.getElementById('cardPhonetic');
    const indexEl = document.getElementById('cardIndex');
    const totalEl = document.getElementById('cardTotal');

    if (!currentDeck.length) {
      if (wordEl) wordEl.textContent = '—';
      if (transEl) transEl.textContent = '—';
      if (phonEl) phonEl.textContent = '';
      if (totalEl) totalEl.textContent = '0';
      if (indexEl) indexEl.textContent = '0';
      return;
    }

    const item = currentDeck[currentCardIndex];
    const prevViewed = getProgress().cardsViewed;
    const newViewed = Math.max(prevViewed, currentCardIndex + 1);

    if (wordEl) wordEl.textContent = item.word;
    if (transEl) transEl.textContent = item.translation;
    if (phonEl) phonEl.textContent = item.phonetic || '';
    if (indexEl) indexEl.textContent = currentCardIndex + 1;
    if (totalEl) totalEl.textContent = currentDeck.length;

    saveProgress({ cardsViewed: newViewed });
    if (justAdvanced && newViewed > prevViewed) {
      const earned = (newViewed - prevViewed) * XP_PER_CARD;
      addXP(earned, document.getElementById('flashcard'));
    }
  }

  function bindFlashcards() {
    const cardEl = document.getElementById('flashcard');
    const prevBtn = document.getElementById('prevCard');
    const nextBtn = document.getElementById('nextCard');
    const shuffleBtn = document.getElementById('shuffleCards');

    if (cardEl) {
      cardEl.addEventListener('click', function () {
        this.classList.toggle('flipped');
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (currentCardIndex > 0) {
          currentCardIndex--;
          if (cardEl) cardEl.classList.remove('flipped');
          showCard();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (currentCardIndex < currentDeck.length - 1) {
          currentCardIndex++;
          if (cardEl) cardEl.classList.remove('flipped');
          showCard(true);
        }
      });
    }

    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', initFlashcards);
    }
  }

  // ——— Phrases ———
  function renderPhrases() {
    const container = document.getElementById('phraseCategories');
    if (!container) return;

    const data = getData();
    const categories = data.phrases || [];

    container.innerHTML = categories.map(cat => `
      <div class="phrase-category">
        <h3 class="phrase-category-title">${escapeHtml(cat.category)}</h3>
        <ul class="phrase-list">
          ${cat.items.map(item => `
            <li class="phrase-item">
              <span class="phrase-text">${escapeHtml(item.phrase)}</span>
              <span class="phrase-translation">${escapeHtml(item.translation)}</span>
              ${item.phonetic ? `<span class="phrase-phonetic">${escapeHtml(item.phonetic)}</span>` : ''}
            </li>
          `).join('')}
        </ul>
      </div>
    `).join('');
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  // ——— Quiz ———
  let quizItems = [];
  let quizCurrent = 0;
  let quizCorrect = 0;
  let quizTotal = 0;
  let quizStreak = 0;

  function startQuiz(n) {
    const data = getData();
    const all = (data.flashcards || []).map(c => ({ word: c.word, translation: c.translation }));
    quizItems = shuffle(all).slice(0, Math.min(n, all.length));
    quizTotal = quizItems.length;
    quizCurrent = 0;
    quizCorrect = 0;
    quizStreak = 0;
    document.getElementById('streakBadge').classList.add('hidden');
    document.getElementById('quizStreakInline').classList.add('hidden');

    document.getElementById('quizSetup').classList.add('hidden');
    document.getElementById('quizResults').classList.add('hidden');
    document.getElementById('quizArea').classList.remove('hidden');
    showQuizQuestion();
  }

  function updateStreakUI() {
    const badge = document.getElementById('streakBadge');
    const inline = document.getElementById('quizStreakInline');
    const numEl = document.getElementById('quizStreakNum');
    if (quizStreak > 0) {
      if (numEl) numEl.textContent = quizStreak;
      if (badge) { badge.classList.remove('hidden'); document.getElementById('streakCount').textContent = quizStreak; }
      if (inline) inline.classList.remove('hidden');
    } else {
      if (badge) badge.classList.add('hidden');
      if (inline) inline.classList.add('hidden');
    }
  }

  function showQuizQuestion() {
    const questionEl = document.getElementById('quizQuestion');
    const choicesEl = document.getElementById('quizChoices');
    const feedbackEl = document.getElementById('quizFeedback');
    const progressText = document.getElementById('quizProgressText');
    const progressFill = document.getElementById('quizProgressFill');

    feedbackEl.classList.add('hidden');
    feedbackEl.className = 'quiz-feedback hidden';

    if (quizCurrent >= quizItems.length) {
      endQuiz();
      return;
    }

    const item = quizItems[quizCurrent];
    const wrongPool = (getData().flashcards || [])
      .filter(c => c.translation !== item.translation)
      .map(c => c.translation);
    const wrong = shuffle(wrongPool).slice(0, 3);
    const options = shuffle([item.translation, ...wrong]);

    questionEl.textContent = item.word;
    choicesEl.innerHTML = options.map(opt => `
      <button type="button" class="quiz-choice" data-answer="${escapeHtml(opt)}">${escapeHtml(opt)}</button>
    `);

    progressText.textContent = `${quizCurrent} / ${quizTotal}`;
    progressFill.style.width = `${(quizCurrent / quizTotal) * 100}%`;

    choicesEl.querySelectorAll('.quiz-choice').forEach(btn => {
      btn.addEventListener('click', function () {
        if (this.disabled) return;
        choicesEl.querySelectorAll('.quiz-choice').forEach(b => { b.disabled = true; });
        const correct = this.dataset.answer === item.translation;
        if (correct) {
          quizCorrect++;
          quizStreak++;
          updateStreakUI();
          var xpEarned = XP_CORRECT + (quizStreak >= 2 ? (quizStreak - 1) * XP_STREAK_BONUS : 0);
          addXP(xpEarned, this);
          this.classList.add('correct');
          feedbackEl.textContent = quizStreak >= 2 ? 'Correct! 🔥 ' + quizStreak + ' streak!' : 'Correct!';
          feedbackEl.classList.add('correct');
        } else {
          quizStreak = 0;
          updateStreakUI();
          document.body.classList.add('body-shake');
          setTimeout(function () { document.body.classList.remove('body-shake'); }, 500);
          this.classList.add('wrong');
          var rightBtn = [...choicesEl.querySelectorAll('.quiz-choice')].find(b => b.dataset.answer === item.translation);
          if (rightBtn) rightBtn.classList.add('correct');
          feedbackEl.textContent = 'Correct: ' + item.translation;
          feedbackEl.classList.add('wrong');
        }
        feedbackEl.classList.remove('hidden');
        quizCurrent++;
        setTimeout(showQuizQuestion, 1200);
      });
    });
  }

  function confetti() {
    const container = document.getElementById('confettiContainer');
    if (!container) return;
    const colors = ['#7c5cff', '#ffd54f', '#00e676', '#ff5252', '#a78bfa'];
    for (var i = 0; i < 60; i++) {
      const piece = document.createElement('div');
      piece.style.cssText =
        'position:absolute;width:10px;height:10px;background:' + colors[i % colors.length] +
        ';left:' + (Math.random() * 100) + '%;top:-20px;border-radius:2px;animation:confetti-fall ' +
        (2 + Math.random() * 2) + 's linear forwards;opacity:0.9;--dx:' + (Math.random() * 100 - 50) + 'px;';
      container.appendChild(piece);
      setTimeout(function (p) { return function () { p.remove(); }; }(piece), 4000);
    }
  }

  function endQuiz() {
    document.getElementById('quizArea').classList.add('hidden');
    const resultsEl = document.getElementById('quizResults');
    resultsEl.classList.remove('hidden');
    document.getElementById('quizScore').textContent = 'You got ' + quizCorrect + ' out of ' + quizTotal + ' correct.';
    var totalXP = quizCorrect * XP_CORRECT;
    for (var s = 1; s <= quizCorrect; s++) totalXP += (s - 1) * XP_STREAK_BONUS;
    var xpEl = document.getElementById('quizXpEarned');
    if (xpEl) xpEl.textContent = '+' + totalXP + ' XP earned!';
    saveProgress({
      quizScore: getProgress().quizScore + quizCorrect,
      quizTotal: getProgress().quizTotal + quizTotal,
    });
    confetti();
    document.getElementById('streakBadge').classList.add('hidden');
  }

  function bindQuiz() {
    document.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', function () {
        startQuiz(parseInt(this.dataset.n, 10));
      });
    });
    var againBtn = document.getElementById('quizAgain');
    if (againBtn) againBtn.addEventListener('click', function () {
      document.getElementById('quizSetup').classList.remove('hidden');
      document.getElementById('quizResults').classList.add('hidden');
      document.getElementById('quizArea').classList.add('hidden');
    });
  }

  // Init — only run what exists on this page
  if (document.getElementById('flashcard')) {
    bindFlashcards();
    initFlashcards();
    window.linguaInitFlashcards = initFlashcards;
  }
  if (document.getElementById('phraseCategories')) {
    renderPhrases();
    window.linguaRenderPhrases = renderPhrases;
  }
  if (document.getElementById('quizSetup')) {
    bindQuiz();
  }
  renderXPBar();
})();
