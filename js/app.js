// 아낌없이 주는 시나무 - 시의 내용 및 장르 맞춤형 힐링 음악 & 5대 탭 스크립트

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // State Management
  // =========================================================================
  let currentMainTab = 'forest'; // 'forest', 'today', 'postcard', 'resting', 'collection'
  let currentSubTab = 'all';     // 'all', 'korean', 'foreign'
  let currentCategory = 'all';
  let searchQuery = '';
  let activePoem = null;
  let todayPoem = null;
  let favorites = JSON.parse(localStorage.getItem('poem_favorites') || '[]');
  let guestbookEntries = JSON.parse(localStorage.getItem('poem_guestbook') || '[]');

  // =========================================================================
  // 6대 시 장르 맞춤형 배경음악 (Genre-Adaptive Procedural Engine)
  // =========================================================================
  let audioCtx = null;
  let isBgmPlaying = false;
  let autoMoodSync = true; // Auto sync with current category or poem
  let currentGenreKey = 'default';
  let bgmIntervalId = null;
  let bgmGainNode = null;

  // 6 Emotional Genres + General Themes
  const GENRE_MUSIC_PROFILES = {
    "default": {
      title: "달빛 어린 시나무 (Calm Piano)",
      badge: "🌿 기본 힐링 선율",
      bpm: 60,
      chords: [
        [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
        [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
        [196.00, 246.94, 293.66, 392.00, 440.00]  // G9
      ],
      timbre: "piano"
    },
    "위로/인생": {
      title: "햇살 비치는 숲길의 위로 (Acoustic Warmth)",
      badge: "🌱 위로·인생 맞춤곡",
      bpm: 56,
      chords: [
        [196.00, 246.94, 293.66, 392.00, 493.88], // Gmaj9 (Warmth)
        [164.81, 196.00, 246.94, 293.66, 392.00], // Em7 (Reassurance)
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj7
        [130.81, 196.00, 261.63, 329.63, 392.00]  // Cadd9
      ],
      timbre: "guitar"
    },
    "그리움/사랑": {
      title: "노을 바다 위 띄운 연가 (Romantic Harp)",
      badge: "💌 그리움·사랑 맞춤곡",
      bpm: 52,
      chords: [
        [220.00, 261.63, 329.63, 392.00, 523.25], // Am7 (Longing)
        [174.61, 220.00, 261.63, 349.23, 440.00], // Fmaj7
        [146.83, 220.00, 261.63, 293.66, 349.23], // Dm7
        [164.81, 246.94, 329.63, 392.00, 493.88]  // E7 (Tender Ache)
      ],
      timbre: "harp"
    },
    "사색/자아": {
      title: "별밤 창가의 고요한 성찰 (Celestial Box)",
      badge: "🌙 사색·자아 맞춤곡",
      bpm: 48,
      chords: [
        [164.81, 246.94, 329.63, 392.00, 587.33], // Em9 (Deep Mystery)
        [146.83, 220.00, 293.66, 369.99, 440.00], // Dadd9
        [130.81, 196.00, 261.63, 329.63, 493.88], // Cmaj7#11
        [123.47, 185.00, 246.94, 293.66, 369.99]  // Bm7
      ],
      timbre: "celeste"
    },
    "희망/용기": {
      title: "새벽 산마루의 여명 (Uplifting Dawn)",
      badge: "☀️ 희망·용기 맞춤곡",
      bpm: 66,
      chords: [
        [146.83, 220.00, 293.66, 369.99, 440.00], // D Major
        [196.00, 246.94, 293.66, 392.00, 493.88], // G Major
        [220.00, 277.18, 329.63, 440.00, 554.37], // A Major
        [123.47, 185.00, 246.94, 293.66, 369.99]  // B Minor (Ascending)
      ],
      timbre: "bright"
    },
    "자연/동심": {
      title: "시냇물과 들꽃의 노래 (Kalimba Breeze)",
      badge: "🌸 자연·동심 맞춤곡",
      bpm: 64,
      chords: [
        [261.63, 293.66, 329.63, 392.00, 523.25], // Pentatonic C-D-E-G-C
        [220.00, 261.63, 293.66, 329.63, 440.00], // Pentatonic A-C-D-E-A
        [196.00, 220.00, 261.63, 293.66, 392.00], // Pentatonic G-A-C-D-G
        [174.61, 220.00, 261.63, 349.23, 523.25]  // Fmaj9
      ],
      timbre: "kalimba"
    },
    "슬픔/치유": {
      title: "상처를 어루만지는 빗소리 (Healing Rain Drops)",
      badge: "💧 슬픔·치유 맞춤곡",
      bpm: 46,
      chords: [
        [110.00, 164.81, 220.00, 261.63, 329.63], // Low Am
        [87.31,  130.81, 174.61, 220.00, 261.63], // Low F
        [98.00,  146.83, 196.00, 246.94, 293.66], // Low G
        [130.81, 196.00, 261.63, 329.63, 392.00]  // Low C
      ],
      timbre: "ambient"
    }
  };

  let mixer = {
    master: false,
    rainGain: null,
    windGain: null,
    fireGain: null,
    sources: {}
  };

  // DOM Elements - Navigation Tabs
  const navTabBtns = document.querySelectorAll('.nav-tab-btn');
  const tabViews = document.querySelectorAll('.tab-view');

  // DOM Elements - Tab 1: Forest
  const poemsGrid = document.getElementById('poems-grid');
  const poemCountEl = document.getElementById('poem-count');
  const searchInput = document.getElementById('search-input');
  const subtabBtns = document.querySelectorAll('.subtab-btn');
  const categoryBtns = document.querySelectorAll('.category-btn');

  // DOM Elements - Tab 2: Today's Leaf
  const todayTitle = document.getElementById('today-title');
  const todayAuthor = document.getElementById('today-author');
  const todayCategory = document.getElementById('today-category');
  const todayContent = document.getElementById('today-content');
  const todayDesc = document.getElementById('today-desc');
  const todayFavBtn = document.getElementById('today-fav-btn');
  const todayTtsBtn = document.getElementById('today-tts-btn');
  const todayPostcardBtn = document.getElementById('today-postcard-btn');
  const todayShuffleBtn = document.getElementById('today-shuffle-btn');

  // DOM Elements - Tab 3: Postcard Studio
  const studioPoemSelect = document.getElementById('studio-poem-select');
  const studioThemeRadios = document.querySelectorAll('input[name="studio-theme"]');
  const studioCustomQuote = document.getElementById('studio-custom-quote');
  const studioPostcardCanvas = document.getElementById('studio-postcard-canvas');
  const studioDownloadBtn = document.getElementById('studio-download-btn');
  const studioCopyBtn = document.getElementById('studio-copy-btn');

  // DOM Elements - Tab 4: Resting Lounge
  const masterSoundToggle = document.getElementById('master-sound-toggle');
  const sliderPiano = document.getElementById('slider-piano');
  const sliderRain = document.getElementById('slider-rain');
  const sliderWind = document.getElementById('slider-wind');
  const sliderFire = document.getElementById('slider-fire');
  const volPianoVal = document.getElementById('vol-piano-val');
  const volRainVal = document.getElementById('vol-rain-val');
  const volWindVal = document.getElementById('vol-wind-val');
  const volFireVal = document.getElementById('vol-fire-val');
  const breathingGuideText = document.getElementById('breathing-guide-text');
  const ambientMiniBtns = document.querySelectorAll('.ambient-btn');

  // DOM Elements - Floating BGM Bar
  const bgmTrackTitle = document.getElementById('bgm-track-title');
  const bgmVinyl = document.getElementById('bgm-vinyl');
  const bgmPlayBtn = document.getElementById('bgm-play-btn');
  const bgmBtnIcon = document.getElementById('bgm-btn-icon');
  const headerBgmToggle = document.getElementById('header-bgm-toggle');
  const heroBgmText = document.getElementById('hero-bgm-text');
  const musicBars = [document.getElementById('mbar-1'), document.getElementById('mbar-2'), document.getElementById('mbar-3')];

  // DOM Elements - Tab 5: Collection & Guestbook
  const favCountBadge = document.getElementById('fav-count-badge');
  const favoritesGrid = document.getElementById('favorites-grid');
  const guestbookInput = document.getElementById('guestbook-input');
  const guestbookAuthor = document.getElementById('guestbook-author');
  const guestbookSubmit = document.getElementById('guestbook-submit');
  const guestbookList = document.getElementById('guestbook-list');

  // DOM Elements - Global Reading Modal
  const poemModal = document.getElementById('poem-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalTitle = document.getElementById('modal-title');
  const modalAuthor = document.getElementById('modal-author');
  const modalCategory = document.getElementById('modal-category');
  const modalContent = document.getElementById('modal-content');
  const modalDesc = document.getElementById('modal-desc');
  const modalFavBtn = document.getElementById('modal-fav-btn');
  const modalTtsBtn = document.getElementById('modal-tts-btn');
  const modalPostcardBtn = document.getElementById('modal-postcard-btn');
  const fontSizePlusBtn = document.getElementById('font-size-plus');
  const fontSizeMinusBtn = document.getElementById('font-size-minus');
  const themeToggleBtn = document.getElementById('theme-toggle');

  // Initial guestbook dummy
  if (guestbookEntries.length === 0) {
    guestbookEntries = [
      { id: 1, text: "마음이 지칠 때마다 시나무 그늘 아래서 큰 위로를 얻고 갑니다.", author: "지나가는 바람", date: "2026.08.19" },
      { id: 2, text: "윤동주 시인의 서시를 읽으며 부끄럽지 않은 하루를 다짐해 봅니다.", author: "새벽별", date: "2026.08.19" },
      { id: 3, text: "프로스트의 '가지 않은 길'을 보며 지금 걷는 나의 길을 사랑하기로 했습니다.", author: "숲속 나그네", date: "2026.08.19" }
    ];
    localStorage.setItem('poem_guestbook', JSON.stringify(guestbookEntries));
  }

  // =========================================================================
  // 1. Initialization
  // =========================================================================
  initTheme();
  initLeavesCanvas();
  renderPoemsGrid();
  initTodayPoem();
  initPostcardStudio();
  renderGuestbook();
  updateFavBadge();
  startBreathingGuide();

  // =========================================================================
  // 2. 5 Main Navigation Tabs Switching
  // =========================================================================
  window.switchMainTab = function(targetTab) {
    currentMainTab = targetTab;

    navTabBtns.forEach(btn => {
      if (btn.dataset.target === targetTab) {
        btn.classList.add('active');
        btn.classList.add('text-accent-green');
      } else {
        btn.classList.remove('active');
        btn.classList.remove('text-accent-green');
      }
    });

    tabViews.forEach(view => {
      if (view.id === `view-${targetTab}`) {
        view.classList.add('active-view');
      } else {
        view.classList.remove('active-view');
      }
    });

    if (targetTab === 'collection') {
      renderFavoritesGrid();
    } else if (targetTab === 'postcard') {
      renderStudioPostcard();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  navTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      switchMainTab(btn.dataset.target);
    });
  });

  // =========================================================================
  // 3. Tab 1: 시나무 숲 (Poem Catalog) Logic & Adaptive Music Trigger
  // =========================================================================
  window.selectGenreFilter = function(genre) {
    currentCategory = genre;
    categoryBtns.forEach(b => {
      if (b.dataset.category === genre) {
        b.classList.remove('bg-bg-card', 'text-text-secondary');
        b.classList.add('bg-accent-green', 'text-white');
      } else {
        b.classList.remove('bg-accent-green', 'text-white');
        b.classList.add('bg-bg-card', 'text-text-secondary');
      }
    });
    renderPoemsGrid();

    // Dynamically match music to selected genre!
    if (GENRE_MUSIC_PROFILES[genre]) {
      setMusicGenre(genre);
    }

    const gridEl = document.getElementById('poems-grid');
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  subtabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      subtabBtns.forEach(b => {
        b.classList.remove('active-subtab', 'border-b-2', 'border-accent-green', 'font-bold', 'text-accent-green');
        b.classList.add('text-text-secondary');
      });
      btn.classList.add('active-subtab', 'border-b-2', 'border-accent-green', 'font-bold', 'text-accent-green');
      btn.classList.remove('text-text-secondary');
      currentSubTab = btn.dataset.subtab;
      renderPoemsGrid();
    });
  });

  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryBtns.forEach(b => {
        b.classList.remove('bg-accent-green', 'text-white');
        b.classList.add('bg-bg-card', 'text-text-secondary');
      });
      btn.classList.remove('bg-bg-card', 'text-text-secondary');
      btn.classList.add('bg-accent-green', 'text-white');
      currentCategory = btn.dataset.category;
      renderPoemsGrid();

      // Adapt music to category
      if (currentCategory !== 'all' && GENRE_MUSIC_PROFILES[currentCategory]) {
        setMusicGenre(currentCategory);
      } else {
        setMusicGenre('default');
      }
    });
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderPoemsGrid();
  });

  function renderPoemsGrid() {
    let filtered = POEMS_DATA.filter(poem => {
      if (currentSubTab === 'korean' && poem.nationality !== 'korean') return false;
      if (currentSubTab === 'foreign' && poem.nationality !== 'foreign') return false;
      if (currentCategory !== 'all' && poem.category !== currentCategory) return false;

      if (searchQuery) {
        const titleMatch = poem.title.toLowerCase().includes(searchQuery);
        const authorMatch = poem.author.toLowerCase().includes(searchQuery);
        const quoteMatch = poem.quote.toLowerCase().includes(searchQuery);
        const contentMatch = poem.content.toLowerCase().includes(searchQuery);
        return titleMatch || authorMatch || quoteMatch || contentMatch;
      }
      return true;
    });

    poemCountEl.textContent = `${filtered.length}편`;

    if (filtered.length === 0) {
      poemsGrid.innerHTML = `
        <div class="col-span-full py-16 text-center text-text-muted">
          <i data-lucide="feather" class="w-12 h-12 mx-auto mb-3 opacity-40"></i>
          <p class="text-lg font-batang">찾으시는 시가 숲속에 머물러 있지 않습니다.</p>
          <p class="text-xs font-sans-ui mt-1">다른 검색어나 감성 태그를 선택해 보세요.</p>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    poemsGrid.innerHTML = filtered.map(poem => {
      const isFav = favorites.includes(poem.id);
      const isKorean = poem.nationality === 'korean';

      return `
        <div class="poem-card p-6 rounded-2xl cursor-pointer flex flex-col justify-between" onclick="openPoemModal('${poem.id}')">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="badge-category">${poem.category}</span>
              <span class="text-[11px] px-2.5 py-0.5 rounded-full font-sans-ui ${isKorean ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' : 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'}">
                ${isKorean ? '한국 명시' : '외국 명시'}
              </span>
            </div>
            
            <h3 class="text-xl font-bold font-batang mb-1 text-text-primary group-hover:text-accent-gold transition-colors">
              ${poem.title}
            </h3>
            
            <p class="text-xs font-sans-ui text-text-muted mb-4">
              ${poem.author}
            </p>
            
            <div class="p-3.5 rounded-xl bg-bg-secondary/70 border border-border-color/60 text-text-secondary text-sm italic font-batang line-clamp-2 mb-4 leading-relaxed">
              "${poem.quote}"
            </div>
          </div>
          
          <div class="flex items-center justify-between pt-3 border-t border-border-color/50 text-xs text-text-muted font-sans-ui">
            <span class="hover:text-accent-green transition-colors flex items-center gap-1">
              <i data-lucide="book-open" class="w-3.5 h-3.5 inline"></i> 시 전문 읽기
            </span>
            <button class="fav-btn p-1.5 rounded-full hover:bg-bg-secondary transition-colors" onclick="event.stopPropagation(); toggleFavorite('${poem.id}')">
              <i data-lucide="heart" class="w-4 h-4 ${isFav ? 'fill-red-500 text-red-500' : 'text-text-muted'}"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');

    lucide.createIcons();
  }

  // =========================================================================
  // 4. Tab 2: 오늘의 잎사귀 (Today's Poem) Logic
  // =========================================================================
  function initTodayPoem(poemId) {
    if (poemId) {
      todayPoem = POEMS_DATA.find(p => p.id === poemId) || POEMS_DATA[0];
    } else {
      const dayIndex = new Date().getDate() % POEMS_DATA.length;
      todayPoem = POEMS_DATA[dayIndex];
    }

    todayTitle.textContent = todayPoem.title;
    todayAuthor.textContent = todayPoem.author;
    todayCategory.textContent = todayPoem.category;
    todayContent.innerHTML = todayPoem.content.replace(/\n/g, '<br>');
    todayDesc.textContent = todayPoem.desc;

    updateTodayFavIcon();
    lucide.createIcons();
  }

  function updateTodayFavIcon() {
    if (!todayPoem) return;
    const isFav = favorites.includes(todayPoem.id);
    todayFavBtn.innerHTML = `
      <i data-lucide="heart" class="w-6 h-6 ${isFav ? 'fill-red-500 text-red-500' : 'text-text-muted'}"></i>
    `;
    lucide.createIcons();
  }

  todayFavBtn.addEventListener('click', () => {
    if (todayPoem) {
      toggleFavorite(todayPoem.id);
      updateTodayFavIcon();
    }
  });

  todayShuffleBtn.addEventListener('click', () => {
    triggerLeafShake();
    const randomIndex = Math.floor(Math.random() * POEMS_DATA.length);
    const chosen = POEMS_DATA[randomIndex];
    initTodayPoem(chosen.id);
    setMusicGenre(chosen.category);
  });

  todayTtsBtn.addEventListener('click', () => {
    if (!todayPoem) return;
    if (isSpeaking) {
      stopTts();
      todayTtsBtn.innerHTML = `<i data-lucide="volume-2" class="w-4 h-4"></i><span>차분한 시 낭송 듣기</span>`;
      todayTtsBtn.classList.remove('bg-red-600');
      todayTtsBtn.classList.add('bg-accent-green');
    } else {
      startTts(`${todayPoem.title}. ${todayPoem.author}. ${todayPoem.content}`);
      todayTtsBtn.innerHTML = `<i data-lucide="square" class="w-4 h-4"></i><span>낭송 중지</span>`;
      todayTtsBtn.classList.remove('bg-accent-green');
      todayTtsBtn.classList.add('bg-red-600');
    }
    lucide.createIcons();
  });

  todayPostcardBtn.addEventListener('click', () => {
    if (!todayPoem) return;
    switchMainTab('postcard');
    studioPoemSelect.value = todayPoem.id;
    studioCustomQuote.value = todayPoem.quote;
    renderStudioPostcard();
  });

  window.triggerLeafShake = function() {
    const treeImg = document.getElementById('hero-tree-img');
    if (treeImg) {
      treeImg.classList.add('leaf-shake');
      setTimeout(() => treeImg.classList.remove('leaf-shake'), 800);
    }
  };

  // =========================================================================
  // 5. Tab 3: 시 엽서 공방 (Postcard Studio) Logic
  // =========================================================================
  function initPostcardStudio() {
    studioPoemSelect.innerHTML = POEMS_DATA.map(p => `
      <option value="${p.id}">${p.title} - ${p.author}</option>
    `).join('');

    studioPoemSelect.addEventListener('change', () => {
      const selected = POEMS_DATA.find(p => p.id === studioPoemSelect.value);
      if (selected) {
        studioCustomQuote.value = selected.quote;
        renderStudioPostcard();
        setMusicGenre(selected.category);
      }
    });

    studioThemeRadios.forEach(r => {
      r.addEventListener('change', renderStudioPostcard);
    });

    studioCustomQuote.addEventListener('input', renderStudioPostcard);
    studioCustomQuote.value = POEMS_DATA[0].quote;
    renderStudioPostcard();
  }

  function renderStudioPostcard() {
    const selectedId = studioPoemSelect.value || POEMS_DATA[0].id;
    const poem = POEMS_DATA.find(p => p.id === selectedId) || POEMS_DATA[0];
    const customText = studioCustomQuote.value.trim() || poem.quote;
    const selectedTheme = document.querySelector('input[name="studio-theme"]:checked')?.value || 'cream';

    const canvas = studioPostcardCanvas;
    const ctx = canvas.getContext('2d');

    canvas.width = 800;
    canvas.height = 1000;

    let bgGradStart = '#fbf7ee';
    let bgGradEnd = '#f3ecdc';
    let textTitleColor = '#2b2621';
    let textAuthorColor = '#6b6158';
    let textContentColor = '#3a342e';
    let decoBorderColor = 'rgba(194, 155, 56, 0.4)';
    let accentLogoColor = '#4a6741';

    if (selectedTheme === 'night') {
      bgGradStart = '#161c24';
      bgGradEnd = '#0d1117';
      textTitleColor = '#f0f3f6';
      textAuthorColor = '#8b9bb0';
      textContentColor = '#d3dbe3';
      decoBorderColor = 'rgba(229, 185, 88, 0.3)';
      accentLogoColor = '#e5b958';
    } else if (selectedTheme === 'forest') {
      bgGradStart = '#eef3eb';
      bgGradEnd = '#dbe6d6';
      textTitleColor = '#1f331e';
      textAuthorColor = '#4b6149';
      textContentColor = '#2d3f2c';
      decoBorderColor = 'rgba(74, 103, 65, 0.4)';
      accentLogoColor = '#2e5223';
    } else if (selectedTheme === 'sunset') {
      bgGradStart = '#fdf3ed';
      bgGradEnd = '#f7ded2';
      textTitleColor = '#42241b';
      textAuthorColor = '#805649';
      textContentColor = '#503228';
      decoBorderColor = 'rgba(184, 93, 67, 0.35)';
      accentLogoColor = '#b85d43';
    }

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, bgGradStart);
    grad.addColorStop(1, bgGradEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Borders
    ctx.strokeStyle = decoBorderColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(44, 44, canvas.width - 88, canvas.height - 88);

    // Header Stamp
    ctx.textAlign = 'center';
    ctx.font = '600 16px "Pretendard", sans-serif';
    ctx.fillStyle = accentLogoColor;
    ctx.fillText('아 낌 없 이  주 는  시 나 무', canvas.width / 2, 95);

    ctx.font = '300 12px "Pretendard", sans-serif';
    ctx.fillStyle = textAuthorColor;
    ctx.fillText('THE GIVING POETRY TREE  •  REST & POETRY', canvas.width / 2, 118);

    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 60, 136);
    ctx.lineTo(canvas.width / 2 + 60, 136);
    ctx.strokeStyle = decoBorderColor;
    ctx.stroke();

    // Title & Author
    ctx.font = 'bold 32px "Gowun Batang", serif';
    ctx.fillStyle = textTitleColor;
    ctx.fillText(poem.title, canvas.width / 2, 205);

    ctx.font = '400 17px "Pretendard", sans-serif';
    ctx.fillStyle = textAuthorColor;
    ctx.fillText(poem.author, canvas.width / 2, 242);

    // Verse Lines
    ctx.font = '400 20px "Gowun Batang", serif';
    ctx.fillStyle = textContentColor;

    const lines = poem.content.split('\n').slice(0, 11);
    let startY = 320;
    lines.forEach(line => {
      ctx.fillText(line, canvas.width / 2, startY);
      startY += 38;
    });

    // Highlight Quote Box
    const quoteBoxY = 810;
    ctx.fillStyle = decoBorderColor;
    ctx.fillRect(70, quoteBoxY - 35, canvas.width - 140, 70);

    ctx.font = 'italic 18px "Gowun Batang", serif';
    ctx.fillStyle = textTitleColor;
    ctx.fillText(`“ ${customText} ”`, canvas.width / 2, quoteBoxY + 8);

    // Footer
    ctx.font = '300 13px "Pretendard", sans-serif';
    ctx.fillStyle = textAuthorColor;
    const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    ctx.fillText(`${today} • 시나무에서 마음을 담아 전함`, canvas.width / 2, 930);
  }

  studioDownloadBtn.addEventListener('click', () => {
    const selectedId = studioPoemSelect.value || 'poem';
    const poem = POEMS_DATA.find(p => p.id === selectedId);
    const link = document.createElement('a');
    link.download = `시나무엽서_${poem ? poem.title : '명시'}.png`;
    link.href = studioPostcardCanvas.toDataURL('image/png');
    link.click();
  });

  studioCopyBtn.addEventListener('click', () => {
    studioPostcardCanvas.toBlob(blob => {
      try {
        const item = new ClipboardItem({ 'image/png': blob });
        navigator.clipboard.write([item]).then(() => {
          alert('엽서 이미지가 클립보드에 복사되었습니다! SNS나 메신저에 붙여넣기(Ctrl+V)하세요.');
        });
      } catch (err) {
        alert('이미지 다운로드 버튼을 이용해 주세요.');
      }
    });
  });

  // =========================================================================
  // 6. Context-Aware (Genre-Harmonized) Procedural Music Engine
  // =========================================================================
  function initAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (!bgmGainNode) {
      bgmGainNode = audioCtx.createGain();
      bgmGainNode.gain.value = (sliderPiano ? sliderPiano.value / 100 : 0.5) * 0.28;
      bgmGainNode.connect(audioCtx.destination);
    }
  }

  // Dynamic Timbres: Piano, Acoustic Guitar, Romantic Harp, Celeste, Kalimba, Ambient Pad
  function playNote(freq, duration = 2.5, timeOffset = 0, timbre = 'piano') {
    if (!audioCtx || !isBgmPlaying) return;

    const now = audioCtx.currentTime + timeOffset;
    const osc = audioCtx.createOscillator();
    const oscHarmonic = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    if (timbre === 'guitar') {
      osc.type = 'triangle';
      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.value = freq * 2;
      filter.type = 'lowpass';
      filter.frequency.value = 1300;
    } else if (timbre === 'harp') {
      osc.type = 'sine';
      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.value = freq * 3;
      filter.type = 'bandpass';
      filter.frequency.value = freq * 1.8;
      filter.Q.value = 2.5;
    } else if (timbre === 'celeste') {
      osc.type = 'sine';
      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.value = freq * 2;
      filter.type = 'bandpass';
      filter.frequency.value = freq * 1.5;
    } else if (timbre === 'kalimba') {
      osc.type = 'sine';
      oscHarmonic.type = 'square';
      oscHarmonic.frequency.value = freq * 4;
      filter.type = 'lowpass';
      filter.frequency.value = 1600;
    } else if (timbre === 'ambient') {
      osc.type = 'sine';
      oscHarmonic.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 650;
    } else { // felt piano
      osc.type = 'sine';
      oscHarmonic.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
    }

    osc.frequency.setValueAtTime(freq, now);
    if (timbre !== 'harp' && timbre !== 'celeste' && timbre !== 'kalimba') {
      oscHarmonic.frequency.setValueAtTime(freq * 2, now);
    }

    // Dynamic Volume Envelope
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    oscHarmonic.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(bgmGainNode);

    osc.start(now);
    oscHarmonic.start(now);
    osc.stop(now + duration);
    oscHarmonic.stop(now + duration);
  }

  function startMusicLoop() {
    if (bgmIntervalId) clearInterval(bgmIntervalId);

    const profile = GENRE_MUSIC_PROFILES[currentGenreKey] || GENRE_MUSIC_PROFILES['default'];
    let chordIdx = 0;

    function playChordPattern() {
      if (!isBgmPlaying) return;
      const currentChord = profile.chords[chordIdx];
      chordIdx = (chordIdx + 1) % profile.chords.length;

      // Soft root bass note
      playNote(currentChord[0] / 2, 4.2, 0, profile.timbre);

      // Delicate arpeggiated movement
      currentChord.forEach((note, idx) => {
        const offset = idx * 0.44 + (Math.random() * 0.04);
        playNote(note, 3.2, offset, profile.timbre);
      });

      // Accent bell/harp note
      if (Math.random() > 0.35) {
        const topNote = currentChord[currentChord.length - 1] * (profile.timbre === 'celeste' ? 1.5 : 1);
        playNote(topNote, 2.2, 1.8 + Math.random() * 0.3, 'celeste');
      }
    }

    playChordPattern();
    bgmIntervalId = setInterval(playChordPattern, (60 / profile.bpm) * 4000);
  }

  function setMusicGenre(genreKey) {
    if (GENRE_MUSIC_PROFILES[genreKey]) {
      currentGenreKey = genreKey;
      const profile = GENRE_MUSIC_PROFILES[genreKey];
      if (bgmTrackTitle) {
        bgmTrackTitle.textContent = profile.title;
      }
      if (isBgmPlaying) {
        startMusicLoop();
      }
    }
  }

  window.toggleGlobalBgm = function() {
    initAudioCtx();

    if (isBgmPlaying) {
      isBgmPlaying = false;
      if (bgmIntervalId) clearInterval(bgmIntervalId);
      bgmVinyl.classList.remove('vinyl-spinning');
      musicBars.forEach(bar => bar.classList.remove('active'));
      bgmPlayBtn.classList.remove('bg-amber-600');
      bgmPlayBtn.classList.add('bg-accent-green');
      bgmBtnIcon.setAttribute('data-lucide', 'play');
      if (headerBgmToggle) headerBgmToggle.classList.remove('bg-accent-gold', 'text-white');
      if (heroBgmText) heroBgmText.textContent = '잔잔한 음악 틀기';
    } else {
      isBgmPlaying = true;
      startMusicLoop();
      bgmVinyl.classList.add('vinyl-spinning');
      musicBars.forEach(bar => bar.classList.add('active'));
      bgmPlayBtn.classList.add('bg-amber-600');
      bgmPlayBtn.classList.remove('bg-accent-green');
      bgmBtnIcon.setAttribute('data-lucide', 'pause');
      if (headerBgmToggle) headerBgmToggle.classList.add('bg-accent-gold', 'text-white');
      if (heroBgmText) heroBgmText.textContent = '음악 일시정지';
    }
    lucide.createIcons();
  };

  window.cycleBgmTrack = function() {
    const keys = Object.keys(GENRE_MUSIC_PROFILES);
    let currentIdx = keys.indexOf(currentGenreKey);
    let nextIdx = (currentIdx + 1) % keys.length;
    setMusicGenre(keys[nextIdx]);
  };

  if (headerBgmToggle) {
    headerBgmToggle.addEventListener('click', toggleGlobalBgm);
  }

  // Sound Mixer Noise Source Generators (Rain, Wind, Fire)
  function createNoiseSource(type) {
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'rain') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    } else if (type === 'wind') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 1.2;
      }
    } else if (type === 'fire') {
      for (let i = 0; i < bufferSize; i++) {
        const crackle = Math.random() > 0.998 ? (Math.random() * 2 - 1) * 3 : 0;
        data[i] = (Math.random() * 0.04 - 0.02) + crackle;
      }
    }

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  function startMixer() {
    initAudioCtx();

    const rainSrc = createNoiseSource('rain');
    const rainFilter = audioCtx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1200;
    const rainGain = audioCtx.createGain();
    rainGain.gain.value = (sliderRain.value / 100) * 0.3;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(audioCtx.destination);
    rainSrc.start();

    const windSrc = createNoiseSource('wind');
    const windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 450;
    windFilter.Q.value = 1.5;
    const windGain = audioCtx.createGain();
    windGain.gain.value = (sliderWind.value / 100) * 0.35;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audioCtx.destination);
    windSrc.start();

    const fireSrc = createNoiseSource('fire');
    const fireFilter = audioCtx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 850;
    const fireGain = audioCtx.createGain();
    fireGain.gain.value = (sliderFire.value / 100) * 0.4;
    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(audioCtx.destination);
    fireSrc.start();

    mixer.sources = { rain: rainSrc, wind: windSrc, fire: fireSrc };
    mixer.rainGain = rainGain;
    mixer.windGain = windGain;
    mixer.fireGain = fireGain;
    mixer.master = true;

    masterSoundToggle.textContent = '전체 음소거';
    masterSoundToggle.classList.remove('bg-accent-green');
    masterSoundToggle.classList.add('bg-red-600');
  }

  function stopMixer() {
    Object.values(mixer.sources).forEach(src => {
      try { src.stop(); } catch(e) {}
    });
    mixer.sources = {};
    mixer.master = false;

    masterSoundToggle.textContent = '전체 재생';
    masterSoundToggle.classList.remove('bg-red-600');
    masterSoundToggle.classList.add('bg-accent-green');
  }

  masterSoundToggle.addEventListener('click', () => {
    if (mixer.master) {
      stopMixer();
    } else {
      startMixer();
    }
  });

  if (sliderPiano) {
    sliderPiano.addEventListener('input', (e) => {
      volPianoVal.textContent = `${e.target.value}%`;
      if (!isBgmPlaying && Number(e.target.value) > 0) {
        toggleGlobalBgm();
      }
      if (bgmGainNode) {
        bgmGainNode.gain.value = (e.target.value / 100) * 0.28;
      }
    });
  }

  sliderRain.addEventListener('input', (e) => {
    volRainVal.textContent = `${e.target.value}%`;
    if (mixer.rainGain) {
      mixer.rainGain.gain.value = (e.target.value / 100) * 0.3;
    }
  });

  sliderWind.addEventListener('input', (e) => {
    volWindVal.textContent = `${e.target.value}%`;
    if (mixer.windGain) {
      mixer.windGain.gain.value = (e.target.value / 100) * 0.35;
    }
  });

  sliderFire.addEventListener('input', (e) => {
    volFireVal.textContent = `${e.target.value}%`;
    if (mixer.fireGain) {
      mixer.fireGain.gain.value = (e.target.value / 100) * 0.4;
    }
  });

  ambientMiniBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      initAudioCtx();
      if (!mixer.master) {
        startMixer();
      }
      const sound = btn.dataset.sound;
      if (sound === 'rain') {
        sliderRain.value = 60;
        volRainVal.textContent = '60%';
        if (mixer.rainGain) mixer.rainGain.gain.value = 0.6 * 0.3;
      } else if (sound === 'wind') {
        sliderWind.value = 60;
        volWindVal.textContent = '60%';
        if (mixer.windGain) mixer.windGain.gain.value = 0.6 * 0.35;
      } else if (sound === 'fire') {
        sliderFire.value = 60;
        volFireVal.textContent = '60%';
        if (mixer.fireGain) mixer.fireGain.gain.value = 0.6 * 0.4;
      }
    });
  });

  function startBreathingGuide() {
    const states = [
      { text: "천천히 숨 들이쉬기...", duration: 4000 },
      { text: "잠시 머물기...", duration: 2000 },
      { text: "편안하게 내쉬기...", duration: 4000 }
    ];
    let stateIdx = 0;

    function nextStep() {
      if (breathingGuideText) {
        breathingGuideText.textContent = states[stateIdx].text;
      }
      const duration = states[stateIdx].duration;
      stateIdx = (stateIdx + 1) % states.length;
      setTimeout(nextStep, duration);
    }
    nextStep();
  }

  // =========================================================================
  // 7. Tab 5: 나의 시집 & 방명록 (Collection & Guestbook) Logic
  // =========================================================================
  window.toggleCollectionSubtab = function(type) {
    const btnFavs = document.getElementById('sub-btn-myfavs');
    const btnGuest = document.getElementById('sub-btn-guest');
    const viewFavs = document.getElementById('subview-favs');
    const viewGuest = document.getElementById('subview-guest');

    if (type === 'favs') {
      btnFavs.classList.add('bg-accent-green', 'text-white');
      btnFavs.classList.remove('bg-bg-card', 'text-text-secondary');
      btnGuest.classList.add('bg-bg-card', 'text-text-secondary');
      btnGuest.classList.remove('bg-accent-green', 'text-white');
      viewFavs.classList.remove('hidden');
      viewGuest.classList.add('hidden');
      renderFavoritesGrid();
    } else {
      btnGuest.classList.add('bg-accent-green', 'text-white');
      btnGuest.classList.remove('bg-bg-card', 'text-text-secondary');
      btnFavs.classList.add('bg-bg-card', 'text-text-secondary');
      btnFavs.classList.remove('bg-accent-green', 'text-white');
      viewGuest.classList.remove('hidden');
      viewFavs.classList.add('hidden');
      renderGuestbook();
    }
  };

  function updateFavBadge() {
    if (favCountBadge) {
      favCountBadge.textContent = favorites.length;
    }
  }

  function renderFavoritesGrid() {
    updateFavBadge();
    const favPoems = POEMS_DATA.filter(p => favorites.includes(p.id));

    if (favPoems.length === 0) {
      favoritesGrid.innerHTML = `
        <div class="col-span-full py-16 text-center text-text-muted">
          <i data-lucide="heart" class="w-12 h-12 mx-auto mb-3 opacity-30"></i>
          <p class="text-lg font-batang">아직 보관함에 담긴 시가 없습니다.</p>
          <p class="text-xs font-sans-ui mt-1">'시나무 숲'에서 마음에 닿은 시의 하트를 눌러보세요.</p>
          <button class="mt-4 px-4 py-2 rounded-full bg-accent-green text-white text-xs font-sans-ui" onclick="switchMainTab('forest')">
            시나무 숲 둘러보기
          </button>
        </div>
      `;
      lucide.createIcons();
      return;
    }

    favoritesGrid.innerHTML = favPoems.map(poem => `
      <div class="poem-card p-6 rounded-2xl cursor-pointer flex flex-col justify-between" onclick="openPoemModal('${poem.id}')">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <span class="badge-category">${poem.category}</span>
            <span class="text-[11px] px-2.5 py-0.5 rounded-full font-sans-ui bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
              ${poem.nationality === 'korean' ? '한국 명시' : '외국 명시'}
            </span>
          </div>
          
          <h3 class="text-xl font-bold font-batang mb-1 text-text-primary">
            ${poem.title}
          </h3>
          
          <p class="text-xs font-sans-ui text-text-muted mb-4">
            ${poem.author}
          </p>
          
          <div class="p-3.5 rounded-xl bg-bg-secondary/70 border border-border-color text-text-secondary text-sm italic font-batang line-clamp-2 mb-4">
            "${poem.quote}"
          </div>
        </div>
        
        <div class="flex items-center justify-between pt-3 border-t border-border-color text-xs text-text-muted font-sans-ui">
          <span class="hover:text-accent-green transition-colors flex items-center gap-1">
            <i data-lucide="book-open" class="w-3.5 h-3.5 inline"></i> 시 읽기
          </span>
          <button class="fav-btn p-1.5 rounded-full hover:bg-bg-secondary transition-colors" onclick="event.stopPropagation(); toggleFavorite('${poem.id}')">
            <i data-lucide="heart" class="w-4 h-4 fill-red-500 text-red-500"></i>
          </button>
        </div>
      </div>
    `).join('');

    lucide.createIcons();
  }

  guestbookSubmit.addEventListener('click', () => {
    const text = guestbookInput.value.trim();
    const author = guestbookAuthor.value.trim() || '시나무 길손';

    if (!text) {
      alert('남기실 따뜻한 한 줄을 적어주세요.');
      return;
    }

    const newEntry = {
      id: Date.now(),
      text,
      author,
      date: new Date().toLocaleDateString('ko-KR')
    };

    guestbookEntries.unshift(newEntry);
    localStorage.setItem('poem_guestbook', JSON.stringify(guestbookEntries));
    guestbookInput.value = '';
    guestbookAuthor.value = '';
    renderGuestbook();
  });

  function renderGuestbook() {
    guestbookList.innerHTML = guestbookEntries.slice(0, 15).map(entry => `
      <div class="p-4 rounded-xl bg-bg-card border border-border-color shadow-sm flex flex-col justify-between">
        <p class="text-sm font-batang text-text-primary mb-3 leading-relaxed">
          "${entry.text}"
        </p>
        <div class="flex items-center justify-between text-xs font-sans-ui text-text-muted pt-2 border-t border-border-color/40">
          <span class="font-medium text-accent-green">🌿 ${entry.author}</span>
          <span>${entry.date}</span>
        </div>
      </div>
    `).join('');
  }

  // =========================================================================
  // 8. Global Reading Modal with Auto-Adaptive Music Crossfade
  // =========================================================================
  let currentFontSize = 18;

  window.openPoemModal = function(poemId) {
    const poem = POEMS_DATA.find(p => p.id === poemId);
    if (!poem) return;
    activePoem = poem;

    modalTitle.textContent = poem.title;
    modalAuthor.textContent = poem.author;
    modalCategory.textContent = poem.category;
    modalContent.innerHTML = poem.content.replace(/\n/g, '<br>');
    modalDesc.textContent = poem.desc;

    // Harmonize music with the poem's genre!
    if (autoMoodSync && GENRE_MUSIC_PROFILES[poem.category]) {
      setMusicGenre(poem.category);
    }

    updateModalFavIcon();
    currentFontSize = 18;
    modalContent.style.fontSize = `${currentFontSize}px`;

    poemModal.classList.remove('hidden');
    poemModal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    lucide.createIcons();
  };

  modalCloseBtn.addEventListener('click', closePoemModal);
  poemModal.addEventListener('click', (e) => {
    if (e.target === poemModal) closePoemModal();
  });

  function closePoemModal() {
    poemModal.classList.add('hidden');
    poemModal.classList.remove('flex');
    document.body.style.overflow = 'auto';
    stopTts();
  }

  fontSizePlusBtn.addEventListener('click', () => {
    if (currentFontSize < 28) {
      currentFontSize += 2;
      modalContent.style.fontSize = `${currentFontSize}px`;
    }
  });

  fontSizeMinusBtn.addEventListener('click', () => {
    if (currentFontSize > 14) {
      currentFontSize -= 2;
      modalContent.style.fontSize = `${currentFontSize}px`;
    }
  });

  window.toggleFavorite = function(poemId) {
    if (favorites.includes(poemId)) {
      favorites = favorites.filter(id => id !== poemId);
    } else {
      favorites.push(poemId);
    }
    localStorage.setItem('poem_favorites', JSON.stringify(favorites));
    updateModalFavIcon();
    updateTodayFavIcon();
    updateFavBadge();
    renderPoemsGrid();
    if (currentMainTab === 'collection') {
      renderFavoritesGrid();
    }
  };

  function updateModalFavIcon() {
    if (!activePoem) return;
    const isFav = favorites.includes(activePoem.id);
    modalFavBtn.innerHTML = `
      <i data-lucide="heart" class="w-5 h-5 ${isFav ? 'fill-red-500 text-red-500' : 'text-text-muted'}"></i>
    `;
    lucide.createIcons();
  }

  modalFavBtn.addEventListener('click', () => {
    if (activePoem) toggleFavorite(activePoem.id);
  });

  modalPostcardBtn.addEventListener('click', () => {
    if (!activePoem) return;
    closePoemModal();
    switchMainTab('postcard');
    studioPoemSelect.value = activePoem.id;
    studioCustomQuote.value = activePoem.quote;
    renderStudioPostcard();
  });

  // =========================================================================
  // 9. Speech Synthesis (TTS 시 낭송)
  // =========================================================================
  let isSpeaking = false;

  modalTtsBtn.addEventListener('click', () => {
    if (!activePoem) return;
    if (isSpeaking) {
      stopTts();
    } else {
      startTts(`${activePoem.title}. ${activePoem.author}. ${activePoem.content}`);
    }
  });

  function startTts(text) {
    if (!('speechSynthesis' in window)) {
      alert('사용하시는 브라우저가 음성 낭송 기능을 지원하지 않습니다.');
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.85;
    utterance.pitch = 0.95;

    utterance.onstart = () => {
      isSpeaking = true;
      modalTtsBtn.classList.add('bg-accent-green', 'text-white');
      modalTtsBtn.innerHTML = `<i data-lucide="square" class="w-4 h-4 inline mr-1"></i> 낭송 중지`;
      lucide.createIcons();
    };

    utterance.onend = utterance.onerror = () => {
      stopTts();
    };

    window.speechSynthesis.speak(utterance);
  }

  function stopTts() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isSpeaking = false;
    modalTtsBtn.classList.remove('bg-accent-green', 'text-white');
    modalTtsBtn.innerHTML = `<i data-lucide="volume-2" class="w-4 h-4 inline mr-1"></i> 시 낭송 듣기`;
    lucide.createIcons();
  }

  // =========================================================================
  // 10. Theme Toggle
  // =========================================================================
  function initTheme() {
    const savedTheme = localStorage.getItem('poem_tree_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
  }

  themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'night' ? 'light' : 'night';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('poem_tree_theme', next);
    updateThemeIcon(next);
  });

  function updateThemeIcon(theme) {
    themeToggleBtn.innerHTML = theme === 'night'
      ? `<i data-lucide="sun" class="w-5 h-5 text-amber-400"></i>`
      : `<i data-lucide="moon" class="w-5 h-5 text-text-secondary"></i>`;
    lucide.createIcons();
  }

  // =========================================================================
  // 11. Falling Leaves Particle Canvas
  // =========================================================================
  function initLeavesCanvas() {
    const canvas = document.getElementById('leaves-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const leafCount = 18;
    const leaves = [];

    const colors = [
      'rgba(74, 103, 65, 0.45)',
      'rgba(194, 155, 56, 0.4)',
      'rgba(184, 93, 67, 0.35)',
      'rgba(140, 160, 120, 0.4)'
    ];

    for (let i = 0; i < leafCount; i++) {
      leaves.push({
        x: Math.random() * width,
        y: Math.random() * height - height,
        size: Math.random() * 10 + 8,
        speedX: Math.random() * 1.5 - 0.5,
        speedY: Math.random() * 1.2 + 0.6,
        angle: Math.random() * Math.PI * 2,
        angularSpeed: (Math.random() - 0.5) * 0.02,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    function drawLeaf(ctx, x, y, size, angle, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.bezierCurveTo(size / 2, -size / 2, size / 2, size / 2, 0, size);
      ctx.bezierCurveTo(-size / 2, size / 2, -size / 2, -size / 2, 0, -size);
      ctx.fill();
      ctx.restore();
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      leaves.forEach(leaf => {
        leaf.x += leaf.speedX + Math.sin(leaf.angle) * 0.5;
        leaf.y += leaf.speedY;
        leaf.angle += leaf.angularSpeed;

        if (leaf.y > height + 20) {
          leaf.y = -20;
          leaf.x = Math.random() * width;
        }
        if (leaf.x > width + 20) leaf.x = -20;
        if (leaf.x < -20) leaf.x = width + 20;

        drawLeaf(ctx, leaf.x, leaf.y, leaf.size, leaf.angle, leaf.color);
      });

      requestAnimationFrame(animate);
    }

    animate();
  }
});
