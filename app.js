'use strict';
/* شريف — مشاهدة أفلام من مكتبات الملك العام (Internet Archive) */
(function () {
  const IA = 'https://archive.org';
  const BLOCK = /\b(porn\w*|xxx|erotic\w*|erotica|sexploit\w*|nude|nudist\w*|hentai|hardcore|softcore|fetish\w*|nsfw|sex|sexy|sexual|striptease|burlesque|nudie|girlie|orgy|bawdy)\b/i;
  const FMT = 'mediatype:movies AND format:(MPEG4 OR "h.264") AND year:[1900 TO 1969]';
  const FEATURE = FMT + ' AND collection:feature_films';
  const ANY = FMT + ' AND (collection:feature_films OR collection:silent_films OR collection:animationandcartoons OR collection:classic_tv OR collection:short_films)';

  const ROWS = [
    { t: 'الأكثر مشاهدة', q: FEATURE },
    { t: 'نوار وجريمة', q: FEATURE + ' AND subject:(noir OR crime OR detective OR mystery)' },
    { t: 'رعب', q: FEATURE + ' AND subject:(horror OR monster)' },
    { t: 'خيال علمي', q: FEATURE + ' AND subject:("science fiction" OR space OR "sci-fi" OR aliens)' },
    { t: 'كوميديا', q: FEATURE + ' AND subject:(comedy OR "romantic comedy")' },
    { t: 'مغامرة وأكشن', q: FEATURE + ' AND subject:(adventure OR action OR western OR war)' },
    { t: 'دراما', q: FEATURE + ' AND subject:drama' },
    { t: 'عائلة وأطفال', q: FEATURE + ' AND subject:(family OR children OR animation OR fantasy)' },
    { t: 'أفلام صامتة', q: FMT + ' AND year:[1900 TO 1935] AND collection:silent_films' },
    { t: 'رسوم متحركة', q: FMT + ' AND collection:animationandcartoons' },
    { t: 'مسلسلات وحلقات قديمة', q: FMT + ' AND collection:classic_tv' },
    { t: 'أفلام قصيرة', q: FMT + ' AND collection:short_films' }
  ];

  const HERO_IDS = [
    'his_girl_friday', 'house_on_haunted_hill_ipod', 'Charade_1953', 'CarnivalofSouls',
    'Detour', 'TheStranger_0', 'MyManGodfrey1936', 'The_General_Buster_Keaton',
    'Nosferatu_most_complete_version_93_mins.', 'ThePhantomoftheOpera', 'meet_john_doe',
    'BeatTheDevil1953', 'TheLastManOnEarth_72', 'doa_ipod'
  ];

  /* الطرق المجانية أولاً — كل واحدة اتجربت من غير حساب (8 ديسمبر 2026) */
  const FREE_SERVICES = [
    { n: 'يوتيوب', tag: 'أفلام كاملة من قنوات رسمية · بإعلانات · من غير حساب', u: q => 'https://www.youtube.com/results?search_query=' + enc(q + ' full movie') },
    { n: 'شاهد — قسم «مجاناً»', tag: 'بإعلانات · من غير اشتراك ولا تسجيل دخول', u: q => 'https://shahid.mbc.net/ar/search?term=' + enc(q) }
  ];

  /* خدمات محتاجة حساب أو فلوس — سطر صغير تحت، مش بتتقدم على المجاني */
  const PAID_SERVICES = [
    { n: 'شاهد VIP', u: q => 'https://shahid.mbc.net/ar/search?term=' + enc(q) },
    { n: 'نتفليكس', u: q => 'https://www.netflix.com/search?q=' + enc(q) },
    { n: 'OSN+', u: q => 'https://www.osnplus.com/search?q=' + enc(q) },
    { n: 'Prime Video', u: q => 'https://www.primevideo.com/search?phrase=' + enc(q) },
    { n: 'Apple TV', u: q => 'https://tv.apple.com/eg/search?term=' + enc(q) },
    { n: 'STARZPLAY', u: q => 'https://starzplay.com/en/search?q=' + enc(q) },
    { n: 'WATCH IT', u: q => 'https://watchit.com/search?q=' + enc(q) },
    { n: 'Viu', u: q => 'https://watch.viu.com/ott/eg/ar/search?keyword=' + enc(q) }
  ];

  function whereToWatchHTML(q) {
    const free = FREE_SERVICES.map(s =>
      '<a href="' + esc(s.u(q)) + '" target="_blank" rel="noopener">' +
      '<span>' + esc(s.n) + '<small>' + esc(s.tag) + '</small></span>' +
      '<b class="free">مجاني</b></a>').join('');
    const paid = PAID_SERVICES.map(s =>
      '<a href="' + esc(s.u(q)) + '" target="_blank" rel="noopener">' + esc(s.n) + '</a>').join('');
    return '<div class="panel"><h2>شوفه مجانًا، من غير اشتراك</h2>' +
      '<p class="sub">مفيش نسخة مجانية من «' + esc(q) + '» عندنا في المكتبة. دي أقرب طرق قانونية — المجاني الأول.</p>' +
      '<div class="svc">' + free + '</div>' +
      '<div class="paidline"><span>أو بفلوس (اشتراك أو إيجار):</span>' + paid + '</div></div>';
  }

  async function wikiInfo(q) {
    const q2 = enc(q + ' film television series');
    const base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts|langlinks&exintro=1&explaintext=1&exsentences=3&lllang=ar&generator=search&gsrsearch=' + q2 + '&gsrlimit=1';
    let en = null, arTitle = null;
    try {
      const r = await fetch(base);
      if (r.ok) {
        const j = await r.json();
        const pages = j.query && j.query.pages;
        if (pages) {
          const p = pages[Object.keys(pages)[0]];
          if (p) {
            en = { title: p.title, text: String(p.extract || '').replace(/\s+/g, ' ').trim().slice(0, 300) };
            if (p.langlinks && p.langlinks[0] && p.langlinks[0]['*']) arTitle = p.langlinks[0]['*'];
          }
        }
      }
    } catch (e) { }
    let ar = null;
    if (arTitle) {
      try {
        const r2 = await fetch('https://ar.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=extracts&exintro=1&explaintext=1&exsentences=2&redirects=1&titles=' + enc(arTitle));
        if (r2.ok) {
          const j2 = await r2.json();
          const pages2 = j2.query && j2.query.pages;
          if (pages2) {
            const p2 = pages2[Object.keys(pages2)[0]];
            if (p2 && p2.extract) ar = { title: p2.title, text: String(p2.extract).replace(/\s+/g, ' ').trim().slice(0, 220) };
          }
        }
      } catch (e) { }
    }
    return { en: en, ar: ar };
  }

  function genreMatch(text) {
    const t = String(text || '').toLowerCase();
    if (/horror|slasher|zombie|haunted/.test(t)) return { q: 'subject:(horror OR monster)', label: 'رعب' };
    if (/science fiction|sci-fi|dystopian|space opera/.test(t)) return { q: 'subject:("science fiction" OR space)', label: 'خيال علمي' };
    if (/thriller|crime|detective|mystery|heist|gangster/.test(t)) return { q: 'subject:(crime OR noir OR detective OR mystery)', label: 'جريمة وإثارة' };
    if (/western/.test(t)) return { q: 'subject:(western)', label: 'غربي (وسترن)' };
    if (/romance|romantic/.test(t)) return { q: 'subject:(romance)', label: 'رومانسي' };
    if (/teen|high school|adolescen|coming of age/.test(t)) return { q: 'subject:(drama OR "coming of age") AND subject:(teen OR youth OR school)', label: 'دراما' };
    if (/sitcom|comedy|comedic/.test(t)) return { q: 'subject:(comedy)', label: 'كوميديا' };
    if (/animated|animation|cartoon/.test(t)) return { q: 'collection:animationandcartoons', label: 'رسوم متحركة' };
    if (/war|military|battle/.test(t)) return { q: 'subject:(war)', label: 'حربي' };
    if (/adventure|action|spy/.test(t)) return { q: 'subject:(adventure OR action)', label: 'أكشن ومغامرة' };
    if (/fantasy/.test(t)) return { q: 'subject:(fantasy)', label: 'فانتازيا' };
    if (/drama/.test(t)) return { q: 'subject:(drama)', label: 'دراما' };
    return { q: 'subject:(drama)', label: 'دراما' };
  }

  function stripCards() {
    return new Array(4).fill('<div class="card"><div class="ph skel"></div></div>').join('');
  }

  const view = document.getElementById('view');
  const tabsEl = document.getElementById('tabs');
  const toastEl = document.getElementById('toast');
  const topEl = document.getElementById('top');

  /* ---------- tiny helpers ---------- */
  function cleanTitle(t) {
    return String(t || '')
      .replace(/\s*\([^)]*(complete|clearer|restored|remaster|version|full|colorized|hd|dvd|rip|better|quality|uncut|edition)[^)]*\)/gi, '')
      .replace(/\s*\((19|20)\d\d\)\s*$/, '')
      .replace(/\s{2,}/g, ' ').replace(/[\s\-–]+$/, '').trim();
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const strip = s => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  const enc = s => encodeURIComponent(String(s));

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };

  let toastTimer;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms || 2400);
  }

  function durText(sec) {
    sec = Math.round(sec || 0);
    if (!sec) return '';
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? h + 'س ' + m + 'د' : m + 'د';
  }
  function pct(p) { return Math.max(2, Math.min(100, Math.round((p || 0) * 100))); }

  /* ---------- cache ---------- */
  const TTL_SEARCH = 12 * 3600e3, TTL_META = 7 * 24 * 3600e3;
  async function cached(key, ttl, fn) {
    const c = LS.get(key);
    if (c && Date.now() - c.t < ttl) return c.v;
    const v = await fn();
    LS.set(key, { t: Date.now(), v: v });
    return v;
  }

  /* ---------- archive.org ---------- */
  function keep(d) {
    const subj = Array.isArray(d.subject) ? d.subject.join(' ') : (d.subject || '');
    const desc = Array.isArray(d.description) ? d.description.join(' ') : (d.description || '');
    return !BLOCK.test([d.title, subj, desc].join(' '));
  }
  function norm(d) {
    const desc = Array.isArray(d.description) ? d.description.join(' ') : d.description;
    return {
      id: d.identifier,
      title: cleanTitle(strip(d.title)) || d.identifier,
      year: String(d.year || '').slice(0, 4),
      subj: (Array.isArray(d.subject) ? d.subject : String(d.subject || '').split(';')).map(s => strip(s)).filter(Boolean).slice(0, 4),
      desc: strip(desc).slice(0, 900),
      poster: IA + '/services/img/' + enc(d.identifier)
    };
  }
  async function iaSearch(query, rows, page, sort) {
    rows = rows || 18; page = page || 1;
    sort = sort === undefined ? 'downloads desc' : sort;
    const key = 'v3:q:' + query + ':' + rows + ':' + page + ':' + sort;
    return cached(key, TTL_SEARCH, async () => {
      const p = new URLSearchParams();
      p.set('q', query); p.set('rows', rows); p.set('page', page); p.set('output', 'json');
      ['identifier', 'title', 'year', 'subject', 'description', 'downloads'].forEach(f => p.append('fl[]', f));
      if (sort) p.append('sort[]', sort);
      const r = await fetch(IA + '/advancedsearch.php?' + p.toString(), { mode: 'cors' });
      if (!r.ok) throw new Error('search ' + r.status);
      const j = await r.json();
      const docs = ((j.response && j.response.docs) || []).filter(keep);
      return { total: (j.response && j.response.numFound) || 0, items: docs.map(norm) };
    });
  }

  function parseLen(v) {
    if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(String(v))) return parseFloat(v);
    const parts = String(v).split(':').map(Number);
    if (parts.some(isNaN)) return 0;
    return parts.reduce((a, b) => a * 60 + b, 0);
  }
  function rank(f) {
    const n = f.name.toLowerCase(), fm = (f.format || '').toLowerCase();
    if (/512kb/.test(n)) return 1;
    if (/\.ia\.mp4$/.test(n)) return 2;
    if (fm.indexOf('h.264') === 0) return 3;
    if (fm.indexOf('mpeg4') === 0) return 4;
    if (/\.mp4$/.test(n)) return 5;
    if (/\.webm$/.test(n)) return 6;
    return 9;
  }
  async function iaMeta(id) {
    return cached('v3:m:' + id, TTL_META, async () => {
      const r = await fetch(IA + '/metadata/' + enc(id), { mode: 'cors' });
      if (!r.ok) throw new Error('meta ' + r.status);
      const j = await r.json();
      const md = j.metadata || {};
      if (md['access-restricted-item'] === 'true' || md['access-restricted-item'] === true) throw new Error('restricted');
      const files = (j.files || []).filter(f => f.name && /\.(mp4|m4v|webm|ogv)$/i.test(f.name))
        .map(f => ({
          name: f.name,
          fmt: f.format || '',
          size: +f.size || 0,
          len: parseLen(f.length),
          url: IA + '/download/' + enc(id) + '/' + f.name.split('/').map(enc).join('/')
        }))
        .sort((a, b) => rank(a) - rank(b));
      if (!files.length) throw new Error('noplay');
      const subj = (Array.isArray(md.subject) ? md.subject : String(md.subject || '').split(';')).map(s => strip(s)).filter(Boolean);
      return {
        id: id,
        title: cleanTitle(strip(md.title)) || id,
        year: String(md.year || md.date || '').slice(0, 4),
        desc: strip(md.description).slice(0, 2000),
        creator: strip(Array.isArray(md.creator) ? md.creator.join(', ') : md.creator).slice(0, 120),
        subj: subj.slice(0, 6),
        len: files[0].len,
        files: files,
        poster: IA + '/services/img/' + enc(id),
        page: IA + '/details/' + enc(id)
      };
    });
  }

  /* ---------- personal lists ---------- */
  const getFav = () => LS.get('fav', []);
  function isFav(id) { return getFav().some(f => f.id === id); }
  function toggleFav(item) {
    let f = getFav();
    if (f.some(x => x.id === item.id)) { f = f.filter(x => x.id !== item.id); toast('اتشال من قائمتك'); }
    else { f.unshift({ id: item.id, title: item.title, poster: item.poster, year: item.year || '' }); toast('اتضاف لقائمتك'); }
    LS.set('fav', f.slice(0, 200));
    return isFav(item.id);
  }
  const getProg = () => LS.get('prog', {});
  function setProg(id, obj) { const p = getProg(); if (obj) p[id] = obj; else delete p[id]; LS.set('prog', p); }
  function continueList() {
    const p = getProg();
    return Object.keys(p).map(k => Object.assign({ id: k }, p[k]))
      .filter(x => x.p > 0.01 && x.p < 0.97 && x.at)
      .sort((a, b) => b.at - a.at).slice(0, 12);
  }

  /* ---------- card rendering ---------- */
  function cardHTML(it, extra) {
    const prog = getProg()[it.id];
    return '<a class="card" href="#/t/' + enc(it.id) + '">' +
      '<div class="ph"><img loading="lazy" decoding="async" src="' + esc(it.poster) + '" alt="" onerror="this.style.display=\'none\'">' +
      (it.year ? '<span class="badge">' + esc(it.year) + '</span>' : '') +
      (prog && prog.p > 0.01 ? '<div style="position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.22)"><div style="height:100%;width:' + pct(prog.p) + '%;background:#e11d2e"></div></div>' : '') +
      '</div><span class="cap" dir="auto">' + esc(it.title) + '</span></a>';
  }

  /* ---------- views ---------- */
  function skeletonRows(n) {
    let h = '';
    for (let i = 0; i < n; i++) {
      h += '<div class="row"><h2 class="skel" style="height:16px;width:130px;border-radius:6px;color:transparent">&nbsp;</h2><div class="strip">';
      for (let j = 0; j < 4; j++) h += '<div class="card"><div class="ph skel"></div></div>';
      h += '</div></div>';
    }
    return h;
  }

  async function viewHome() {
    setTab('home');
    topEl.style.display = '';
    const cw = continueList();
    view.innerHTML =
      '<section id="hero"><div class="bg skel"></div><div class="inner">' +
      '<h1 class="skel" style="height:26px;width:60%;border-radius:8px;color:transparent">&nbsp;</h1>' +
      '<div class="meta skel" style="height:14px;width:40%;border-radius:6px;color:transparent">&nbsp;</div>' +
      '</div></section>' +
      (cw.length ? '<div class="row" id="row-cont"><h2>كمّل من حيث ما وقفت</h2><div class="strip">' + cw.map(x => cardHTML(x)).join('') + '</div></div>' : '') +
      '<div id="rows">' + skeletonRows(4) + '</div>' +
      '<div class="note" style="text-align:center;padding-top:18px">كل الأفلام من مكتبة Internet Archive ومصنّفة ملك عام.<br>التطبيق مش بيستضيف أي محتوى، بيشغّله من المصدر مباشرة.</div>';

    let first = null, heroFallback = null;
    const rowsBox = document.getElementById('rows');
    rowsBox.innerHTML = '';
    paintHeroDefault().then(ok => { if (!ok && heroFallback) paintHero(heroFallback); });
    const queue = ROWS.slice();
    let stop = false;

    async function worker() {
      while (queue.length && !stop) {
        const row = queue.shift();
        const box = document.createElement('div');
        box.className = 'row';
        box.innerHTML = '<h2>' + esc(row.t) + '</h2><div class="strip">' + new Array(4).fill('<div class="card"><div class="ph skel"></div></div>').join('') + '</div>';
        rowsBox.appendChild(box);
        try {
          const res = await iaSearch(row.q, 18, 1);
          if (!res.items.length) { box.remove(); continue; }
          if (!first) { first = res.items[0]; if (!heroFallback) heroFallback = res.items[0]; }
          const strip = box.querySelector('.strip');
          strip.innerHTML = res.items.map(it => cardHTML(it)).join('');
          const more = document.createElement('a');
          more.className = 'card'; more.href = '#/search/' + enc(row.q); more.style.display = 'grid'; more.style.placeItems = 'center';
          more.style.background = '#16161c'; more.style.color = '#c9c9d3'; more.style.fontSize = '12px';
          more.innerHTML = '<span style="padding:10px;text-align:center">شوف الكل<br>←</span>';
          strip.appendChild(more);
        } catch (e) {
          if (!first) { failState(e); stop = true; return; }
          box.remove();
        }
      }
    }
    await Promise.all([worker(), worker(), worker()]);
  }

  function paintHero(it) {
    const hero = document.getElementById('hero');
    if (!hero) return;
    hero.innerHTML = '<div class="bg" style="background-image:url(\'' + it.poster + '\')"></div>' +
      '<div class="inner"><h1 dir="auto">' + esc(it.title) + '</h1>' +
      '<div class="meta" dir="auto">' + esc([it.year, (it.subj || []).slice(0, 2).join(' • ')].filter(Boolean).join(' • ')) + '</div>' +
      '<p class="desc" dir="auto">' + esc(it.desc) + '</p>' +
      '<div class="hero-btns">' +
      '<a class="btn primary" href="#/w/' + enc(it.id) + '"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>شاهد الآن</a>' +
      '<a class="btn ghost" href="#/t/' + enc(it.id) + '">التفاصيل</a></div></div>';
  }

  async function paintHeroDefault() {
    const start = Math.floor(Date.now() / 864e5) % HERO_IDS.length;
    for (let i = 0; i < 3; i++) {
      const id = HERO_IDS[(start + i) % HERO_IDS.length];
      try {
        const m = await iaMeta(id);
        if (!document.getElementById('hero')) return true;
        paintHero({ id: m.id, title: m.title, year: m.year, subj: m.subj, desc: String(m.desc || '').slice(0, 260), poster: m.poster });
        return true;
      } catch (e) { }
    }
    return false;
  }

  function failState() {
    view.innerHTML = '<div class="empty"><div style="font-size:15px;color:#e6e6ee;margin-bottom:8px">مش قادر أوصل لمكتبة الأفلام</div>' +
      'اتأكد إن النت شغال وجرب تاني.<br><br>' +
      '<button class="btn ghost" onclick="location.reload()">حاول تاني</button></div>';
  }

  async function viewSearch(q) {
    setTab('search');
    topEl.style.display = '';
    q = q || '';
    view.innerHTML = '<div class="searchbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="q" type="search" enterkeyhint="search" placeholder="اسم الفيلم بالإنجليزي…" value="' + esc(q) + '" autocomplete="off"></div>' +
      '<p class="hint" id="hint">اكتب اسم فيلم أو ممثل، أو اختار من الأقسام تحت.</p>' +
      '<div id="results" class="grid"></div><div id="more" style="text-align:center;padding:0 16px 24px"></div>';

    const input = document.getElementById('q');
    const results = document.getElementById('results');
    const hint = document.getElementById('hint');
    const moreBox = document.getElementById('more');

    let page = 1, currentQ = q, seq = 0, done = false;

    function render(res, append) {
      if (!res.items.length && !append) {
        results.innerHTML = '';
        hint.textContent = '';
        showFallback(query);
        return;
      }
      hint.textContent = 'لقينا ' + res.total.toLocaleString('ar-EG') + ' نتيجة';
      const html = res.items.map(it => cardHTML(it)).join('');
      if (append) results.insertAdjacentHTML('beforeend', html);
      else results.innerHTML = html;
    }

    async function showFallback(query, weak) {
      moreBox.innerHTML = whereToWatchHTML(query) +
        '<div class="panel" style="border:0;padding-top:0"><h2>أفلام مجانية قريبة من «' + esc(query) + '»</h2>' +
        '<p class="sub" id="near-sub">بندور على حاجة بنفس الطعم تشتغل على طول في التطبيق…</p>' +
        '<div class="strip" id="near-strip">' + stripCards() + '</div></div>' +
        (weak && weak.length ? '<div class="panel" style="border:0;padding-top:0"><h2 style="font-size:13px;color:#9b9ba6;font-weight:600">نتايج تانية من المكتبة المجانية (يمكن مش اللي بتدور عليه)</h2><div class="strip">' + weak.map(it => cardHTML(it)).join('') + '</div></div>' : '');
      const info = await wikiInfo(query);
      const gm = genreMatch((info.en && info.en.text) || '');
      const strip = document.getElementById('near-strip');
      const sub = document.getElementById('near-sub');
      if (sub) sub.textContent = (info.ar && info.ar.text) ? info.ar.text : ('النوع: ' + gm.label);
      try {
        const res = await iaSearch(FMT + ' AND collection:feature_films AND ' + gm.q, 14, 1, 'downloads desc');
        let items = res.items;
        if (items.length < 6) {
          const extra = await iaSearch(FMT + ' AND collection:feature_films', 12, 1, 'downloads desc');
          const seen = {};
          items = items.concat(extra.items).filter(x => (seen[x.id] ? false : (seen[x.id] = 1)));
        }
        if (strip) {
          strip.innerHTML = items.length ? items.slice(0, 14).map(it => cardHTML(it)).join('')
            : '<div class="empty" style="padding:16px">مفيش حاجة قريبة منها في المكتبة المجانية.</div>';
        }
      } catch (e) { if (strip) strip.innerHTML = ''; }
    }

    async function run(query, append) {
      const my = ++seq;
      const raw = /mediatype:|collection:| AND /.test(query);
      const q1 = raw ? query : ANY + ' AND title:(' + query + ')';
      if (!append) results.innerHTML = new Array(6).fill('<div class="card"><div class="ph skel"></div></div>').join('');
      try {
        let res = await iaSearch(q1, 24, page, 'downloads desc');
        if (!raw && !append && !res.items.length && page === 1) {
          res = await iaSearch(ANY + ' AND (' + query + ')', 24, page, 'downloads desc');
        }
        if (my !== seq) return;
        render(res, append);
        done = res.items.length < 24;
        moreBox.innerHTML = done ? '' : '<button class="btn ghost" id="moreBtn">شوف المزيد</button>';
        const mb = document.getElementById('moreBtn');
        if (mb) mb.onclick = () => { page++; run(currentQ, true); };
        if (!append && !raw && res.items.length < 3) {
          const weak = res.items.slice(0, 6);
          results.innerHTML = '';
          hint.textContent = '';
          showFallback(query, weak);
        }
      } catch (e) {
        if (my !== seq) return;
        if (!append) failState(); else toast('تعذر تحميل المزيد');
      }
    }

    let t;
    input.addEventListener('input', () => {
      clearTimeout(t);
      const v = input.value.trim();
      t = setTimeout(() => {
        currentQ = v; page = 1; done = false;
        if (v.length < 2) { results.innerHTML = ''; hint.textContent = 'اكتب حرفين على الأقل.'; moreBox.innerHTML = ''; return; }
        try { history.replaceState(null, '', '#/search/' + enc(v)); } catch (e) { }
        results.innerHTML = '';
        run(v, false);
      }, 420);
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

    if (!q) {
      currentQ = FEATURE;
      run(currentQ, false);
      hint.textContent = 'مقترحات مشهورة';
      input.focus();
    } else {
      run(q, false);
    }
  }

  async function viewDetail(id) {
    setTab('');
    topEl.style.display = 'none';
    view.innerHTML = '<div class="detail-hero"><div class="bg skel"></div><div class="inner"><div class="poster skel"></div>' +
      '<div style="flex:1"><h1 class="skel" style="height:22px;border-radius:8px;color:transparent">&nbsp;</h1>' +
      '<div class="meta skel" style="height:13px;width:60%;border-radius:6px;color:transparent">&nbsp;</div></div></div></div>' +
      '<div class="actions"><span class="btn primary" style="opacity:.5">شاهد الآن</span></div>';

    let m;
    try { m = await iaMeta(id); }
    catch (e) {
      view.innerHTML = '<div class="wbar"><a class="icon-btn" href="#/" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a></div>' +
        '<div class="empty">الفيلم دا مش متاح للتشغيل من المكتبة.<br>جرب فيلم تاني.</div>';
      return;
    }
    const prog = getProg()[id];
    const pctTxt = prog && prog.p > 0.02 ? ' <span style="color:#e11d2e">• كمّل من ' + Math.round(prog.p * 100) + '%</span>' : '';
    document.title = m.title + ' — شريف';
    view.innerHTML =
      '<div class="detail-hero"><div class="bg" style="background-image:url(\'' + m.poster + '\')"></div>' +
      '<div class="inner"><img class="poster" src="' + esc(m.poster) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
      '<div style="flex:1"><h1 dir="auto">' + esc(m.title) + '</h1>' +
      '<p class="meta" dir="auto">' + esc([m.year, durText(m.len), m.creator].filter(Boolean).join(' • ')) + '</p>' +
      '<p class="meta">من مكتبة Internet Archive · ملك عام</p>' +
      '</div></div></div>' +
      '<div class="actions">' +
      '<a class="btn primary" href="#/w/' + enc(m.id) + '"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>' + (prog && prog.p > 0.02 ? 'كمّل المشاهدة' : 'شاهد الآن') + '</a>' +
      '<button class="btn ghost" id="favBtn" style="flex:0 0 auto;padding:13px 16px"><svg viewBox="0 0 24 24"><path d="M12 17.3l-6.2 3.7 1.6-7-5.4-4.7 7.1-.6L12 2l2.9 6.7 7.1.6-5.4 4.7 1.6 7z"/></svg></button>' +
      '</div>' +
      (m.subj.length ? '<div class="section"><div class="tags">' + m.subj.map(s => '<span class="tag">' + esc(s) + '</span>').join('') + '</div></div>' : '') +
      '<div class="section"><p id="dsc" dir="auto">' + esc(m.desc.slice(0, 420)) + (m.desc.length > 420 ? '…' : '') + '</p>' +
      (m.desc.length > 420 ? '<button class="btn ghost" id="moreDsc" style="padding:8px 14px;font-size:12.5px">المزيد</button>' : '') + '</div>' +
      '<div class="note">المصدر: <a href="' + esc(m.page) + '" target="_blank" rel="noopener">صفحة الفيلم على Internet Archive</a>' + pctTxt + '</div>' +
      '<div class="row" id="simRow" style="display:none"><h2>لو عجبك ده، جرّب ده</h2><div class="strip" id="simStrip">' + stripCards() + '</div></div>';

    const favBtn = document.getElementById('favBtn');
    const paintFav = () => { favBtn.style.color = isFav(id) ? '#e11d2e' : ''; favBtn.querySelector('svg').style.fill = isFav(id) ? '#e11d2e' : 'none'; };
    paintFav();
    favBtn.onclick = () => { toggleFav({ id: id, title: m.title, poster: m.poster, year: m.year }); paintFav(); };
    const md = document.getElementById('moreDsc');
    if (md) md.onclick = () => { document.getElementById('dsc').textContent = m.desc; md.remove(); };
    window.scrollTo(0, 0);
    loadSimilar(m);
  }

  async function viewWatch(id) {
    setTab('');
    topEl.style.display = 'none';
    let m;
    try { m = await iaMeta(id); }
    catch (e) {
      view.innerHTML = '<div class="empty">الفيلم دا مش متاح للتشغيل.</div>';
      return;
    }
    document.title = m.title + ' — شريف';
    let idx = 0;
    const saved = getProg()[id];
    view.innerHTML =
      '<div class="wbar"><a class="icon-btn" href="#/t/' + enc(id) + '" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>' +
      '<div class="title" dir="auto">' + esc(m.title) + '</div></div>' +
      '<div class="vwrap"><video id="v" controls playsinline preload="metadata" poster="' + esc(m.poster) + '" src="' + esc(m.files[0].url) + '"></video></div>' +
      '<div class="wmeta"><h1 dir="auto">' + esc(m.title) + '</h1>' +
      '<p class="meta" dir="auto">' + esc([m.year, durText(m.len), m.creator].filter(Boolean).join(' • ')) + '</p>' +
      '<div class="wrow">' +
      (m.files.length > 1 ? '<select class="select" id="qual">' + m.files.map((f, i) => '<option value="' + i + '">' + esc(qLabel(f, i)) + '</option>').join('') + '</select>' : '') +
      '<a class="select" href="' + esc(m.page) + '" target="_blank" rel="noopener">المصدر</a>' +
      '<button class="select" id="fav2">' + (isFav(id) ? 'في قائمتك' : 'أضف لقائمتك') + '</button>' +
      '</div>' +
      '<p class="note" style="padding:14px 0 0">التشغيل مباشر من Internet Archive. لو الفيلم وقف، جرب جودة تانية من القائمة.</p></div>';

    const v = document.getElementById('v');
    let last = 0;
    v.addEventListener('loadedmetadata', () => {
      if (saved && saved.t > 30 && v.duration && saved.t < v.duration - 20) {
        v.currentTime = saved.t;
        toast('بنكمل من حيث وقفت');
      }
    });
    v.addEventListener('timeupdate', () => {
      if (!v.duration) return;
      const now = Date.now();
      if (now - last < 4000) return;
      last = now;
      setProg(id, { t: v.currentTime, d: v.duration, p: v.currentTime / v.duration, title: m.title, poster: m.poster, year: m.year, at: now });
    });
    v.addEventListener('ended', () => { setProg(id, null); toast('خلصت الفيلم 👍'); });
    v.addEventListener('error', () => {
      if (idx + 1 < m.files.length) { idx++; v.src = m.files[idx].url; v.play().catch(() => { }); toast('بنغير الجودة…'); }
      else toast('المشاهدة مش شغالة على الملف دا دلوقتي');
    });
    const qual = document.getElementById('qual');
    if (qual) qual.onchange = () => {
      const t = v.currentTime; idx = +qual.value;
      v.src = m.files[idx].url;
      v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true });
      v.play().catch(() => { });
    };
    const fav2 = document.getElementById('fav2');
    fav2.onclick = () => { toggleFav({ id: id, title: m.title, poster: m.poster, year: m.year }); fav2.textContent = isFav(id) ? 'في قائمتك' : 'أضف لقائمتك'; };
  }
  function qLabel(f, i) {
    const mb = f.size ? Math.round(f.size / 1048576) + ' ميجا' : '';
    const tag = /512kb/i.test(f.name) ? 'خفيفة (موفّر)' : (/\.ia\.mp4$/i.test(f.name) || /h\.264/i.test(f.fmt) ? 'متوسطة' : 'أعلى جودة');
    return tag + (mb ? ' · ' + mb : '');
  }

  async function loadSimilar(m) {
    const subs = (m.subj || []).map(x => String(x).trim()).filter(x => x && !/^\d{4}$/.test(x) && x.length < 30).slice(0, 2);
    const gq = subs.length
      ? 'subject:(' + subs.map(x => '"' + x.replace(/"/g, '') + '"').join(' OR ') + ')'
      : genreMatch(m.desc).q;
    let items = [];
    try {
      const res = await iaSearch(FMT + ' AND collection:feature_films AND ' + gq, 16, 1, 'downloads desc');
      items = res.items.filter(x => x.id !== m.id);
    } catch (e) { }
    if (items.length < 4) {
      try {
        const res2 = await iaSearch(FMT + ' AND collection:feature_films', 12, 1, 'downloads desc');
        const seen = {};
        items = items.concat(res2.items.filter(x => x.id !== m.id));
        items = items.filter(x => (seen[x.id] ? false : (seen[x.id] = 1)));
      } catch (e) { }
    }
    const row = document.getElementById('simRow'), strip = document.getElementById('simStrip');
    if (!row || !strip) return;
    if (!items.length) { row.remove(); return; }
    strip.innerHTML = items.slice(0, 14).map(it => cardHTML(it)).join('');
    row.style.display = '';
  }

  /* ---------- تبويب «جديد»: يوتيوب بمشغّله الرسمي ---------- */
  /* لو عايز البحث في كل يوتيوب: حطّ مفتاح YouTube Data API v3 هنا */
  const YT_KEY = '';

  /* أفلام مختارة من قنوات يوتيوب، كلها اتأكدنا إن المشغّل الرسمي بيفتحها (oEmbed) — 8 ديسمبر 2026 */
  const CURATED = [
    { id: 'BBa_OHGmOPs', t: 'فتاتي الجمعة', o: 'His Girl Friday', y: 1940, g: 'كوميديا', ch: 'Artflix - Movie Classics' },
    { id: 'tap67KjjPu8', t: 'ديتور', o: 'Detour', y: 1945, g: 'نوار وجريمة', ch: 'Timeless Classic Movies' },
    { id: 'SLQc9kSkRmo', t: 'شاراد', o: 'Charade', y: 1963, g: 'إثارة وكوميديا', ch: 'Shout! Studios' },
    { id: 't38KCuicM3Y', t: 'اهزم الشيطان', o: 'Beat the Devil', y: 1953, g: 'جريمة وكوميديا', ch: 'BlimeyTV' },
    { id: 'H91BxkBXttE', t: 'بيت الموتى الأحياء', o: 'Night of the Living Dead', y: 1968, g: 'رعب', ch: 'Timeless Classic Movies' },
    { id: 'vNYg4YWkp0k', t: 'أرواح الكرنفال', o: 'Carnival of Souls', y: 1962, g: 'رعب', ch: 'Cult Cinema Classics' },
    { id: 'FC6jFoYm3xs', t: 'نوسفيراتو', o: 'Nosferatu', y: 1922, g: 'رعب صامت', ch: 'Timeless Classic Movies' },
    { id: 'enwB5zZfaV4', t: 'متروبوليس', o: 'Metropolis', y: 1927, g: 'خيال علمي', ch: 'VinFlix' },
    { id: 'luIuvnKjb6E', t: 'بلان 9 من الفضاء الخارجي', o: 'Plan 9 from Outer Space', y: 1957, g: 'خيال علمي', ch: 'Film Masters TV' },
    { id: 'aZ2CuqGkHZ8', t: 'دكان الرعب الصغير', o: 'The Little Shop of Horrors', y: 1960, g: 'كوميديا سوداء', ch: 'Cult Cinema Classics' },
    { id: 'D_UdtS-8QS0', t: 'الجنرال', o: 'The General', y: 1926, g: 'صامت ومغامرة', ch: 'Laurel & Hardy' },
    { id: 'gN5OLNaFk0I', t: 'شيرلوك جونيور', o: 'Sherlock Jr.', y: 1924, g: 'كوميديا صامتة', ch: 'Really Old Hollywood' },
    { id: 'ThlmJ1P0Zr0', t: 'الطفل', o: 'The Kid', y: 1921, g: 'صامت ودراما', ch: 'PhantomReel' }
  ];

  let ytApiPromise = null, ytPlayer = null;

  function iso2sec(s) {
    const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '');
    if (!m) return 0;
    return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
  }

  function loadYT() {
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(res => {
      window.onYouTubeIframeAPIReady = () => res();
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => res();
      document.head.appendChild(s);
    });
    return ytApiPromise;
  }

  function ytScore(v) {
    let s = 0;
    if (/official|studios|records|movies|films|classics|cinema|channel|tv/i.test(v.ch || '')) s += 3;
    if ((v.sec || 0) >= 1200) s += 2;
    if (/full (movie|film)|كامل|complete/i.test(v.t || '')) s += 1;
    return s;
  }

  async function ytApiSearch(q) {
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=25&q=' + enc(q) + '&key=' + YT_KEY);
    if (!r.ok) throw new Error('yt api');
    const j = await r.json();
    const items = (j.items || []).filter(x => x.id && x.id.videoId).map(x => ({
      id: x.id.videoId, t: x.snippet.title, o: x.snippet.title, ch: x.snippet.channelTitle, y: (x.snippet.publishedAt || '').slice(0, 4), g: 'يوتيوب', sec: 0
    }));
    try {
      const r2 = await fetch('https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=' + items.map(x => x.id).join(',') + '&key=' + YT_KEY);
      const j2 = await r2.json();
      const dur = {};
      (j2.items || []).forEach(v => { dur[v.id] = iso2sec(v.contentDetails && v.contentDetails.duration); });
      items.forEach(x => { x.sec = dur[x.id] || 0; });
    } catch (e) { /* المدد اختيارية */ }
    return items.sort((a, b) => ytScore(b) - ytScore(a));
  }

  function ytCard(v) {
    return '<a class="card" href="#/y/' + v.id + '"><div class="ph"><img src="https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg" alt="" loading="lazy">' +
      '<span class="badge yt">يوتيوب</span></div><div class="cap" dir="auto">' + esc(v.t) + '</div></a>';
  }

  function viewNew(q) {
    setTab('new');
    topEl.style.display = '';
    document.title = 'جديد من يوتيوب — شريف';
    q = q || '';
    view.innerHTML =
      '<div class="ytbar"><span class="ico"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' +
      '<div><b>جديد من يوتيوب</b><small>أفلام من قنوات يوتيوب، بتتشغّل جوّه التطبيق بمشغّل يوتيوب الرسمي. الإعلانات جزء من الفيديو وبتفضل زي ما هي.</small></div></div>' +
      '<div class="searchbar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="yq" type="search" enterkeyhint="search" placeholder="اسم الفيلم بالإنجليزي…" value="' + esc(q) + '" autocomplete="off"></div>' +
      '<p class="hint" id="yhint">بندور…</p><div id="yres" class="grid"></div><div class="note" id="ynote"></div>';

    const input = document.getElementById('yq');
    const res = document.getElementById('yres');
    const hint = document.getElementById('yhint');
    const note = document.getElementById('ynote');
    let seq = 0, timer = 0;

    async function run(term) {
      const my = ++seq;
      term = (term || '').trim();
      hint.textContent = 'بندور…';
      let items = [];
      if (YT_KEY && term) {
        try { items = await ytApiSearch(term); } catch (e) { items = []; }
        if (my !== seq) return;
      }
      const local = CURATED.filter(v => !term || (v.t + ' ' + v.o + ' ' + v.g).toLowerCase().indexOf(term.toLowerCase()) >= 0);
      if (YT_KEY && term) {
        items = items.concat(local.filter(l => !items.some(i => i.id === l.id)));
        hint.textContent = items.length ? 'نتايج من يوتيوب' : 'مفيش نتايج، جرّب كلمة تانية';
      } else {
        items = local;
        hint.textContent = !term ? 'أفلام مختارة، كلها بتتشغّل من غير حساب'
          : (items.length ? 'من القائمة المختارة' : 'مش في القائمة المختارة — كمّل البحث على يوتيوب');
      }
      if (my !== seq) return;
      res.innerHTML = items.map(ytCard).join('');
      note.innerHTML = (YT_KEY ? 'البحث من YouTube Data API الرسمي.'
        : 'البحث الشامل في كل يوتيوب محتاج مفتاح YouTube Data API رسمي. من غير مفتاح، البحث هنا جوّه القائمة المختارة — ') +
        '<a href="https://www.youtube.com/results?search_query=' + enc(term || 'full movie') + '" target="_blank" rel="noopener">كمّل البحث على يوتيوب</a>.';
    }

    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(input.value), 350); });
    run(q);
  }

  function viewYT(id) {
    setTab('new');
    topEl.style.display = 'none';
    const v = CURATED.filter(x => x.id === id)[0];
    const t = v ? v.t + ' (' + v.y + ')' : '';
    document.title = (t || 'يوتيوب') + ' — شريف';
    view.innerHTML =
      '<div class="wbar"><a class="icon-btn" href="#/new" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>' +
      '<div class="title" dir="auto">' + esc(t) + '</div></div>' +
      '<div class="vwrap"><div id="ytp"></div></div>' +
      '<div class="wmeta"><h1 dir="auto">' + esc(t) + '</h1>' +
      '<p class="meta">من يوتيوب' + (v ? ' · ' + esc(v.ch) : '') + ' · بيتشغّل بمشغّل يوتيوب الرسمي، والإعلانات زي ما هي</p>' +
      '<div class="wrow"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' + enc(id) + '">افتحه في يوتيوب</a></div></div>';
    loadYT().then(() => {
      if (!window.YT || !window.YT.Player) return;
      ytPlayer = new window.YT.Player('ytp', {
        videoId: id,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: { onReady: e => { try { e.target.playVideo(); } catch (_) { } } }
      });
    });
  }

  function viewList() {
    setTab('list');
    topEl.style.display = '';
    const fav = getFav(), cw = continueList();
    if (!fav.length && !cw.length) {
      view.innerHTML = '<div class="empty"><div style="font-size:15px;color:#e6e6ee;margin-bottom:6px">قائمتك فاضية</div>' +
        'افتح أي فيلم ودوس ♥ عشان تلاقيه هنا.<br><br><a class="btn ghost" href="#/">اتفرج على الأفلام</a></div>';
      return;
    }
    view.innerHTML =
      (cw.length ? '<div class="row"><h2>كمّل من حيث ما وقفت</h2><div class="strip">' + cw.map(x => cardHTML(x)).join('') + '</div></div>' : '') +
      (fav.length ? '<div class="row"><h2>قائمتك</h2><div class="grid">' + fav.map(x => cardHTML(x)).join('') + '</div></div>' : '');
  }

  function setTab(name) {
    Array.prototype.forEach.call(tabsEl.children, a => a.classList.toggle('on', a.dataset.tab === name));
  }

  /* ---------- router ---------- */
  let lastHomeScroll = 0;
  function route() {
    const h = location.hash.replace(/^#/, '') || '/';
    const parts = h.split('/').filter(Boolean);
    const kind = parts[0] || '';
    if (ytPlayer && ytPlayer.destroy) { try { ytPlayer.destroy(); } catch (e) { } ytPlayer = null; }
    document.title = 'شريف';
    if (kind === 'new') return viewNew(decodeURIComponent((parts[1] || '').replace(/\+/g, ' ')));
    if (kind === 'y') return viewYT(parts[1] || '');
    if (kind === 't') return viewDetail(decodeURIComponent(parts[1] || ''));
    if (kind === 'w') return viewWatch(decodeURIComponent(parts[1] || ''));
    if (kind === 'search') return viewSearch(decodeURIComponent((parts[1] || '').replace(/\+/g, ' ')));
    if (kind === 'list') return viewList();
    return viewHome();
  }
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

  const sb = document.getElementById('searchBtn');
  sb.onclick = () => { location.hash = '#/search'; };

  route();
})();
