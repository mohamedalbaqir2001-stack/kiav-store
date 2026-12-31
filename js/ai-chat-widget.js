(function () {
  if (document.getElementById('kiavAiChatRoot')) return;

  const getLang = () => {
    const l = (document.documentElement.lang || localStorage.getItem('kiav_lang') || 'ar').toLowerCase();
    return ['ar', 'ku', 'en'].includes(l) ? l : 'ar';
  };

  const T = {
    ar: {
      title: 'مساعد كاف ستور الذكي',
      sub: 'رد فوري على مدار الساعة',
      placeholder: 'اكتب سؤالك هنا...',
      send: 'إرسال',
      welcome: 'أهلاً بك في Kiav Store! اسألني عن التوصيل، الأسعار، أو طريقة الطلب.',
      chips: ['أسعار التوصيل', 'كيف أطلب؟', 'تواصل واتساب']
    },
    ku: {
      title: 'یارمەتیدەری زیرەکی Kiav Store',
      sub: 'وەڵامی خێرا ٢٤/٧',
      placeholder: 'پرسیارەکەت لێرە بنووسە...',
      send: 'ناردن',
      welcome: 'بەخێربێیت بۆ Kiav Store! پرسیار دەربارەی گەیاندن، نرخ، یان داواکردن بکە.',
      chips: ['نرخی گەیاندن', 'چۆن داوا بکەم؟', 'واتسئەپ']
    },
    en: {
      title: 'Kiav Store AI Assistant',
      sub: 'Instant 24/7 replies',
      placeholder: 'Ask a question...',
      send: 'Send',
      welcome: 'Welcome to Kiav Store! Ask me about delivery, prices, or how to order.',
      chips: ['Delivery info', 'How to order?', 'WhatsApp']
    }
  };

  const style = document.createElement('style');
  style.textContent = `
    #kiavAiChatRoot { position: fixed; bottom: 20px; right: 20px; z-index: 9998; font-family: inherit; display: flex; flex-direction: column; align-items: flex-end; }
    #kiavAiToggle { width: 54px; height: 54px; border-radius: 50%; border: 2px solid rgba(255,255,255,.35); background: linear-gradient(135deg, #f472b6, #db2777); color: #fff; box-shadow: 0 10px 28px rgba(219,39,119,.38); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform .2s, box-shadow .2s; }
    #kiavAiToggle:hover { transform: translateY(-2px) scale(1.06); box-shadow: 0 14px 32px rgba(219,39,119,.48); }
    #kiavAiBox { display: none; width: 330px; max-width: calc(100vw - 32px); height: 430px; background: #fff; color: #1f2937; border-radius: 18px; box-shadow: 0 16px 40px rgba(0,0,0,.18); overflow: hidden; flex-direction: column; margin-bottom: 12px; border: 1px solid rgba(236,72,153,.2); }
    html.dark #kiavAiBox, body.dark #kiavAiBox { background: #18181b; color: #f4f4f5; border-color: rgba(244,114,182,.25); }
    #kiavAiBox.open { display: flex; }
    .kiav-ai-head { background: linear-gradient(135deg, #f472b6, #ec4899); color: #fff; padding: 12px 14px; display: flex; align-items: center; justify-content: space-between; }
    .kiav-ai-msgs { flex: 1; padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
    .kiav-ai-msg { max-width: 85%; padding: 8px 12px; border-radius: 14px; line-height: 1.5; word-break: break-word; }
    .kiav-ai-msg.bot { align-self: flex-start; background: #fdf2f8; color: #1f2937; border-bottom-left-radius: 4px; }
    html.dark .kiav-ai-msg.bot, body.dark .kiav-ai-msg.bot { background: #27272a; color: #f4f4f5; }
    .kiav-ai-msg.user { align-self: flex-end; background: #ec4899; color: #fff; border-bottom-right-radius: 4px; }
    .kiav-ai-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 12px 8px; }
    .kiav-ai-chip { font-size: 11px; padding: 4px 10px; border-radius: 999px; border: 1px solid #f9a8d4; background: transparent; color: #db2777; cursor: pointer; }
    html.dark .kiav-ai-chip, body.dark .kiav-ai-chip { color: #f472b6; border-color: #831843; }
    .kiav-ai-form { display: flex; gap: 6px; padding: 10px; border-top: 1px solid rgba(0,0,0,.08); }
    html.dark .kiav-ai-form, body.dark .kiav-ai-form { border-color: rgba(255,255,255,.1); }
    .kiav-ai-form input { flex: 1; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 10px; font-size: 13px; background: transparent; color: inherit; outline: none; }
    .kiav-ai-form button { background: #ec4899; color: #fff; border: none; border-radius: 10px; padding: 0 14px; font-size: 13px; cursor: pointer; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'kiavAiChatRoot';
  const lang = getLang();
  const t = T[lang];

  root.innerHTML = `
    <div id="kiavAiBox" role="dialog" aria-label="${t.title}">
      <div class="kiav-ai-head">
        <div>
          <div style="font-weight:700;font-size:14px">${t.title}</div>
          <div style="font-size:11px;opacity:.9">${t.sub}</div>
        </div>
        <button id="kiavAiClose" type="button" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">✕</button>
      </div>
      <div class="kiav-ai-msgs" id="kiavAiMsgs">
        <div class="kiav-ai-msg bot">${t.welcome}</div>
      </div>
      <div class="kiav-ai-chips" id="kiavAiChips">
        ${t.chips.map(c => `<button type="button" class="kiav-ai-chip">${c}</button>`).join('')}
      </div>
      <form class="kiav-ai-form" id="kiavAiForm">
        <input id="kiavAiInput" type="text" placeholder="${t.placeholder}" autocomplete="off" />
        <button type="submit">${t.send}</button>
      </form>
    </div>
    <button id="kiavAiToggle" type="button" aria-label="${t.title}">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
        <path d="M12 8v4M10 10h4" stroke-width="2"/>
      </svg>
    </button>
  `;
  document.body.appendChild(root);

  const box = document.getElementById('kiavAiBox');
  const msgs = document.getElementById('kiavAiMsgs');
  const input = document.getElementById('kiavAiInput');
  const visitorId = localStorage.getItem('kiav_visitor_id') || ('v_' + Math.random().toString(36).slice(2, 10));
  localStorage.setItem('kiav_visitor_id', visitorId);

  document.getElementById('kiavAiToggle').onclick = () => box.classList.toggle('open');
  document.getElementById('kiavAiClose').onclick = () => box.classList.remove('open');

  const sendMsg = async (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    const u = document.createElement('div');
    u.className = 'kiav-ai-msg user';
    u.textContent = clean;
    msgs.appendChild(u);
    msgs.scrollTop = msgs.scrollHeight;
    input.value = '';
    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: clean, lang: getLang(), visitorId })
      });
      const data = await res.json();
      const b = document.createElement('div');
      b.className = 'kiav-ai-msg bot';
      b.textContent = (data && data.reply) || '...';
      msgs.appendChild(b);
      msgs.scrollTop = msgs.scrollHeight;
    } catch {
      const b = document.createElement('div');
      b.className = 'kiav-ai-msg bot';
      b.textContent = 'تعذر الاتصال حالياً، جرب مجدداً.';
      msgs.appendChild(b);
    }
  };

  document.getElementById('kiavAiForm').onsubmit = (e) => {
    e.preventDefault();
    sendMsg(input.value);
  };
  document.getElementById('kiavAiChips').onclick = (e) => {
    if (e.target.classList.contains('kiav-ai-chip')) sendMsg(e.target.textContent);
  };
})();
