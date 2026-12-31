// Special Occasions & Dynamic Store Themes for Kiav Shop
(() => {
  const STORAGE_KEY = 'kiav_occasion_theme';

  const isEn = () => document.documentElement.lang === 'en';
  const isKu = () => document.documentElement.lang === 'ku';

  const OCCASIONS = [
    {
      id: 'default',
      emoji: '🎀',
      label: 'الوضع الأصلي',
      enLabel: 'Default Theme',
      kuLabel: 'دۆخی بنەڕەتی',
      title: 'ثيم كَـاڤ الكلاسيكي',
      enTitle: 'Kiav Classic Theme',
      kuTitle: 'ڕووکاری کلاسیکی کیاڤ',
      subtitle: 'اختار مناسبتك حتى يتغيّر جو المتجر وألوانه تلقائياً مع اقتراح هدايا وعبارة تهنئة جاهزة.',
      enSubtitle: 'Pick your occasion to transform the store atmosphere with curated gift ideas and ready-to-send greeting notes.',
      kuSubtitle: 'بۆنەکەت هەڵبژێرە تا ڕەنگ و کەشی فرۆشگا خۆکارانە بگۆڕێت لەگەڵ پێشنیاری دیاری و نامەی پیرۆزبایی ئامادە.',
      giftNote: '',
      enGiftNote: '',
      kuGiftNote: '',
      category: 'all'
    },
    {
      id: 'valentine',
      emoji: '❤️',
      label: 'عيد الحب والعشاق',
      enLabel: "Valentine's Day",
      kuLabel: 'ڕۆژی خۆشەویستی',
      title: 'موسم الحب والعشاق',
      enTitle: 'Love & Romance Season',
      kuTitle: 'وەرزی خۆشەویستی و دڵداری',
      subtitle: 'ألوان حمراء رومانسية وتغليف أنيق يخلي هديتك تحجي عن مشاعرك بأجمل صورة.',
      enSubtitle: 'Romantic crimson tones and elegant wrapping that express your feelings beautifully.',
      kuSubtitle: 'ڕەنگی سووری ڕۆمانسی و پێچانەوەی شیک کە هەستەکانت بە جوانترین شێوە دەردەبڕێت.',
      giftNote: 'إلى نصفي الثاني وحبيبي الأبدي.. كل عام وأنت بألف خير ❤️',
      enGiftNote: 'To my better half and forever love.. Happy Valentine’s Day ❤️',
      kuGiftNote: 'بۆ نیوەی دووەم و خۆشەویستی هەمیشەییم.. هەموو ساڵێک بە خۆشی بێت ❤️',
      category: 'gifts'
    },
    {
      id: 'mothers',
      emoji: '🌷',
      label: 'عيد الأم',
      enLabel: "Mother's Day",
      kuLabel: 'ڕۆژی دایک',
      title: 'لأغلى الناس — ست الحبايب',
      enTitle: 'For the Dearest — Mother’s Day',
      kuTitle: 'بۆ ئازیزترین کەس — دایکی خۆشەویست',
      subtitle: 'ثيم لافندر دافئ لهدايا الأم اللي تستاهل كل الفرح والدلال بيومها المميز.',
      enSubtitle: 'Warm lavender theme for mom’s gifts—she deserves all the joy and love on her special day.',
      kuSubtitle: 'ڕووکاری لاڤەندەری گەرم بۆ دیاریی دایک کە شایستەی هەموو خۆشی و نازێکە لە ڕۆژە تایبەتەکەیدا.',
      giftNote: 'إلى أمي الغالية ونور بيتنا.. شكراً لكل حب ودعاء، كل عام وأنتِ بألف خير 🌷',
      enGiftNote: 'To my dear mom, the light of our home.. Thank you for every prayer and hug 🌷',
      kuGiftNote: 'بۆ دایکی ئازیزم و ڕووناکی ماڵمان.. سوپاس بۆ هەموو خۆشەویستی و دوعایەک، هەموو ساڵێک بە خۆشی بیت 🌷',
      category: 'gifts'
    },
    {
      id: 'fathers',
      emoji: '👔',
      label: 'عيد الأب',
      enLabel: "Father's Day",
      kuLabel: 'ڕۆژی باوک',
      title: 'لسند العائلة — عيد الأب',
      enTitle: 'Family Pillar — Father’s Day',
      kuTitle: 'بۆ پشتیوانی خێزان — ڕۆژی باوک',
      subtitle: 'لمسة كحلية ملكية أنيقة تليق بهدية الوالد وتعبّر عن التقدير والامتنان.',
      enSubtitle: 'A royal navy touch crafted for dad’s gift, expressing gratitude and respect.',
      kuSubtitle: 'ڕەنگێکی نیلی شاهانە و شیک کە شایستەی دیاریی باوکە و ڕێز و پێزانین دەردەبڕێت.',
      giftNote: 'إلى والدي العزيز وسندي الدائم.. دمت لنا فخراً وعزاً، كل عام وأنت بخير 👔',
      enGiftNote: 'To my dear father and lifelong pillar.. Wishing you health, pride, and happiness 👔',
      kuGiftNote: 'بۆ باوکی ئازیزم و پشتیوانی هەمیشەییم.. هەمیشە سەربەرز و تەندروست بیت 👔',
      category: 'mugs'
    },
    {
      id: 'wife',
      emoji: '💍',
      label: 'للزوجة',
      enLabel: 'For Wife',
      kuLabel: 'بۆ هاوسەر',
      title: 'لشريكة العمر — لمسة وردية ذهبية',
      enTitle: 'For My Partner — Rose Gold Touch',
      kuTitle: 'بۆ هاوبەشی ژیان — ڕەنگی پەمەیی زێڕین',
      subtitle: 'هدايا راقية بأجواء دافئة تزيد لحظاتكم جمالاً وتبقى ذكرى حلوة بينكم.',
      enSubtitle: 'Refined gifts in warm rose-gold tones to make your moments unforgettable.',
      kuSubtitle: 'دیاریی شیک بە کەشێکی گەرم کە ساتەکانتان جوانتر دەکات و یادگارییەکی خۆش دەهێڵێتەوە.',
      giftNote: 'إلى زوجتي الغالية وشريكة أيامي.. وجودك أجمل هدية في حياتي 💍',
      enGiftNote: 'To my beloved wife and life partner.. Having you is the greatest gift in my life 💍',
      kuGiftNote: 'بۆ هاوسەری ئازیزم و هاوبەشی ڕۆژگارم.. بوونت جوانترین دیاریی ژیانمە 💍',
      category: 'bags'
    },
    {
      id: 'sister',
      emoji: '🌸',
      label: 'للأخت',
      enLabel: 'For Sister',
      kuLabel: 'بۆ خوشک',
      title: 'لأحلى أخت وصديقة عمر',
      enTitle: 'For the Sweetest Sister',
      kuTitle: 'بۆ جوانترین خوشک و هاوڕێی تەمەن',
      subtitle: 'أجواء وردية فراولة مشرقة لهدايا الأخت اللي تضحك البيت وتفرح القلب.',
      enSubtitle: 'Bright strawberry-pink vibes for the sister who fills the home with laughter.',
      kuSubtitle: 'کەشێکی پەمەیی گەش بۆ دیاریی خوشک کە ماڵ پڕ دەکات لە پێکەنین و خۆشی.',
      giftNote: 'إلى أختي الحلوة ورفيقة روحي.. الله يديم ضحكتك وما يحرمني منك 🌸',
      enGiftNote: 'To my sweet sister and soul companion.. May your smile always shine 🌸',
      kuGiftNote: 'بۆ خوشکی شیرینم و هاوڕێی ڕۆحم.. خودا پێکەنینت هەمیشەیی بکات 🌸',
      category: 'accessories'
    },
    {
      id: 'brother',
      emoji: '💙',
      label: 'للأخ',
      enLabel: 'For Brother',
      kuLabel: 'بۆ برا',
      title: 'للأخ الغالي — ستايل عصري',
      enTitle: 'For Dear Brother — Modern Style',
      kuTitle: 'بۆ برای ئازیز — ستایلی مۆدێرن',
      subtitle: 'ثيم سماوي هادئ ومرتب مناسب لمفاجآت الأخوة وأعيادهم.',
      enSubtitle: 'Calm sky-blue theme tailored for brotherly surprises and celebrations.',
      kuSubtitle: 'ڕووکاری شینی ئاسمانیی ئارام و ڕێک، گونجاو بۆ سوپرایز و جەژنی براکان.',
      giftNote: 'إلى أخي العزيز وعزوتي.. كل عام وأنت بألف خير ونجاح 💙',
      enGiftNote: 'To my dear brother and pride.. Wishing you endless success and joy 💙',
      kuGiftNote: 'بۆ برای ئازیزم و سەربەرزیم.. هەموو ساڵێک بە خۆشی و سەرکەوتن بیت 💙',
      category: 'decor'
    },
    {
      id: 'friend',
      emoji: '🫶',
      label: 'للصديق',
      enLabel: 'For Friend',
      kuLabel: 'بۆ هاوڕێ',
      title: 'لأقرب صديق أو صديقة',
      enTitle: 'For Best Friend',
      kuTitle: 'بۆ نزیکترین هاوڕێ',
      subtitle: 'ألوان نعناعية مبهجة لهدايا الصداقة والذكريات اللي ما تنّسي.',
      enSubtitle: 'Cheerful mint & peach tones for friendship gifts and unforgettable memories.',
      kuSubtitle: 'ڕەنگی نەعنایی و قۆخیی دڵخۆشکەر بۆ دیاریی هاوڕێیەتی و یادگارییە لەبیرنەکراوەکان.',
      giftNote: 'إلى صديقي/صديقتي الغالية.. شكراً لأنك دائماً بجانبي، كل عام وأنت بخير 🫶',
      enGiftNote: 'To my dearest friend.. Thank you for always being by my side 🫶',
      kuGiftNote: 'بۆ هاوڕێی ئازیزم.. سوپاس کە هەمیشە لە لامیت، هەموو ساڵێک بە خۆشی بیت 🫶',
      category: 'plush'
    },
    {
      id: 'birthday',
      emoji: '🎂',
      label: 'أعياد الميلاد',
      enLabel: 'Birthdays',
      kuLabel: 'جەژنی لەدایکبوون',
      title: 'احتفل بعيد ميلادهم بأجمل بوكس!',
      enTitle: 'Celebrate Their Birthday in Style!',
      kuTitle: 'جەژنی لەدایکبوونیان بە جوانترین بۆکس پیرۆز بکە!',
      subtitle: 'ثيم احتفالي مبهج يجهز لك أجواء المفاجأة مع كارت تهنئة مجاني.',
      enSubtitle: 'Festive celebration theme ready for surprises with a complimentary greeting card.',
      kuSubtitle: 'ڕووکاری ئاهەنگگێڕانی خۆش بۆ سوپرایز لەگەڵ کارتی پیرۆزبایی بێبەرامبەر.',
      giftNote: 'عيد ميلاد سعيد! أتمنى لك سنة مليانة فرح ونجاح ومفاجآت حلوة 🎂',
      enGiftNote: 'Happy Birthday! Wishing you a year full of joy, success, and sweet surprises 🎂',
      kuGiftNote: 'جەژنی لەدایکبوونت پیرۆز بێت! هیوای ساڵێکی پڕ لە خۆشی و سەرکەوتنت بۆ دەخوازم 🎂',
      category: 'kitty'
    }
  ];

  function getSavedOccasion() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (OCCASIONS.some(o => o.id === saved)) return saved;
    } catch (_) {}
    return 'default';
  }

  function applyOccasion(id, announce) {
    const occ = OCCASIONS.find(o => o.id === id) || OCCASIONS[0];
    const en = isEn();
    const ku = isKu();
    document.documentElement.dataset.occasion = occ.id;
    try {
      localStorage.setItem(STORAGE_KEY, occ.id);
    } catch (_) {}

    const strip = document.getElementById('occasionsStrip');
    if (strip) {
      strip.querySelectorAll('.occasion-pill').forEach(btn => {
        const active = btn.dataset.occasionId === occ.id;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
        const item = OCCASIONS.find(o => o.id === btn.dataset.occasionId);
        const lb = btn.querySelector('.occasion-pill-label');
        if (item && lb) lb.textContent = en ? item.enLabel : (ku ? item.kuLabel : item.label);
      });
    }

    const eyebrow = document.querySelector('#occasionsSection .occasions-eyebrow');
    const secTitle = document.querySelector('#occasionsSection .occasions-title');
    if (eyebrow) eyebrow.textContent = en ? 'Pick your occasion & transform the store ✨' : (ku ? 'بۆنەکەت هەڵبژێرە و کەشی فرۆشگا بگۆڕە ✨' : 'اختر مناسبتك وغيّر جو المتجر ✨');
    if (secTitle) secTitle.textContent = en ? 'Special Occasions' : (ku ? 'بۆنە تایبەتەکان' : 'المناسبات الخاصة');

    const resetBtn = document.getElementById('occasionResetBtn');
    if (resetBtn) {
      resetBtn.hidden = occ.id === 'default';
      resetBtn.textContent = en ? 'Default Theme ↺' : (ku ? 'دۆخی بنەڕەتی ↺' : 'الوضع الأصلي ↺');
    }

    const bannerIcon = document.getElementById('occasionBannerIcon');
    const bannerTitle = document.getElementById('occasionBannerTitle');
    const bannerSub = document.getElementById('occasionBannerSubtitle');
    const noteBtn = document.getElementById('occasionNoteBtn');
    const shopBtn = document.getElementById('occasionShopBtn');

    if (bannerIcon) {
      bannerIcon.replaceChildren();
      const bImg = document.createElement('img');
      bImg.src = `assets/occasions-kawaii/${occ.id}.webp`;
      bImg.alt = en ? occ.enLabel : (ku ? occ.kuLabel : occ.label);
      bImg.className = 'occasion-banner-img';
      bImg.width = 40;
      bImg.height = 40;
      bImg.decoding = 'async';
      bannerIcon.append(bImg);
    }
    if (bannerTitle) bannerTitle.textContent = en ? occ.enTitle : (ku ? occ.kuTitle : occ.title);
    if (bannerSub) bannerSub.textContent = en ? occ.enSubtitle : (ku ? occ.kuSubtitle : occ.subtitle);
    if (noteBtn) {
      noteBtn.hidden = !occ.giftNote;
      noteBtn.textContent = en ? 'Add ready greeting note' : (ku ? 'زیادکردنی نامەی پیرۆزبایی ئامادە' : 'أضف عبارة تهنئة جاهزة');
    }
    if (shopBtn) {
      shopBtn.dataset.targetCategory = occ.category;
      shopBtn.textContent = en ? 'Browse suggested gifts' : (ku ? 'گەڕان لە دیارییە پێشنیارکراوەکان' : 'تصفح الهدايا المقترحة');
    }

    if (announce && typeof window.showToast === 'function') {
      const msg = occ.id === 'default'
        ? (en ? 'Switched back to Kiav classic theme' : (ku ? 'گەڕایەوە بۆ ڕووکاری کلاسیکی کیاڤ' : 'تم الرجوع إلى ثيم كَـاڤ الأصلي'))
        : (en ? `Activated theme: ${occ.enLabel} ${occ.emoji}` : (ku ? `ڕووکار چالاککرا: ${occ.kuLabel} ${occ.emoji}` : `تم تفعيل ثيم: ${occ.label} ${occ.emoji}`));
      window.showToast(msg, 'sparkles');
    }
  }

  function mountOccasions() {
    if (document.getElementById('occasionsSection')) {
      applyOccasion(getSavedOccasion(), false);
      return;
    }

    const categorySection = document.querySelector('section[aria-label="أقسام المتجر"]');
    const target = categorySection || document.getElementById('heroSection');
    if (!target) return;

    const section = document.createElement('section');
    section.id = 'occasionsSection';
    section.className = 'occasions-section scroll-mt-24';
    section.setAttribute('aria-label', 'المناسبات الخاصة وثيمات المتجر');

    const header = document.createElement('div');
    header.className = 'occasions-header';
    const titleWrap = document.createElement('div');
    const eyebrow = document.createElement('span');
    eyebrow.className = 'occasions-eyebrow';
    eyebrow.textContent = 'اختر مناسبتك وغيّر جو المتجر ✨';
    const title = document.createElement('h2');
    title.className = 'occasions-title';
    title.textContent = 'المناسبات الخاصة';
    titleWrap.append(eyebrow, title);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'occasionResetBtn';
    resetBtn.className = 'occasions-reset';
    resetBtn.textContent = 'الوضع الأصلي ↺';
    resetBtn.addEventListener('click', () => applyOccasion('default', true));
    header.append(titleWrap, resetBtn);

    const strip = document.createElement('div');
    strip.id = 'occasionsStrip';
    strip.className = 'occasions-strip';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'ثيمات المناسبات');

    OCCASIONS.forEach(occ => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'occasion-pill';
      btn.dataset.occasionId = occ.id;
      const img = document.createElement('img');
      img.src = `assets/occasions-kawaii/${occ.id}.webp`;
      img.alt = occ.label;
      img.className = 'occasion-pill-img';
      img.width = 52;
      img.height = 52;
      img.loading = 'lazy';
      img.decoding = 'async';
      const lb = document.createElement('span');
      lb.className = 'occasion-pill-label';
      lb.textContent = occ.label;
      btn.append(img, lb);
      btn.addEventListener('click', () => applyOccasion(occ.id, true));
      strip.append(btn);
    });

    const banner = document.createElement('div');
    banner.className = 'occasion-banner';

    const main = document.createElement('div');
    main.className = 'occasion-banner-main';
    const icon = document.createElement('div');
    icon.id = 'occasionBannerIcon';
    icon.className = 'occasion-banner-icon';
    icon.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('div');
    copy.className = 'occasion-banner-copy';
    const bTitle = document.createElement('h3');
    bTitle.id = 'occasionBannerTitle';
    const bSub = document.createElement('p');
    bSub.id = 'occasionBannerSubtitle';
    copy.append(bTitle, bSub);
    main.append(icon, copy);

    const actions = document.createElement('div');
    actions.className = 'occasion-banner-actions';

    const shopBtn = document.createElement('button');
    shopBtn.type = 'button';
    shopBtn.id = 'occasionShopBtn';
    shopBtn.className = 'occasion-cta-primary';
    shopBtn.textContent = 'تصفح الهدايا المقترحة';
    const FEMININE_RE = /(كيتي|بنات|وردي|زهري|أنثوي|مكياج|حقيبة|شنطة|قلادة|سوار|دمية|عروسة|فراشة|hello\s*kitty|pink|girl|princess)/i;
    const MASCULINE_RE = /(ساعة|محفظة|عطر\s*رجالي|قلم|رجالي|أب|أخ|مكتب)/i;

    window.KiavFilterByOccasion = function (product, occId) {
      if (!product) return false;
      const occ = OCCASIONS.find(o => o.id === occId);
      if (!occ || occ.id === 'default') return true;
      if (occ.id === 'brother' || occ.id === 'fathers') {
        if (['kitty', 'bags', 'accessories', 'plush'].includes(product.category)) return false;
        const text = `${product.title || ''} ${product.description || ''}`;
        if (FEMININE_RE.test(text)) return false;
        return MASCULINE_RE.test(text);
      }
      return occ.category === 'all' || product.category === occ.category;
    };

    shopBtn.addEventListener('click', () => {
      const catId = shopBtn.dataset.targetCategory || 'all';
      const activeId = document.documentElement.dataset.occasion || 'default';
      const occ = OCCASIONS.find(o => o.id === activeId) || OCCASIONS[0];
      const en = isEn();
      if (typeof state !== 'undefined' && typeof renderCategories === 'function' && typeof renderProducts === 'function') {
        state.searchQuery = '';
        if (typeof syncSearchInputs === 'function') syncSearchInputs('');
        state.activeOccasion = occ.id;
        state.filterMode = occ.id === 'default' ? 'all' : 'occasion';
        state.activeCategory = occ.id === 'default' ? 'all' : catId;
        renderCategories();
        renderProducts();
      }
      const grid = document.getElementById('productsGrid');
      const hasResults = grid && grid.querySelectorAll('article, .product-card').length > 0;
      if (typeof window.showToast === 'function') {
        if (!hasResults) {
          window.showToast(
            en
              ? `No gifts are currently available for "${occ.enLabel}". Try another occasion or browse all gifts.`
              : `لا توجد هدايا مخصصة متوفرة حالياً لـ "${occ.label}". يمكنك اختيار مناسبة أخرى أو تصفح كل الهدايا.`,
            'alert-circle'
          );
        } else if (occ.id !== 'default') {
          window.showToast(
            en
              ? `Showing suggested gifts for: ${occ.enLabel}`
              : `تم عرض الهدايا المقترحة لـ: ${occ.label}`,
            'sparkles'
          );
        }
      }
      document.getElementById('productsSection')?.scrollIntoView({ behavior: 'smooth' });
    });

    const noteBtn = document.createElement('button');
    noteBtn.type = 'button';
    noteBtn.id = 'occasionNoteBtn';
    noteBtn.className = 'occasion-cta-secondary';
    noteBtn.textContent = 'أضف عبارة تهنئة للطلب';
    noteBtn.addEventListener('click', () => {
      const activeId = document.documentElement.dataset.occasion || 'default';
      const occ = OCCASIONS.find(o => o.id === activeId);
      const notesInput = document.getElementById('orderGiftNotes');
      if (occ && occ.giftNote && notesInput) {
        notesInput.value = occ.giftNote;
        if (typeof window.showToast === 'function') {
          window.showToast('تمت إضافة عبارة التهنئة إلى ملاحظات طلبك! 💌', 'sparkles');
        }
      }
    });

    actions.append(shopBtn, noteBtn);
    banner.append(main, actions);
    section.append(header, strip, banner);
    target.insertAdjacentElement('afterend', section);

    applyOccasion(getSavedOccasion(), false);
  }

  // Apply saved theme immediately to avoid flash on page load
  document.documentElement.dataset.occasion = getSavedOccasion();

  window.KiavOccasions = {
    list: OCCASIONS,
    apply: applyOccasion,
    current: () => document.documentElement.dataset.occasion || 'default'
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountOccasions);
  } else {
    mountOccasions();
  }

  new MutationObserver(() => {
    applyOccasion(getSavedOccasion(), false);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
