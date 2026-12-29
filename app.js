/* 岁安 · 烟火签：交互、签文、签册与祝福卡 */
(function () {
  'use strict';

  var FORTUNES = window.FORTUNES || [];
  var reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STORE_KEY = 'suian_fireworks_fortune_v1';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var els = {
    app: $('#app'),
    hero: $('#hero'),
    subtitle: $('#heroSubtitle'),
    launchBtn: $('#launchBtn'),
    launchLabel: $('#launchLabel'),
    drawBtn: $('#drawBtn'),
    soundBtn: $('#soundBtn'),
    bookBtn: $('#bookBtn'),
    bookCount: $('#bookCount'),
    bottomBar: $('#bottomBar'),
    giftBtn: $('#giftBtn'),
    giftLabel: $('#giftLabel'),
    ownerOverlay: $('#ownerOverlay'),
    ownerTitle: $('#ownerTitle'),
    ownerDesc: $('#ownerDesc'),
    ownerForm: $('#ownerForm'),
    ownerCode: $('#ownerCode'),
    ownerConfirm: $('#ownerConfirm'),
    ownerLogout: $('#ownerLogout'),
    drawOverlay: $('#drawOverlay'),
    drawStage: $('#drawStage'),
    tube: $('#tube'),
    shakeBtn: $('#shakeBtn'),
    shakeLabel: $('#shakeLabel'),
    drawNote: $('#drawNote'),
    fortuneStage: $('#fortuneStage'),
    fortuneHost: $('#fortuneHost'),
    posterBtn: $('#posterBtn'),
    againBtn: $('#againBtn'),
    acceptBtn: $('#acceptBtn'),
    shareOverlay: $('#shareOverlay'),
    shareKicker: $('.share-kicker'),
    posterImg: $('#posterImg'),
    copyBtn: $('#copyBtn'),
    shareBackBtn: $('#shareBackBtn'),
    bookOverlay: $('#bookOverlay'),
    bookGrid: $('#bookGrid'),
    bookProgress: $('#bookProgress'),
    letterOverlay: $('#letterOverlay'),
    letterCard: $('#letterCard'),
    letterTo: $('#letterTo'),
    letterEmblem: $('#letterEmblem'),
    letterQuote: $('#letterQuote'),
    letterSub: $('#letterSub'),
    letterAccept: $('#letterAccept'),
    letterDraw: $('#letterDraw'),
    giftOverlay: $('#giftOverlay'),
    giftRoles: $('#giftRoles'),
    giftName: $('#giftName'),
    giftMsg: $('#giftMsg'),
    giftPreview: $('#giftPreview'),
    gpTo: $('#gpTo'),
    gpQuote: $('#gpQuote'),
    gpSub: $('#gpSub'),
    gpFx: $('#gpFx'),
    giftCopyBtn: $('#giftCopyBtn'),
    giftPreviewBtn: $('#giftPreviewBtn'),
    giftReset: $('#giftReset'),
    giftVoice: $('#giftVoice'),
    gvRec: $('#gvRec'),
    gvRecLabel: $('#gvRecLabel'),
    gvStatus: $('#gvStatus'),
    gvTime: $('#gvTime'),
    gvResult: $('#gvResult'),
    gvPlay: $('#gvPlay'),
    gvInfo: $('#gvInfo'),
    gvDel: $('#gvDel'),
    gvAudio: $('#gvAudio'),
    letterVoice: $('#letterVoice'),
    lvPlay: $('#lvPlay'),
    lvTitle: $('#lvTitle'),
    lvStatus: $('#lvStatus'),
    heroVoiceBtn: $('#heroVoiceBtn'),
    heroVoiceLabel: $('#heroVoiceLabel'),
    toast: $('#toast')
  };

  /* ---------------- 本地存档 ---------------- */
  var store = { drawn: [], last: null };

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.drawn)) {
        store.drawn = parsed.drawn.filter(function (id) {
          return FORTUNES.some(function (f) { return f.id === id; });
        });
      }
      if (parsed && typeof parsed.last === 'number') store.last = parsed.last;
    } catch (e) {}
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  /* ---------------- 轻提示 ---------------- */
  var toastTimer = null;
  function toast(msg, ms) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('is-show');
    }, ms || 2400);
  }

  /* ---------------- 遮罩层管理 ---------------- */
  var focusReturn = new WeakMap();

  function openOverlay(el) {
    if (!el) return;
    if (!el.classList.contains('is-open')) {
      focusReturn.set(el, document.activeElement);
    }
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    var closeBtn = el.querySelector('.overlay-close');
    if (closeBtn) {
      setTimeout(function () {
        try { closeBtn.focus({ preventScroll: true }); } catch (e) { try { closeBtn.focus(); } catch (_) {} }
      }, 90);
    }
  }

  function closeOverlay(el) {
    if (!el) return;
    if (el === els.letterOverlay) pauseVoice();
    if (el === els.giftOverlay) cancelGiftVoice();
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    var prev = focusReturn.get(el);
    focusReturn.delete(el);
    if (prev && prev.focus && document.body.contains(prev)) {
      try { prev.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function isOpen(el) {
    return !!(el && el.classList.contains('is-open'));
  }

  /* ---------------- 主人模式 ---------------- */
  var OWNER_CODE = '040622';
  var OWNER_KEY = 'suian_owner_v1';
  var ownerUnlocked = false;

  function readOwnerFlag() {
    try { return localStorage.getItem(OWNER_KEY) === '1'; } catch (e) { return false; }
  }

  function saveOwnerFlag(on) {
    try {
      if (on) localStorage.setItem(OWNER_KEY, '1');
      else localStorage.removeItem(OWNER_KEY);
    } catch (e) {}
  }

  function updateOwnerUI() {
    if (els.giftBtn) els.giftBtn.hidden = !ownerUnlocked;
    if (els.bottomBar) els.bottomBar.classList.toggle('is-guest', !ownerUnlocked);
    if (els.ownerLogout) els.ownerLogout.hidden = !ownerUnlocked;
    if (!ownerUnlocked && isOpen(els.giftOverlay)) closeOverlay(els.giftOverlay);
  }

  function setOwner(on, silent) {
    ownerUnlocked = !!on;
    saveOwnerFlag(ownerUnlocked);
    updateOwnerUI();
    if (!silent) toast(ownerUnlocked ? '已进入主人模式' : '已退出主人模式');
  }

  function openOwner() {
    if (!els.ownerOverlay) return;
    if (els.ownerForm) els.ownerForm.hidden = ownerUnlocked;
    if (els.ownerLogout) els.ownerLogout.hidden = !ownerUnlocked;
    if (els.ownerTitle) els.ownerTitle.textContent = ownerUnlocked ? '已是主人模式' : '验证暗号';
    if (els.ownerDesc) {
      els.ownerDesc.textContent = ownerUnlocked
        ? '当前已是主人模式。退出后，「定制专属心意」入口会隐藏，恢复成朋友看到的样子。'
        : '输入暗号后，才会出现「定制专属心意」入口；朋友打开链接不会看到它。';
    }
    if (els.ownerCode) els.ownerCode.value = '';
    openOverlay(els.ownerOverlay);
  }

  function submitOwner() {
    if (!els.ownerCode) return;
    var val = (els.ownerCode.value || '').trim();
    if (val === OWNER_CODE) {
      els.ownerCode.value = '';
      closeOverlay(els.ownerOverlay);
      setOwner(true);
    } else {
      toast('暗号不对，再想想');
      try { els.ownerCode.select(); } catch (e) {}
    }
  }

  function initOwner() {
    var urlOwner = false;
    try {
      var sp = new URLSearchParams(location.search);
      if (sp.get('owner') === OWNER_CODE) {
        urlOwner = true;
        sp.delete('owner');
        var qs = sp.toString();
        var clean = baseUrl() + (qs ? '?' + qs : '') + location.hash;
        if (history.replaceState) history.replaceState(null, '', clean);
      }
    } catch (e) {}
    ownerUnlocked = urlOwner ? true : readOwnerFlag();
    if (urlOwner) saveOwnerFlag(true);
    updateOwnerUI();
  }

  /* ---------------- 专属心意 ---------------- */
  var ROLES = {
    friend: {
      key: 'friend', label: '好朋友', glyph: '友', shape: '友',
      accent: '#ffb08a', soft: 'rgba(255,176,138,0.45)', toLabel: '我的好朋友',
      quote: '与你相遇，是我的荣幸', sub: '新岁也要并肩，做彼此最靠谱的搭子'
    },
    guide: {
      key: 'guide', label: '引路人', glyph: '引', shape: '光',
      accent: '#a8d8ff', soft: 'rgba(168,216,255,0.45)', toLabel: '我的引路人',
      quote: '能和你结识，是我穷极一生的幸运', sub: '谢谢您为我点灯，新岁愿您顺遂无忧'
    },
    family: {
      key: 'family', label: '家人', glyph: '家', shape: '家',
      accent: '#ffc978', soft: 'rgba(255,201,120,0.45)', toLabel: '我最亲的家人',
      quote: '有你在的地方，就是团圆', sub: '这一年辛苦了，欢迎回家'
    },
    love: {
      key: 'love', label: '心上人', glyph: '心', shape: '心',
      accent: '#ff9fb8', soft: 'rgba(255,159,184,0.45)', toLabel: '我的心上人',
      quote: '岁岁年年，朝朝暮暮，都是你', sub: '新的一年，也想和你一起看烟花'
    },
    classmate: {
      key: 'classmate', label: '老同学', glyph: '念', shape: '念',
      accent: '#9fe3cf', soft: 'rgba(159,227,207,0.45)', toLabel: '好久不见的老同学',
      quote: '好久不见，见字如面', sub: '愿我们各自发光，也常常见面'
    },
    self: {
      key: 'self', label: '致自己', glyph: '己', shape: '安',
      accent: '#dfe8f2', soft: 'rgba(223,232,242,0.45)', toLabel: '努力生活的自己',
      quote: '这一年，也请好好抱抱自己', sub: '不必事事完美，平安喜乐就好'
    }
  };
  var ROLE_ORDER = ['friend', 'guide', 'family', 'love', 'classmate', 'self'];
  var personal = null;
  var selectedRole = 'friend';
  var defaultSubtitleHTML = els.subtitle ? els.subtitle.innerHTML : '';

  function getRole(key) {
    return ROLES[key] || ROLES.friend;
  }

  function getDisp(p) {
    var role = getRole(p.role);
    return {
      role: role,
      toName: String(p.name || role.toLabel).slice(0, 12),
      quote: String(p.msg || role.quote).slice(0, 48),
      sub: role.sub
    };
  }

  /* 长句优先在标点处换行，避免最后一行只剩一两个字 */
  function quoteHtml(text, allowBreak) {
    var s = String(text || '');
    if (allowBreak && s.length > 14) {
      var marks = '，,；;。！？';
      var mid = s.length / 2;
      var bestDist = 999;
      var idx = -1;
      for (var i = 3; i <= s.length - 4; i++) {
        if (marks.indexOf(s.charAt(i)) !== -1) {
          var d = Math.abs(i + 1 - mid);
          if (d < bestDist) {
            bestDist = d;
            idx = i;
          }
        }
      }
      if (idx !== -1) {
        return esc(s.slice(0, idx + 1)) + '<br>' + esc(s.slice(idx + 1));
      }
    }
    return esc(s);
  }

  function baseUrl() {
    return location.href.split('#')[0].split('?')[0];
  }

  function parsePersonalFromUrl() {
    try {
      var sp = new URLSearchParams(location.search);
      var roleKey = sp.get('to');
      if (!roleKey || !ROLES[roleKey]) return null;
      var voiceRaw = '';
      try {
        var hp = new URLSearchParams(String(location.hash || '').replace(/^#/, ''));
        voiceRaw = hp.get('v') || '';
      } catch (e) {}
      if (!voiceRaw) voiceRaw = sp.get('v') || '';
      var p = {
        role: roleKey,
        name: (sp.get('name') || '').trim().slice(0, 8),
        msg: (sp.get('msg') || '').trim().slice(0, 40)
      };
      if (isRemoteVoiceRef(voiceRaw) || decodeVoiceData(voiceRaw)) p.voice = voiceRaw;
      return p;
    } catch (e) {
      return null;
    }
  }

  function buildPersonalUrl(p) {
    if (!p || !ROLES[p.role]) return baseUrl();
    var url = baseUrl() + '?to=' + encodeURIComponent(p.role);
    if (p.name) url += '&name=' + encodeURIComponent(String(p.name).slice(0, 8));
    if (p.msg) url += '&msg=' + encodeURIComponent(String(p.msg).slice(0, 40));
    if (p.voice) url += '#v=' + encodeURIComponent(String(p.voice));
    return url;
  }

  function updateUrlFor(p) {
    try {
      if (history.replaceState) history.replaceState(null, '', p ? buildPersonalUrl(p) : baseUrl());
    } catch (e) {}
  }

  function letterSeenKey(p) {
    return 'suian_letter_seen_' + p.role + '_' + encodeURIComponent(p.name || '') + '_' + encodeURIComponent(p.msg || '') + '_' + encodeURIComponent((p.voice || '').slice(-16));
  }

  function hasSeenLetter(p) {
    try { return sessionStorage.getItem(letterSeenKey(p)) === '1'; } catch (e) { return false; }
  }

  function markLetterSeen(p) {
    try { sessionStorage.setItem(letterSeenKey(p), '1'); } catch (e) {}
  }

  function applyAppTheme(roleKey, accent, soft) {
    for (var i = 0; i < ROLE_ORDER.length; i++) els.app.classList.remove('role-' + ROLE_ORDER[i]);
    if (roleKey) {
      els.app.classList.add('role-' + roleKey);
      els.app.style.setProperty('--rc', accent);
      els.app.style.setProperty('--rc-soft', soft);
    } else {
      els.app.style.removeProperty('--rc');
      els.app.style.removeProperty('--rc-soft');
    }
  }

  function showLetter(p) {
    if (!p || !ROLES[p.role] || !els.letterOverlay) return;
    var disp = getDisp(p);
    var role = disp.role;
    els.letterOverlay.style.setProperty('--rc', role.accent);
    els.letterOverlay.style.setProperty('--rc-soft', role.soft);
    els.letterTo.textContent = disp.toName;
    els.letterEmblem.textContent = role.glyph;
    els.letterQuote.innerHTML = quoteHtml(disp.quote, true);
    els.letterQuote.classList.toggle('is-long', disp.quote.length > 11);
    els.letterSub.textContent = disp.sub;
    openOverlay(els.letterOverlay);
    markLetterSeen(p);
    setTimeout(function () {
      if (window.Fireworks) window.Fireworks.roleFinale(role.key);
    }, 480);
  }

  function applyPersonal(p, opts) {
    opts = opts || {};
    personal = p && ROLES[p.role] ? p : null;
    if (personal) {
      var disp = getDisp(personal);
      var role = disp.role;
      applyAppTheme(role.key, role.accent, role.soft);
      if (els.subtitle) {
        els.subtitle.classList.add('is-personal');
        els.subtitle.innerHTML = '<strong class="quote-line' + (disp.quote.length > 12 ? ' is-long' : '') + '">“' + quoteHtml(disp.quote, disp.quote.length > 22) + '”</strong><span class="quote-sub">—— 致 ' + esc(disp.toName) + ' · 专属心意</span>';
      }
      if (els.giftLabel) els.giftLabel.textContent = '专属心意 · 已开启';
      if (els.giftBtn) els.giftBtn.classList.add('is-active');
      updateVoiceUI(personal);
      if (opts.updateUrl) updateUrlFor(personal);
      if (opts.showLetter) {
        showLetter(personal);
      } else if (opts.launch) {
        setTimeout(function () {
          if (window.Fireworks) window.Fireworks.roleFinale(role.key);
        }, 520);
      }
    } else {
      applyAppTheme(null);
      if (els.subtitle) {
        els.subtitle.classList.remove('is-personal');
        els.subtitle.innerHTML = defaultSubtitleHTML;
      }
      if (els.giftLabel) els.giftLabel.textContent = '定制专属心意';
      if (els.giftBtn) els.giftBtn.classList.remove('is-active');
      updateVoiceUI(null);
      if (opts.updateUrl) updateUrlFor(null);
    }
  }

  function renderGiftRoles() {
    if (!els.giftRoles) return;
    els.giftRoles.innerHTML = ROLE_ORDER.map(function (key) {
      var r = ROLES[key];
      return '<button type="button" class="role-chip' + (key === selectedRole ? ' is-active' : '') + '" data-role="' + key + '" style="--rc:' + r.accent + ';--rc-soft:' + r.soft + '">' +
        '<span class="rc-glyph">' + r.glyph + '</span><span>' + r.label + '</span>' +
      '</button>';
    }).join('');
  }

  function readGiftForm() {
    return {
      role: ROLES[selectedRole] ? selectedRole : 'friend',
      name: els.giftName ? els.giftName.value.trim().slice(0, 8) : '',
      msg: els.giftMsg ? els.giftMsg.value.trim().slice(0, 40) : '',
      voice: voiceRemote || voiceDraft || ''
    };
  }

  function syncGiftPreview() {
    var p = readGiftForm();
    var disp = getDisp(p);
    var role = disp.role;
    if (!els.giftPreview) return p;
    els.giftPreview.style.setProperty('--rc', role.accent);
    els.giftPreview.style.setProperty('--rc-soft', role.soft);
    els.gpTo.textContent = disp.toName;
    els.gpQuote.textContent = '“' + disp.quote + '”';
    els.gpQuote.classList.toggle('is-long', disp.quote.length > 13);
    els.gpSub.textContent = disp.sub;
    els.gpFx.textContent = '专属烟花「' + role.shape + '」· 专属主题色与背景' + ((voiceDraft || voiceRemote) ? ' · 含专属语音' : '');
    return p;
  }

  function openGift() {
    if (!ownerUnlocked) return;
    resetRecState();
    voiceDraft = '';
    voiceBlob = null;
    voiceRemote = '';
    voiceUploading = false;
    voiceUploadError = '';
    voiceUploadPromise = null;
    var loadRef = '';
    if (personal) {
      selectedRole = ROLES[personal.role] ? personal.role : 'friend';
      els.giftName.value = personal.name || '';
      els.giftMsg.value = personal.msg || '';
      if (personal.voice && isEnvsVoiceRef(personal.voice)) {
        voiceRemote = personal.voice;
      } else if (personal.voice && isRemoteVoiceRef(personal.voice)) {
        voiceRemote = personal.voice;
        loadRef = personal.voice;
      } else if (personal.voice && decodeVoiceData(personal.voice)) {
        voiceDraft = personal.voice;
      }
    } else {
      selectedRole = 'friend';
      els.giftName.value = '';
      els.giftMsg.value = '';
    }
    if (els.giftReset) els.giftReset.hidden = !personal;
    renderGiftRoles();
    loadGiftVoicePreview();
    setGiftVoiceUI(loadRef ? '正在加载已保存的语音…' : (voiceRemote ? '语音已保存，链接很短' : ''));
    syncGiftPreview();
    openOverlay(els.giftOverlay);
    if (loadRef) {
      fetchRemoteVoicePayload(loadRef).then(function (data) {
        if (voiceRemote !== loadRef) return;
        voiceDraft = data;
        loadGiftVoicePreview();
        setGiftVoiceUI('语音已保存，链接很短');
        syncGiftPreview();
      }).catch(function () {
        if (voiceRemote !== loadRef) return;
        setGiftVoiceUI('已保存的语音加载失败，可重新录音');
      });
    }
  }

  function initPersonal() {
    var p = parsePersonalFromUrl();
    if (!p) return;
    var seen = hasSeenLetter(p);
    applyPersonal(p, { showLetter: !seen, launch: seen });
  }

  /* ---------------- 专属语音 ---------------- */
  var VOICE_MIMES = { w: 'audio/webm', m: 'audio/mp4', o: 'audio/ogg', a: 'audio/wav' };
  var MAX_VOICE_SEC = 300;
  var MAX_VOICE_URL = 6000000;
  var voiceDraft = '';
  var voiceBlob = null;
  var recState = {
    recording: false,
    starting: false,
    saving: false,
    stream: null,
    recorder: null,
    chunks: [],
    startedAt: 0,
    elapsed: 0,
    timer: null,
    tick: null
  };
  var voiceAudio = new Audio();
  voiceAudio.preload = 'metadata';
  var voiceSrc = '';
  var voiceRaw = '';
  var voiceBlobUrl = '';
  var voiceRemote = '';
  var voiceUploading = false;
  var voiceUploadError = '';
  var voiceUploadPromise = null;
  var voiceRemoteRef = '';
  var remoteVoiceLoading = false;
  var remoteVoiceFailed = false;
  var giftRaw = '';
  var giftBlobUrl = '';

  function fmtSec(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function fmtDur(sec) {
    var s = Math.max(1, Math.round(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function decodeVoiceData(raw) {
    if (!raw) return null;
    var s = String(raw);
    if (s.length > 6000000) return null;
    var dot = s.indexOf('.');
    if (dot <= 0) return null;
    var code = s.slice(0, dot);
    var data = s.slice(dot + 1);
    var mime = VOICE_MIMES[code];
    if (!mime || !data || !/^[A-Za-z0-9_-]+$/.test(data)) return null;
    var b64 = data.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    return { mime: mime, b64: b64, src: 'data:' + mime + ';base64,' + b64 };
  }

  function isEnvsVoiceRef(raw) {
    return /^e\.[A-Za-z0-9]+(\.[A-Za-z0-9]+)?$/.test(String(raw || ''));
  }

  function isRemoteVoiceRef(raw) {
    return isEnvsVoiceRef(raw) || /^d\.[A-Za-z0-9]{4,40}(\.[A-Za-z0-9]{4,40})*$/.test(String(raw || ''));
  }

  function envsVoiceUrl(ref) {
    return 'https://envs.sh/' + String(ref || '').replace(/^e\./, '');
  }

  function envsMimeForRef(ref) {
    var s = String(ref || '').toLowerCase();
    if (/\.wav$/.test(s)) return 'audio/wav';
    if (/\.m4a$/.test(s) || /\.mp4$/.test(s)) return 'audio/mp4';
    if (/\.ogg$/.test(s) || /\.oga$/.test(s)) return 'audio/ogg';
    if (/\.mp3$/.test(s)) return 'audio/mpeg';
    return 'audio/webm';
  }

  function fetchEnvsVoiceBlob(ref) {
    return fetch(envsVoiceUrl(ref), { method: 'GET', cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('fetch ' + res.status);
      return res.blob();
    }).then(function (blob) {
      var mime = envsMimeForRef(ref);
      if (blob.type && blob.type !== 'application/octet-stream' && blob.type.indexOf('audio/') === 0) mime = blob.type;
      return new Blob([blob], { type: mime });
    });
  }

  function voiceExtForMime(mime) {
    var m = String(mime || '').toLowerCase();
    if (m.indexOf('mp4') !== -1 || m.indexOf('aac') !== -1 || m.indexOf('m4a') !== -1) return 'm4a';
    if (m.indexOf('wav') !== -1 || m.indexOf('wave') !== -1) return 'wav';
    if (m.indexOf('ogg') !== -1) return 'ogg';
    if (m.indexOf('mpeg') !== -1 || m.indexOf('mp3') !== -1) return 'mp3';
    return 'webm';
  }

  function voiceDraftBlob() {
    if (voiceBlob) return Promise.resolve(voiceBlob);
    var dec = voiceDraft ? decodeVoiceData(voiceDraft) : null;
    if (!dec) return Promise.reject(new Error('no blob'));
    try {
      var bin = atob(dec.b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return Promise.resolve(new Blob([bytes], { type: dec.mime }));
    } catch (e) {
      return Promise.reject(e);
    }
  }

  function uploadVoiceBlob(blob) {
    var ext = voiceExtForMime(blob.type);
    var fd = new FormData();
    fd.append('file', blob, 'voice.' + ext);
    return fetch('https://envs.sh', { method: 'POST', body: fd }).then(function (res) {
      if (!res.ok) throw new Error('upload ' + res.status);
      return res.text();
    }).then(function (text) {
      var url = String(text || '').trim();
      var m = url.match(/^https?:\/\/envs\.sh\/([A-Za-z0-9]+(?:\.[A-Za-z0-9]+)?)$/);
      if (!m) throw new Error('bad url');
      return 'e.' + m[1];
    });
  }

  function fetchVoicePart(id, attempt) {
    return fetch('https://dpaste.com/' + id + '.txt', { method: 'GET', cache: 'no-store' }).then(function (res) {
      if (!res.ok) {
        if ((attempt || 0) < 2 && (res.status === 429 || res.status >= 500)) {
          return new Promise(function (resolve) { setTimeout(resolve, 1300); }).then(function () {
            return fetchVoicePart(id, (attempt || 0) + 1);
          });
        }
        throw new Error('fetch ' + res.status);
      }
      return res.text();
    });
  }

  function fetchRemoteVoicePayload(ref) {
    var parts = String(ref || '').replace(/^d\./, '').split('.');
    if (!parts.length || !parts.every(function (id) { return /^[A-Za-z0-9]{4,40}$/.test(id); })) {
      return Promise.reject(new Error('bad ref'));
    }
    var out = '';
    var chain = Promise.resolve();
    parts.forEach(function (id, idx) {
      chain = chain.then(function () {
        var wait = idx === 0 ? 0 : 1100;
        return new Promise(function (resolve) { setTimeout(resolve, wait); }).then(function () {
          return fetchVoicePart(id, 0);
        }).then(function (text) {
          out += String(text || '').trim();
        });
      });
    });
    return chain.then(function () {
      if (!decodeVoiceData(out)) throw new Error('bad voice');
      return out;
    });
  }

  function uploadVoiceDraft() {
    var data = voiceDraft;
    if (!data && !voiceBlob) return Promise.resolve(voiceRemote || '');
    if (voiceRemote) return Promise.resolve(voiceRemote);
    if (voiceUploading && voiceUploadPromise) return voiceUploadPromise;
    voiceUploading = true;
    voiceUploadError = '';
    setGiftVoiceUI('正在上传语音，链接会更短…');
    voiceUploadPromise = voiceDraftBlob().then(function (blob) {
      if (voiceDraft !== data) throw new Error('stale');
      return uploadVoiceBlob(blob);
    }).then(function (ref) {
      if (voiceDraft !== data) return '';
      voiceRemote = ref;
      voiceUploading = false;
      voiceUploadPromise = null;
      voiceUploadError = '';
      setGiftVoiceUI('语音已保存，链接很短');
      syncGiftPreview();
      return voiceRemote;
    }).catch(function () {
      if (voiceDraft === data) {
        voiceUploading = false;
        voiceUploadPromise = null;
        voiceUploadError = '1';
        setGiftVoiceUI('语音上传失败，复制链接时会自动重试');
        syncGiftPreview();
      }
      return '';
    });
    return voiceUploadPromise;
  }

  function ensureVoiceUploaded() {
    if (voiceRemote) return Promise.resolve(voiceRemote);
    if (!voiceDraft) return Promise.resolve('');
    return uploadVoiceDraft();
  }

  function decodedToUrl(dec) {
    try {
      var bin = atob(dec.b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([bytes], { type: dec.mime }));
    } catch (e) {
      return dec.src;
    }
  }

  function revokeBlobUrl(url) {
    if (url && url.indexOf('blob:') === 0) {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }
  }

  function mimeToVoiceCode(mime) {
    var m = String(mime || '');
    if (m.indexOf('mp4') !== -1) return 'm';
    if (m.indexOf('ogg') !== -1) return 'o';
    if (m.indexOf('wav') !== -1) return 'a';
    return 'w';
  }

  function blobToVoiceData(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var s = String(reader.result || '');
        var comma = s.indexOf(',');
        if (comma < 0) { reject(new Error('encode')); return; }
        var b64 = s.slice(comma + 1).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        resolve(mimeToVoiceCode(blob.type) + '.' + b64);
      };
      reader.onerror = function () { reject(new Error('read')); };
      reader.readAsDataURL(blob);
    });
  }

  /* ---- 收件人 / 预览播放 ---- */
  function updateVoiceUI(p) {
    if (p && p.voice && isEnvsVoiceRef(p.voice)) {
      var eref = p.voice;
      if (voiceRemoteRef === eref && voiceRaw && voiceSrc) {
        if (els.letterVoice) els.letterVoice.hidden = false;
        if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = false;
        if (els.lvTitle) els.lvTitle.textContent = (p.name ? p.name + ' 的语音' : '专属语音');
        updateVoiceButtons();
        return;
      }
      try { voiceAudio.pause(); } catch (e) {}
      revokeBlobUrl(voiceBlobUrl);
      voiceBlobUrl = '';
      voiceRaw = '';
      voiceSrc = '';
      try { voiceAudio.removeAttribute('src'); voiceAudio.load(); } catch (e) {}
      voiceRemoteRef = eref;
      remoteVoiceLoading = true;
      remoteVoiceFailed = false;
      if (els.letterVoice) els.letterVoice.hidden = false;
      if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = true;
      if (els.lvTitle) els.lvTitle.textContent = (p.name ? p.name + ' 的语音' : '专属语音');
      updateVoiceButtons();
      fetchEnvsVoiceBlob(eref).then(function (blob) {
        if (voiceRemoteRef !== eref) return;
        remoteVoiceLoading = false;
        remoteVoiceFailed = false;
        voiceRaw = eref;
        voiceBlobUrl = URL.createObjectURL(blob);
        voiceSrc = voiceBlobUrl;
        voiceAudio.src = voiceSrc;
        try { voiceAudio.load(); } catch (e) {}
        if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = false;
        updateVoiceButtons();
      }).catch(function () {
        if (voiceRemoteRef !== eref) return;
        remoteVoiceLoading = false;
        remoteVoiceFailed = true;
        updateVoiceButtons();
      });
      return;
    }
    if (p && p.voice && isRemoteVoiceRef(p.voice)) {
      var ref = p.voice;
      if (voiceRemoteRef === ref && (voiceRaw || remoteVoiceLoading)) {
        if (els.letterVoice) els.letterVoice.hidden = false;
        if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = !voiceSrc;
        if (els.lvTitle) els.lvTitle.textContent = (p.name ? p.name + ' 的语音' : '专属语音');
        updateVoiceButtons();
        return;
      }
      try { voiceAudio.pause(); } catch (e) {}
      revokeBlobUrl(voiceBlobUrl);
      voiceBlobUrl = '';
      voiceRaw = '';
      voiceSrc = '';
      try { voiceAudio.removeAttribute('src'); voiceAudio.load(); } catch (e) {}
      voiceRemoteRef = ref;
      remoteVoiceLoading = true;
      remoteVoiceFailed = false;
      if (els.letterVoice) els.letterVoice.hidden = false;
      if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = true;
      if (els.lvTitle) els.lvTitle.textContent = (p.name ? p.name + ' 的语音' : '专属语音');
      updateVoiceButtons();
      fetchRemoteVoicePayload(ref).then(function (data) {
        if (voiceRemoteRef !== ref) return;
        remoteVoiceLoading = false;
        remoteVoiceFailed = false;
        var dec = decodeVoiceData(data);
        if (!dec) { remoteVoiceFailed = true; updateVoiceButtons(); return; }
        voiceRaw = data;
        voiceBlobUrl = decodedToUrl(dec);
        voiceSrc = voiceBlobUrl;
        voiceAudio.src = voiceSrc;
        try { voiceAudio.load(); } catch (e) {}
        if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = false;
        updateVoiceButtons();
      }).catch(function () {
        if (voiceRemoteRef !== ref) return;
        remoteVoiceLoading = false;
        remoteVoiceFailed = true;
        updateVoiceButtons();
      });
      return;
    }
    voiceRemoteRef = '';
    remoteVoiceLoading = false;
    remoteVoiceFailed = false;
    var decoded = p && p.voice ? decodeVoiceData(p.voice) : null;
    if (!decoded) {
      resetVoiceUI();
      return;
    }
    if (voiceRaw !== p.voice) {
      try { voiceAudio.pause(); } catch (e) {}
      revokeBlobUrl(voiceBlobUrl);
      voiceRaw = p.voice;
      voiceBlobUrl = decodedToUrl(decoded);
      voiceSrc = voiceBlobUrl;
      voiceAudio.src = voiceSrc;
      try { voiceAudio.load(); } catch (e) {}
    }
    if (els.letterVoice) els.letterVoice.hidden = false;
    if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = false;
    if (els.lvTitle) els.lvTitle.textContent = (p.name ? p.name + ' 的语音' : '专属语音');
    updateVoiceButtons();
  }

  function resetVoiceUI() {
    try { voiceAudio.pause(); } catch (e) {}
    revokeBlobUrl(voiceBlobUrl);
    voiceBlobUrl = '';
    voiceRaw = '';
    voiceSrc = '';
    voiceRemoteRef = '';
    remoteVoiceLoading = false;
    remoteVoiceFailed = false;
    try { voiceAudio.removeAttribute('src'); voiceAudio.load(); } catch (e) {}
    if (els.letterVoice) els.letterVoice.hidden = true;
    if (els.heroVoiceBtn) els.heroVoiceBtn.hidden = true;
    updateVoiceButtons();
  }

  function updateVoiceButtons() {
    var playing = !!(voiceSrc && !voiceAudio.paused && !voiceAudio.ended);
    if (els.letterVoice) els.letterVoice.classList.toggle('is-playing', playing);
    if (els.heroVoiceBtn) els.heroVoiceBtn.classList.toggle('is-playing', playing);
    if (els.heroVoiceLabel) {
      if (playing) els.heroVoiceLabel.textContent = '暂停语音';
      else if (remoteVoiceLoading) els.heroVoiceLabel.textContent = '语音加载中…';
      else if (remoteVoiceFailed) els.heroVoiceLabel.textContent = '语音加载失败';
      else els.heroVoiceLabel.textContent = '听专属语音';
    }
    if (els.lvStatus) {
      if (!voiceSrc) {
        if (remoteVoiceLoading) els.lvStatus.textContent = '语音加载中…';
        else if (remoteVoiceFailed) els.lvStatus.textContent = '语音加载失败，点击重试';
        else els.lvStatus.textContent = '点击播放';
        return;
      }
      var dur = isFinite(voiceAudio.duration) && voiceAudio.duration > 0 ? voiceAudio.duration : 0;
      var cur = voiceAudio.currentTime || 0;
      if (playing) els.lvStatus.textContent = dur ? (fmtSec(cur) + ' / ' + fmtDur(dur)) : '正在播放…';
      else if (dur && cur > 0.05 && cur < dur - 0.05) els.lvStatus.textContent = '已暂停 · ' + fmtSec(cur) + ' / ' + fmtDur(dur);
      else els.lvStatus.textContent = dur ? '点击播放 · ' + fmtDur(dur) : '点击播放';
    }
  }

  function toggleVoicePlayback() {
    if (!voiceSrc) {
      if (personal && personal.voice && isRemoteVoiceRef(personal.voice) && !remoteVoiceLoading) {
        voiceRemoteRef = '';
        voiceRaw = '';
        updateVoiceUI(personal);
      }
      return;
    }
    if (voiceAudio.paused || voiceAudio.ended) {
      try {
        if (voiceAudio.ended || (isFinite(voiceAudio.duration) && voiceAudio.currentTime >= voiceAudio.duration - 0.05)) voiceAudio.currentTime = 0;
      } catch (e) {}
      var pr = voiceAudio.play();
      if (pr && pr.catch) pr.catch(function () { toast('语音播放失败，请再点一次'); });
    } else {
      voiceAudio.pause();
    }
  }

  function pauseVoice() {
    if (voiceSrc && !voiceAudio.paused) {
      try { voiceAudio.pause(); } catch (e) {}
    }
  }

  function onVoiceAudioEvent() {
    if (voiceAudio.error && voiceSrc) {
      if (els.lvStatus) els.lvStatus.textContent = '当前设备无法播放此语音';
      if (els.heroVoiceLabel) els.heroVoiceLabel.textContent = '语音无法播放';
      if (els.letterVoice) els.letterVoice.classList.remove('is-playing');
      if (els.heroVoiceBtn) els.heroVoiceBtn.classList.remove('is-playing');
      return;
    }
    updateVoiceButtons();
  }

  /* ---- 主人录音 ---- */
  function pickVoiceMime() {
    if (!window.MediaRecorder) return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  function stopRecTracks() {
    if (recState.stream) {
      try {
        var tracks = recState.stream.getTracks();
        for (var i = 0; i < tracks.length; i++) { try { tracks[i].stop(); } catch (e) {} }
      } catch (e) {}
      recState.stream = null;
    }
  }

  function clearRecTimers() {
    if (recState.timer) { clearTimeout(recState.timer); recState.timer = null; }
    if (recState.tick) { clearInterval(recState.tick); recState.tick = null; }
  }

  function resetRecState() {
    clearRecTimers();
    recState.recording = false;
    recState.starting = false;
    recState.saving = false;
    recState.recorder = null;
    recState.chunks = [];
    stopRecTracks();
    if (els.giftVoice) els.giftVoice.classList.remove('is-recording');
  }

  function setGiftVoiceUI(statusText) {
    var has = !!(voiceDraft || voiceRemote);
    if (els.gvResult) els.gvResult.hidden = !has;
    if (els.gvRec) els.gvRec.disabled = recState.starting || recState.saving;
    if (els.gvRecLabel) {
      els.gvRecLabel.textContent = recState.starting ? '请允许麦克风' : (recState.saving ? '正在生成…' : (recState.recording ? '点击结束' : (has ? '重新录音' : '点击录音')));
    }
    if (els.gvTime) {
      if (recState.recording) {
        var sec = Math.min(MAX_VOICE_SEC, (Date.now() - recState.startedAt) / 1000);
        els.gvTime.textContent = fmtSec(sec) + ' / ' + fmtSec(MAX_VOICE_SEC);
      } else if (has) {
        els.gvTime.textContent = voiceRemote ? '已保存 · 可试听' : '已录好 · 可试听';
      } else {
        els.gvTime.textContent = MAX_VOICE_SEC >= 60 ? ('最长 ' + Math.round(MAX_VOICE_SEC / 60) + ' 分钟') : ('最长 ' + MAX_VOICE_SEC + ' 秒');
      }
    }
    if (els.gvStatus) {
      if (statusText) els.gvStatus.textContent = statusText;
      else if (recState.starting) els.gvStatus.textContent = '正在请求麦克风…';
      else if (recState.recording) els.gvStatus.textContent = '正在录音，说点什么吧…';
      else if (voiceUploading) els.gvStatus.textContent = '正在上传语音，链接会更短…';
      else if (voiceRemote) els.gvStatus.textContent = '语音已保存，链接很短';
      else if (voiceUploadError) els.gvStatus.textContent = '语音上传失败，复制链接时会自动重试';
      else if (has) els.gvStatus.textContent = '已录好，点击下方试听';
      else els.gvStatus.textContent = '录一段话，TA 打开链接时会听到你的声音，链接保持简短';
    }
    if (els.giftVoice) els.giftVoice.classList.toggle('has-voice', has);
    updateGiftVoicePlayUI();
  }

  function updateGiftVoicePlayUI() {
    var hasSrc = !!(els.gvAudio && els.gvAudio.getAttribute('src'));
    var playing = !!((voiceDraft || voiceRemote) && hasSrc && !els.gvAudio.paused && !els.gvAudio.ended);
    if (els.giftVoice) els.giftVoice.classList.toggle('is-gv-playing', playing);
    if (els.gvInfo) {
      if (playing) els.gvInfo.textContent = '正在试听…';
      else if (voiceUploading) els.gvInfo.textContent = '正在上传语音…';
      else if (voiceRemote) els.gvInfo.textContent = '已保存 · 会随专属链接发送';
      else if (voiceUploadError) els.gvInfo.textContent = '上传失败 · 复制时会自动重试';
      else els.gvInfo.textContent = '点击试听 · 会一起放进专属链接';
    }
  }

  function loadGiftVoicePreview() {
    if (!els.gvAudio) return;
    try { els.gvAudio.pause(); els.gvAudio.currentTime = 0; } catch (e) {}
    var key = voiceDraft ? ('local:' + voiceDraft) : (isEnvsVoiceRef(voiceRemote) ? ('remote:' + voiceRemote) : '');
    if (giftRaw !== key) {
      revokeBlobUrl(giftBlobUrl);
      giftRaw = key;
      giftBlobUrl = '';
      var dec = voiceDraft ? decodeVoiceData(voiceDraft) : null;
      if (dec) {
        giftBlobUrl = decodedToUrl(dec);
        els.gvAudio.src = giftBlobUrl;
        try { els.gvAudio.load(); } catch (e) {}
      } else if (!voiceDraft && isEnvsVoiceRef(voiceRemote)) {
        var ref = voiceRemote;
        try { els.gvAudio.removeAttribute('src'); els.gvAudio.load(); } catch (e) {}
        fetchEnvsVoiceBlob(ref).then(function (blob) {
          if (giftRaw !== key) return;
          giftBlobUrl = URL.createObjectURL(blob);
          els.gvAudio.src = giftBlobUrl;
          try { els.gvAudio.load(); } catch (e) {}
          updateGiftVoicePlayUI();
        }).catch(function () {});
      } else {
        try { els.gvAudio.removeAttribute('src'); els.gvAudio.load(); } catch (e) {}
      }
    }
    updateGiftVoicePlayUI();
  }

  function toggleGiftVoicePlay() {
    if ((!voiceDraft && !voiceRemote) || !els.gvAudio) return;
    if (!els.gvAudio.getAttribute('src')) return;
    if (els.gvAudio.paused || els.gvAudio.ended) {
      try {
        if (els.gvAudio.ended || (isFinite(els.gvAudio.duration) && els.gvAudio.currentTime >= els.gvAudio.duration - 0.05)) els.gvAudio.currentTime = 0;
      } catch (e) {}
      var pr = els.gvAudio.play();
      if (pr && pr.catch) pr.catch(function () { toast('语音试听失败，请再点一次'); });
    } else {
      els.gvAudio.pause();
    }
  }

  function clearGiftVoice() {
    voiceDraft = '';
    voiceBlob = null;
    voiceRemote = '';
    voiceUploading = false;
    voiceUploadError = '';
    voiceUploadPromise = null;
    loadGiftVoicePreview();
    setGiftVoiceUI();
    syncGiftPreview();
  }

  function cancelGiftVoice() {
    if (recState.recording || recState.starting || recState.saving) {
      if (recState.recorder) {
        try {
          recState.recorder.onstop = null;
          recState.recorder.onerror = null;
          recState.recorder.stop();
        } catch (e) {}
      }
      resetRecState();
      setGiftVoiceUI();
    }
    if (els.gvAudio) {
      try { els.gvAudio.pause(); els.gvAudio.currentTime = 0; } catch (e) {}
    }
    updateGiftVoicePlayUI();
  }

  function updateRecTime() {
    if (!recState.recording) return;
    var sec = Math.min(MAX_VOICE_SEC, (Date.now() - recState.startedAt) / 1000);
    if (els.gvTime) els.gvTime.textContent = fmtSec(sec) + ' / ' + fmtSec(MAX_VOICE_SEC);
    if (sec >= MAX_VOICE_SEC) stopVoiceRecord();
  }

  function stopVoiceRecord() {
    if (!recState.recording || !recState.recorder) return;
    recState.recording = false;
    recState.saving = true;
    clearRecTimers();
    recState.elapsed = Math.min(MAX_VOICE_SEC, (Date.now() - recState.startedAt) / 1000);
    if (els.giftVoice) els.giftVoice.classList.remove('is-recording');
    setGiftVoiceUI('正在保存语音…');
    try {
      recState.recorder.stop();
    } catch (e) {
      resetRecState();
      setGiftVoiceUI('录音保存失败，请重试');
      toast('录音保存失败，请重试');
    }
  }

  function finalizeVoiceRecord() {
    var recorder = recState.recorder;
    var chunks = recState.chunks.slice();
    var mime = (recorder && recorder.mimeType) || (chunks[0] && chunks[0].type) || 'audio/webm';
    resetRecState();
    if (!chunks.length) {
      setGiftVoiceUI('没有录到声音，请重试');
      toast('没有录到声音，请重试');
      return;
    }
    var blob = new Blob(chunks, { type: mime });
    if (blob.size < 200) {
      setGiftVoiceUI('没有录到声音，请重试');
      toast('没有录到声音，请重试');
      return;
    }
    voiceBlob = blob;
    blobToVoiceData(blob).then(function (data) {
      if (data.length > MAX_VOICE_URL) {
        voiceBlob = null;
        setGiftVoiceUI('语音有点长，请录短一点再试');
        toast('语音有点长，请录短一点再试');
        return;
      }
      voiceDraft = data;
      voiceRemote = '';
      voiceUploading = false;
      voiceUploadError = '';
      voiceUploadPromise = null;
      loadGiftVoicePreview();
      setGiftVoiceUI('已录好，正在上传语音…');
      syncGiftPreview();
      uploadVoiceDraft();
    }).catch(function () {
      setGiftVoiceUI('语音保存失败，请重试');
      toast('语音保存失败，请重试');
    });
  }

  function startVoiceRecord() {
    if (recState.starting || recState.saving) return;
    if (recState.recording) {
      stopVoiceRecord();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      var unsupported = '当前浏览器不支持录音，请用手机自带浏览器打开再试';
      if (els.gvStatus) els.gvStatus.textContent = unsupported;
      toast(unsupported);
      return;
    }
    try { if (els.gvAudio) els.gvAudio.pause(); } catch (e) {}
    updateGiftVoicePlayUI();
    recState.starting = true;
    setGiftVoiceUI('正在请求麦克风…');
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).catch(function (err) {
      if (err && (err.name === 'OverconstrainedError' || err.name === 'TypeError')) {
        return navigator.mediaDevices.getUserMedia({ audio: true });
      }
      throw err;
    }).then(function (stream) {
      recState.starting = false;
      if (!isOpen(els.giftOverlay)) {
        try {
          var tracks = stream.getTracks();
          for (var i = 0; i < tracks.length; i++) { try { tracks[i].stop(); } catch (e) {} }
        } catch (e) {}
        resetRecState();
        setGiftVoiceUI();
        return;
      }
      recState.stream = stream;
      var mime = pickVoiceMime();
      var recorder = null;
      var opts = { audioBitsPerSecond: 40000 };
      if (mime) opts.mimeType = mime;
      try {
        recorder = new MediaRecorder(stream, opts);
      } catch (e) {
        try {
          recorder = new MediaRecorder(stream);
        } catch (e2) {
          resetRecState();
          setGiftVoiceUI('录音启动失败，请重试');
          toast('录音启动失败，请重试');
          return;
        }
      }
      recState.recorder = recorder;
      recState.chunks = [];
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) recState.chunks.push(e.data); };
      recorder.onstop = function () { finalizeVoiceRecord(); };
      recorder.onerror = function () {
        resetRecState();
        setGiftVoiceUI('录音出错了，请重试');
        toast('录音出错了，请重试');
      };
      try {
        recorder.start();
      } catch (e) {
        resetRecState();
        setGiftVoiceUI('录音启动失败，请重试');
        toast('录音启动失败，请重试');
        return;
      }
      recState.recording = true;
      recState.startedAt = Date.now();
      recState.elapsed = 0;
      if (els.giftVoice) els.giftVoice.classList.add('is-recording');
      setGiftVoiceUI('正在录音，说点什么吧…');
      updateRecTime();
      recState.tick = setInterval(updateRecTime, 200);
      recState.timer = setTimeout(function () {
        if (recState.recording) stopVoiceRecord();
      }, MAX_VOICE_SEC * 1000);
    }).catch(function (err) {
      resetRecState();
      var msg = '录音启动失败，请重试';
      if (err && err.name === 'NotAllowedError') msg = '没有麦克风权限，请在浏览器设置里允许后重试';
      else if (err && err.name === 'NotFoundError') msg = '没有找到麦克风';
      else if (err && err.name === 'SecurityError') msg = '当前环境无法使用麦克风，请用系统浏览器打开';
      setGiftVoiceUI(msg);
      toast(msg);
    });
  }

  /* ---------------- 抽签逻辑 ---------------- */
  var currentFortune = null;
  var freshId = null;
  var drawing = false;
  var drawTimers = [];

  function after(ms, fn) {
    var id = setTimeout(fn, ms);
    drawTimers.push(id);
    return id;
  }

  function clearDrawTimers() {
    for (var i = 0; i < drawTimers.length; i++) clearTimeout(drawTimers[i]);
    drawTimers = [];
  }

  function updateDrawNote() {
    if (!els.drawNote) return;
    els.drawNote.textContent = '共 ' + FORTUNES.length + ' 支好签 · 已集 ' + store.drawn.length + ' / ' + FORTUNES.length;
  }

  function resetDrawStage() {
    clearDrawTimers();
    drawing = false;
    currentFortune = null;
    els.tube.classList.remove('shaking', 'drawing');
    els.drawStage.classList.remove('is-leaving');
    els.drawStage.hidden = false;
    els.fortuneStage.hidden = true;
    els.shakeBtn.disabled = false;
    els.shakeLabel.textContent = '摇一摇 · 抽支签';
    els.fortuneHost.innerHTML = '';
    els.fortuneStage.scrollTop = 0;
    updateDrawNote();
  }

  function pickFortune() {
    var seen = store.drawn;
    var pool = FORTUNES.filter(function (f) {
      return seen.indexOf(f.id) === -1 && f.id !== store.last;
    });
    if (!pool.length) {
      pool = FORTUNES.filter(function (f) { return f.id !== store.last; });
    }
    if (!pool.length) pool = FORTUNES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function renderFortuneCard(f) {
    var count = store.drawn.length;
    return '' +
      '<article class="fortune-card tier-' + f.tier + '">' +
        '<div class="fortune-inner">' +
          '<div class="card-top">' +
            '<div class="seal-stamp">' + f.level + '</div>' +
            '<div class="card-meta"><span>丁未年 · 新年签</span><span>第 <b>' + f.no + '</b> 签</span></div>' +
          '</div>' +
          '<h2 class="fortune-title">' + f.title + '</h2>' +
          '<p class="verse"><span>' + f.verse[0] + '</span><span>' + f.verse[1] + '</span></p>' +
          '<div class="divider"><i></i></div>' +
          '<p class="reading">' + f.reading + '</p>' +
          '<div class="advice">' +
            '<div class="advice-item yi"><span class="advice-tag">宜</span><span class="advice-text">' + f.yi.join(' · ') + '</span></div>' +
            '<div class="advice-item ji"><span class="advice-tag">忌</span><span class="advice-text">' + f.ji.join(' · ') + '</span></div>' +
          '</div>' +
          '<div class="lucky-row">' +
            '<span class="lucky-item">幸运色<i class="lucky-dot" style="background:' + f.hex + '"></i>' + f.color + '</span>' +
            '<span class="lucky-item">幸运数字<b>' + f.num + '</b></span>' +
          '</div>' +
          '<p class="collect-note">已集 ' + count + ' / ' + FORTUNES.length + ' 签 · 心诚则灵</p>' +
        '</div>' +
      '</article>';
  }

  function updateBookUI() {
    var n = store.drawn.length;
    if (els.bookCount) els.bookCount.textContent = String(n);
    if (els.bookProgress) els.bookProgress.textContent = n + ' / ' + FORTUNES.length;
    updateDrawNote();
    renderBookGrid();
  }

  function renderBookGrid() {
    if (!els.bookGrid) return;
    els.bookGrid.innerHTML = FORTUNES.map(function (f) {
      var owned = store.drawn.indexOf(f.id) !== -1;
      if (owned) {
        return '<button type="button" class="book-tile is-owned' + (freshId === f.id ? ' is-fresh' : '') + '" data-id="' + f.id + '">' +
          '<span class="tile-no">' + f.no + '</span>' +
          '<span class="tile-level">' + f.level + '</span>' +
          '<span class="tile-title">' + f.title + '</span>' +
        '</button>';
      }
      return '<div class="book-tile" aria-label="第 ' + f.no + ' 签，待抽">' +
        '<span class="tile-no">' + f.no + '</span>' +
        '<span class="tile-level">待抽</span>' +
        '<span class="tile-title">？？</span>' +
      '</div>';
    }).join('');
  }

  function openDraw() {
    resetDrawStage();
    openOverlay(els.drawOverlay);
  }

  function startDraw() {
    if (drawing) return;
    drawing = true;
    els.shakeBtn.disabled = true;
    els.shakeLabel.textContent = '好签正在赶来…';
    els.tube.classList.remove('drawing');
    void els.tube.offsetWidth;
    els.tube.classList.add('shaking');
    if (window.Sound) window.Sound.shake();
    if (navigator.vibrate) {
      try { navigator.vibrate([12, 40, 12]); } catch (e) {}
    }

    after(520, function () {
      els.tube.classList.add('drawing');
      if (window.Sound) window.Sound.chime();
      if (navigator.vibrate) {
        try { navigator.vibrate(18); } catch (e) {}
      }
    });

    after(1020, function () {
      var f = pickFortune();
      showFortune(f, true);
    });
  }

  function showFortune(f, isNew) {
    currentFortune = f;
    if (isNew) {
      if (store.drawn.indexOf(f.id) === -1) {
        store.drawn.push(f.id);
        freshId = f.id;
      }
      store.last = f.id;
      saveStore();
      updateBookUI();
    } else {
      freshId = null;
    }
    els.fortuneHost.innerHTML = renderFortuneCard(f);
    els.fortuneStage.scrollTop = 0;
    els.drawStage.classList.add('is-leaving');

    after(230, function () {
      els.tube.classList.remove('shaking', 'drawing');
      els.drawStage.hidden = true;
      els.drawStage.classList.remove('is-leaving');
      els.fortuneStage.hidden = false;
      els.fortuneStage.scrollTop = 0;
      drawing = false;
    });
  }

  function showFortuneDirect(f) {
    resetDrawStage();
    currentFortune = f;
    freshId = null;
    els.fortuneHost.innerHTML = renderFortuneCard(f);
    els.drawStage.hidden = true;
    els.fortuneStage.hidden = false;
    els.fortuneStage.scrollTop = 0;
    openOverlay(els.drawOverlay);
  }

  /* ---------------- 祝福卡绘制 ---------------- */
  var SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun","STZhongsong",serif';
  var SANS = '-apple-system,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Arial,sans-serif';

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function roundRect(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.arcTo(x + w, y, x + w, y + rr, rr);
    c.lineTo(x + w, y + h - rr);
    c.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    c.lineTo(x + rr, y + h);
    c.arcTo(x, y + h, x, y + h - rr, rr);
    c.lineTo(x, y + rr);
    c.arcTo(x, y, x + rr, y, rr);
    c.closePath();
  }

  function spacedText(c, text, x, y, spacing, align) {
    align = align || 'center';
    var chars = String(text).split('');
    var widths = [];
    var total = 0;
    var i;
    for (i = 0; i < chars.length; i++) {
      var w = c.measureText(chars[i]).width;
      widths.push(w);
      total += w;
    }
    total += spacing * Math.max(0, chars.length - 1);
    var px = align === 'center' ? x - total / 2 : (align === 'right' ? x - total : x);
    var prev = c.textAlign;
    c.textAlign = 'left';
    for (i = 0; i < chars.length; i++) {
      c.fillText(chars[i], px, y);
      px += widths[i] + spacing;
    }
    c.textAlign = prev;
    return total;
  }

  function wrapLines(c, text, maxWidth) {
    var chars = String(text).split('');
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var test = line + ch;
      if (c.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawBlossom(c, x, y, r, rot, color) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = color;
    for (var i = 0; i < 5; i++) {
      var a = (i * Math.PI * 2) / 5;
      c.beginPath();
      c.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.52, r * 0.36, a, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    c.fillStyle = '#fff3cf';
    c.fill();
    c.restore();
  }

  function buildPoster(f, p) {
    var disp = p && ROLES[p.role] ? getDisp(p) : null;
    var PW = 1080;
    var PH = 1440;
    var c = document.createElement('canvas');
    c.width = PW;
    c.height = PH;
    var x = c.getContext('2d');
    var rng = makeRng(f.id * 7919 + 17);
    var i, g, rg;

    // 夜空底色
    g = x.createLinearGradient(0, 0, 0, PH);
    g.addColorStop(0, '#140406');
    g.addColorStop(0.38, '#2a080b');
    g.addColorStop(0.72, '#4d100f');
    g.addColorStop(1, '#250708');
    x.fillStyle = g;
    x.fillRect(0, 0, PW, PH);

    rg = x.createRadialGradient(842, 238, 20, 842, 238, 620);
    rg.addColorStop(0, 'rgba(255,196,110,0.34)');
    rg.addColorStop(0.45, 'rgba(255,160,90,0.1)');
    rg.addColorStop(1, 'rgba(255,160,90,0)');
    x.fillStyle = rg;
    x.fillRect(0, 0, PW, PH);

    rg = x.createRadialGradient(100, 760, 20, 100, 760, 520);
    rg.addColorStop(0, 'rgba(200,50,36,0.26)');
    rg.addColorStop(1, 'rgba(200,50,36,0)');
    x.fillStyle = rg;
    x.fillRect(0, 0, PW, PH);

    // 星点
    for (i = 0; i < 110; i++) {
      x.beginPath();
      x.arc(rng() * PW, rng() * 880, rng() * 1.8 + 0.6, 0, Math.PI * 2);
      x.fillStyle = 'rgba(255,238,205,' + (rng() * 0.5 + 0.14).toFixed(2) + ')';
      x.fill();
    }

    // 月亮
    var mx = 842, my = 238, mr = 112;
    rg = x.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 2.7);
    rg.addColorStop(0, 'rgba(255,210,140,0.34)');
    rg.addColorStop(0.4, 'rgba(255,190,110,0.12)');
    rg.addColorStop(1, 'rgba(255,190,110,0)');
    x.fillStyle = rg;
    x.beginPath();
    x.arc(mx, my, mr * 2.7, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = 'rgba(246,213,142,0.22)';
    x.lineWidth = 1.6;
    x.beginPath(); x.arc(mx, my, mr + 24, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(246,213,142,0.1)';
    x.beginPath(); x.arc(mx, my, mr + 48, 0, Math.PI * 2); x.stroke();
    rg = x.createRadialGradient(mx - 36, my - 40, 8, mx, my, mr);
    rg.addColorStop(0, '#fff8e4');
    rg.addColorStop(0.45, '#f8dfa9');
    rg.addColorStop(0.82, '#e4b068');
    rg.addColorStop(1, '#cb8e42');
    x.fillStyle = rg;
    x.beginPath();
    x.arc(mx, my, mr, 0, Math.PI * 2);
    x.fill();

    // 静态烟花
    function burst(bx, by, radius, colors, count, alpha) {
      x.save();
      x.globalCompositeOperation = 'lighter';
      x.lineCap = 'round';
      for (var k = 0; k < count; k++) {
        var a = (k / count) * Math.PI * 2 + (rng() - 0.5) * 0.14;
        var r1 = radius * (0.3 + rng() * 0.12);
        var r2 = radius * (0.78 + rng() * 0.22);
        var col = colors[k % colors.length];
        var grad = x.createLinearGradient(bx + Math.cos(a) * r1, by + Math.sin(a) * r1, bx + Math.cos(a) * r2, by + Math.sin(a) * r2);
        grad.addColorStop(0, 'rgba(' + col + ',0)');
        grad.addColorStop(0.45, 'rgba(' + col + ',' + (0.72 * alpha).toFixed(2) + ')');
        grad.addColorStop(1, 'rgba(' + col + ',0)');
        x.strokeStyle = grad;
        x.lineWidth = 3.2;
        x.beginPath();
        x.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1);
        x.lineTo(bx + Math.cos(a) * r2, by + Math.sin(a) * r2);
        x.stroke();
        x.beginPath();
        x.arc(bx + Math.cos(a) * r2, by + Math.sin(a) * r2, 3.4, 0, Math.PI * 2);
        x.fillStyle = 'rgba(' + col + ',' + (0.9 * alpha).toFixed(2) + ')';
        x.fill();
      }
      x.restore();
    }
    burst(150, 382, 160, ['255,214,150', '255,150,110', '255,236,200'], 40, 0.78);
    burst(960, 588, 140, ['255,190,150', '255,224,160', '255,150,120'], 34, 0.54);

    // 梅花枝
    x.save();
    x.lineCap = 'round';
    x.strokeStyle = '#250a0b';
    x.lineWidth = 12;
    x.beginPath();
    x.moveTo(-20, 436);
    x.bezierCurveTo(60, 446, 96, 486, 130, 536);
    x.bezierCurveTo(150, 566, 178, 580, 206, 586);
    x.stroke();
    x.strokeStyle = 'rgba(183,123,62,0.4)';
    x.lineWidth = 1.8;
    x.beginPath();
    x.moveTo(-20, 436);
    x.bezierCurveTo(60, 446, 96, 486, 130, 536);
    x.bezierCurveTo(150, 566, 178, 580, 206, 586);
    x.stroke();
    x.strokeStyle = '#250a0b';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(68, 462);
    x.bezierCurveTo(110, 450, 140, 452, 170, 472);
    x.stroke();
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(104, 500);
    x.bezierCurveTo(86, 524, 68, 536, 42, 544);
    x.stroke();
    x.restore();
    drawBlossom(x, 44, 456, 20, 0.3, '#f6c177');
    drawBlossom(x, 98, 472, 22, 1.1, '#ff9b86');
    drawBlossom(x, 140, 538, 18, 0.6, '#ffe3b0');
    drawBlossom(x, 174, 474, 17, 1.8, '#f6c177');
    drawBlossom(x, 198, 584, 15, 0.2, '#ff9b86');
    drawBlossom(x, 62, 538, 14, 2.2, '#ffb39c');
    drawBlossom(x, 148, 452, 13, 0.9, '#ffe3b0');

    // 远山
    x.fillStyle = 'rgba(85,20,24,0.72)';
    x.beginPath();
    x.moveTo(0, 1320);
    x.bezierCurveTo(140, 1280, 250, 1300, 380, 1265);
    x.bezierCurveTo(500, 1232, 570, 1190, 690, 1215);
    x.bezierCurveTo(800, 1238, 880, 1285, 990, 1258);
    x.bezierCurveTo(1040, 1246, 1065, 1252, 1080, 1260);
    x.lineTo(1080, 1440);
    x.lineTo(0, 1440);
    x.closePath();
    x.fill();

    x.fillStyle = '#2c090b';
    x.beginPath();
    x.moveTo(0, 1352);
    x.bezierCurveTo(120, 1325, 230, 1340, 360, 1310);
    x.bezierCurveTo(480, 1282, 570, 1250, 690, 1275);
    x.bezierCurveTo(800, 1298, 880, 1335, 1000, 1310);
    x.bezierCurveTo(1040, 1302, 1065, 1308, 1080, 1315);
    x.lineTo(1080, 1440);
    x.lineTo(0, 1440);
    x.closePath();
    x.fill();

    x.fillStyle = '#150506';
    x.beginPath();
    x.moveTo(0, 1384);
    x.bezierCurveTo(150, 1362, 270, 1374, 410, 1360);
    x.bezierCurveTo(540, 1346, 630, 1324, 760, 1342);
    x.bezierCurveTo(880, 1358, 980, 1374, 1080, 1360);
    x.lineTo(1080, 1440);
    x.lineTo(0, 1440);
    x.closePath();
    x.fill();

    x.strokeStyle = 'rgba(246,205,134,0.2)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(0, 1320);
    x.bezierCurveTo(140, 1280, 250, 1300, 380, 1265);
    x.bezierCurveTo(500, 1232, 570, 1190, 690, 1215);
    x.bezierCurveTo(800, 1238, 880, 1285, 990, 1258);
    x.bezierCurveTo(1040, 1246, 1065, 1252, 1080, 1260);
    x.stroke();

    // 底部压暗，托住落款
    g = x.createLinearGradient(0, 1250, 0, PH);
    g.addColorStop(0, 'rgba(12,3,5,0)');
    g.addColorStop(1, 'rgba(12,3,5,0.72)');
    x.fillStyle = g;
    x.fillRect(0, 1250, PW, 190);

    // 顶部品牌
    roundRect(x, 84, 78, 78, 78, 16);
    x.fillStyle = '#b5231f';
    x.fill();
    x.strokeStyle = 'rgba(255,224,166,0.68)';
    x.lineWidth = 2;
    roundRect(x, 89, 83, 68, 68, 12);
    x.stroke();
    x.fillStyle = '#ffe4ad';
    x.font = '700 42px ' + SERIF;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('岁', 123, 122);

    x.textBaseline = 'alphabetic';
    x.fillStyle = 'rgba(255,238,210,0.92)';
    x.font = '600 30px ' + SERIF;
    spacedText(x, '岁安 · 新年签', 184, 112, 5, 'left');
    x.fillStyle = 'rgba(246,213,142,0.68)';
    x.font = '500 22px ' + SANS;
    spacedText(x, '2027 · 丁未羊年', 184, 148, 4, 'left');
    x.textAlign = 'right';
    x.fillStyle = 'rgba(246,213,142,0.78)';
    x.font = '600 24px ' + SERIF;
    if (disp) {
      var toShort = disp.toName.length > 7 ? disp.toName.slice(0, 7) + '…' : disp.toName;
      x.fillText('TO · ' + toShort, 996, 114);
    } else {
      x.fillText('NO. ' + f.no, 996, 114);
    }

    // 签级徽章
    x.textAlign = 'center';
    roundRect(x, 422, 312, 236, 54, 27);
    x.fillStyle = 'rgba(255,238,210,0.07)';
    x.fill();
    x.strokeStyle = 'rgba(246,213,142,0.52)';
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = '#f6d590';
    x.font = '600 32px ' + SERIF;
    spacedText(x, f.level, 540, 350, 10, 'center');

    // 标题
    g = x.createLinearGradient(0, 420, 0, 540);
    g.addColorStop(0, '#fff5d6');
    g.addColorStop(0.5, '#f6d590');
    g.addColorStop(1, '#dd9f48');
    x.fillStyle = g;
    x.font = '700 118px ' + SERIF;
    spacedText(x, f.title, 540, 514, 16, 'center');

    x.strokeStyle = 'rgba(246,213,142,0.34)';
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(92, 470); x.lineTo(214, 470);
    x.moveTo(866, 470); x.lineTo(988, 470);
    x.stroke();
    x.fillStyle = '#f3cd86';
    [224, 856].forEach(function (px) {
      x.save();
      x.translate(px, 470);
      x.rotate(Math.PI / 4);
      x.fillRect(-4, -4, 8, 8);
      x.restore();
    });

    // 签诗
    var maxV = Math.max(f.verse[0].length, f.verse[1].length);
    var vf = 42;
    if (maxV > 8) vf = 36;
    if (maxV > 10) vf = 32;
    x.fillStyle = '#f7e7c6';
    x.font = '500 ' + vf + 'px ' + SERIF;
    spacedText(x, f.verse[0], 540, 626, 8, 'center');
    spacedText(x, f.verse[1], 540, 690, 8, 'center');

    // 分隔线
    x.strokeStyle = 'rgba(246,213,142,0.3)';
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(300, 740); x.lineTo(520, 740);
    x.moveTo(560, 740); x.lineTo(780, 740);
    x.stroke();
    x.save();
    x.translate(540, 740);
    x.rotate(Math.PI / 4);
    x.fillStyle = '#e8b45a';
    x.fillRect(-5, -5, 10, 10);
    x.restore();

    // 解签
    x.fillStyle = 'rgba(255,240,220,0.92)';
    x.font = '400 36px ' + SANS;
    x.textAlign = 'center';
    var lines = wrapLines(x, f.reading, 850);
    var lh = 60;
    var ry = lines.length >= 3 ? 798 : 816;
    for (i = 0; i < lines.length; i++) {
      x.fillText(lines[i], 540, ry + i * lh);
    }

    // 宜忌
    var ay = Math.max(976, ry + (lines.length - 1) * lh + 48);
    roundRect(x, 96, ay, 888, 118, 22);
    x.fillStyle = 'rgba(255,238,210,0.075)';
    x.fill();
    x.strokeStyle = 'rgba(246,213,142,0.26)';
    x.lineWidth = 1.5;
    x.stroke();
    x.beginPath();
    x.moveTo(540, ay + 24);
    x.lineTo(540, ay + 94);
    x.strokeStyle = 'rgba(246,213,142,0.2)';
    x.stroke();

    function drawAdvice(colX, tag, text, isJi) {
      roundRect(x, colX, ay + 39, 40, 40, 10);
      x.fillStyle = isJi ? '#6b5442' : '#b5231f';
      x.fill();
      x.fillStyle = '#fff3dc';
      x.font = '700 24px ' + SERIF;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(tag, colX + 20, ay + 60);
      x.textAlign = 'left';
      x.textBaseline = 'alphabetic';
      var fs = 27;
      var maxW = 338;
      x.font = '400 ' + fs + 'px ' + SANS;
      while (x.measureText(text).width > maxW && fs > 17) {
        fs -= 1;
        x.font = '400 ' + fs + 'px ' + SANS;
      }
      x.fillStyle = 'rgba(255,240,220,0.95)';
      x.fillText(text, colX + 54, ay + 66);
    }
    drawAdvice(126, '宜', f.yi.join(' · '), false);
    drawAdvice(576, '忌', f.ji.join(' · '), true);

    // 幸运色与幸运数字
    var ly = ay + 178;
    x.textBaseline = 'alphabetic';
    x.font = '400 30px ' + SANS;
    var w1 = x.measureText('幸运色').width;
    var w2 = x.measureText(f.color).width;
    x.font = '600 32px ' + SERIF;
    var w3 = x.measureText(String(f.num)).width;
    x.font = '400 30px ' + SANS;
    var w4 = x.measureText('幸运数字').width;
    var dotW = 20, gap = 12, groupGap = 46;
    var total = w1 + gap + dotW + 8 + w2 + groupGap + w4 + gap + w3;
    var lx = 540 - total / 2;
    x.textAlign = 'left';
    x.fillStyle = 'rgba(255,238,210,0.86)';
    x.font = '400 30px ' + SANS;
    x.fillText('幸运色', lx, ly);
    lx += w1 + gap;
    x.beginPath();
    x.arc(lx + dotW / 2, ly - 11, 10, 0, Math.PI * 2);
    x.fillStyle = f.hex;
    x.fill();
    x.strokeStyle = 'rgba(255,240,220,0.68)';
    x.lineWidth = 2;
    x.stroke();
    lx += dotW + 8;
    x.fillStyle = 'rgba(255,238,210,0.86)';
    x.font = '400 30px ' + SANS;
    x.fillText(f.color, lx, ly);
    lx += w2 + groupGap;
    x.fillText('幸运数字', lx, ly);
    lx += w4 + gap;
    x.fillStyle = '#f6d590';
    x.font = '600 32px ' + SERIF;
    x.fillText(String(f.num), lx, ly);

    // 落款
    x.textAlign = 'center';
    x.fillStyle = '#f6d590';
    x.font = '600 40px ' + SERIF;
    spacedText(x, '愿你新岁顺遂，万事胜意', 540, 1340, 8, 'center');
    x.fillStyle = 'rgba(255,238,210,0.56)';
    var subLine = disp ? disp.quote : '长按保存 · 把好运分享给想念的人';
    var subSize = 25;
    var subSpacing = 3;
    while (subSize > 16) {
      x.font = '400 ' + subSize + 'px ' + SANS;
      var subW = x.measureText(subLine).width + subSpacing * Math.max(0, subLine.length - 1);
      if (subW <= 880) break;
      subSize--;
    }
    x.font = '400 ' + subSize + 'px ' + SANS;
    spacedText(x, subLine, 540, 1390, subSpacing, 'center');

    // 细金边画框
    x.strokeStyle = 'rgba(246,213,142,0.24)';
    x.lineWidth = 2;
    x.strokeRect(34, 34, PW - 68, PH - 68);
    x.strokeStyle = 'rgba(246,213,142,0.1)';
    x.lineWidth = 1;
    x.strokeRect(44, 44, PW - 88, PH - 88);

    return c.toDataURL('image/png');
  }

  function openShare() {
    if (!currentFortune) return;
    var url;
    try {
      url = buildPoster(currentFortune, personal);
    } catch (e) {
      toast('祝福卡生成失败，请再试一次');
      return;
    }
    els.posterImg.src = url;
    els.posterImg.alt = currentFortune.level + ' · ' + currentFortune.title + ' 新年祝福卡';
    if (els.shareKicker) {
      els.shareKicker.textContent = personal ? ('已带上专属心意' + (personal.voice ? '与语音' : '') + ' · 对方打开链接有惊喜') : '你的专属新年祝福卡';
    }
    openOverlay(els.shareOverlay);
  }

  /* ---------------- 复制祝福语 ---------------- */
  function buildShareText(f) {
    var lines = ['【' + f.level + ' · ' + f.title + '】'];
    if (personal && ROLES[personal.role]) {
      var disp = getDisp(personal);
      lines.push('致 ' + disp.toName + '：' + disp.quote);
      if (personal.voice) lines.push('打开链接，还有一段专属语音给你');
    }
    lines.push(
      f.verse[0] + '，' + f.verse[1] + '。',
      '解签：' + f.reading,
      '宜：' + f.yi.join(' · '),
      '忌：' + f.ji.join(' · '),
      '幸运色：' + f.color + '｜幸运数字：' + f.num,
      '',
      '—— 来自「岁安 · 烟火签」'
    );
    var link = personal ? buildPersonalUrl(personal) : baseUrl();
    if (/^https?:/i.test(link)) {
      lines.push(link);
    }
    return lines.join('\n');
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    if (fallbackCopy(text)) return Promise.resolve(true);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return false;
      });
    }
    return Promise.resolve(false);
  }

  /* ---------------- 事件绑定 ---------------- */
  var lit = false;
  var lastTap = 0;

  function markLit() {
    if (lit) return;
    lit = true;
    els.launchLabel.textContent = '再放一束';
    els.drawBtn.classList.add('is-pulse');
  }

  els.launchBtn.addEventListener('click', function () {
    markLit();
    if (window.Fireworks) {
      if (personal) window.Fireworks.roleFinale(personal.role);
      else window.Fireworks.finale();
    }
  });

  els.drawBtn.addEventListener('click', openDraw);

  var tapEvent = window.PointerEvent ? 'pointerdown' : 'touchstart';
  els.hero.addEventListener(tapEvent, function (e) {
    if (e.target && e.target.closest && e.target.closest('button, a')) return;
    var pt = e.touches ? e.touches[0] : e;
    if (!pt) return;
    var now = Date.now();
    if (now - lastTap < 120) return;
    lastTap = now;
    markLit();
    if (window.Fireworks) window.Fireworks.launchAt(pt.clientX, pt.clientY, personal ? personal.role : null);
  }, { passive: true });

  els.soundBtn.addEventListener('click', function () {
    if (!window.Sound) return;
    var next = !window.Sound.enabled;
    if (next) {
      var ok = window.Sound.setEnabled(true);
      if (!ok) {
        toast('当前环境暂不支持音效');
        return;
      }
      els.soundBtn.classList.add('is-on');
      els.soundBtn.setAttribute('aria-pressed', 'true');
      els.soundBtn.setAttribute('aria-label', '关闭音效');
      window.Sound.chime();
      toast('音效已开启');
    } else {
      window.Sound.setEnabled(false);
      els.soundBtn.classList.remove('is-on');
      els.soundBtn.setAttribute('aria-pressed', 'false');
      els.soundBtn.setAttribute('aria-label', '开启音效');
      toast('音效已关闭');
    }
  });

  els.shakeBtn.addEventListener('click', startDraw);
  els.posterBtn.addEventListener('click', openShare);
  els.againBtn.addEventListener('click', function () {
    resetDrawStage();
    after(140, startDraw);
  });
  els.acceptBtn.addEventListener('click', function () {
    closeOverlay(els.drawOverlay);
    resetDrawStage();
    toast('好签已收入签册');
  });
  els.shareBackBtn.addEventListener('click', function () {
    closeOverlay(els.shareOverlay);
  });
  els.copyBtn.addEventListener('click', function () {
    if (!currentFortune) return;
    copyText(buildShareText(currentFortune)).then(function (ok) {
      if (ok) toast('祝福语已复制，去粘贴给想念的人吧');
      else toast('复制失败，请长按图片转发');
    });
  });

  els.giftBtn.addEventListener('click', openGift);

  // 连续点左上角品牌区域 5 次，进入主人验证
  var brandTrigger = $('.brand');
  var brandTaps = [];
  if (brandTrigger) {
    brandTrigger.addEventListener('click', function () {
      var now = Date.now();
      brandTaps.push(now);
      brandTaps = brandTaps.filter(function (t) { return now - t < 2600; });
      if (brandTaps.length >= 5) {
        brandTaps = [];
        openOwner();
      }
    });
  }

  els.ownerConfirm.addEventListener('click', submitOwner);
  els.ownerCode.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitOwner();
    }
  });
  els.ownerLogout.addEventListener('click', function () {
    closeOverlay(els.ownerOverlay);
    setOwner(false);
  });

  els.letterAccept.addEventListener('click', function () {
    closeOverlay(els.letterOverlay);
    if (personal && window.Fireworks) window.Fireworks.roleFinale(personal.role);
  });

  els.letterDraw.addEventListener('click', function () {
    closeOverlay(els.letterOverlay);
    openDraw();
  });

  els.giftRoles.addEventListener('click', function (e) {
    var chip = e.target.closest ? e.target.closest('.role-chip') : null;
    if (!chip) return;
    var key = chip.getAttribute('data-role');
    if (!ROLES[key]) return;
    selectedRole = key;
    var chips = els.giftRoles.querySelectorAll('.role-chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('is-active', chips[i] === chip);
    syncGiftPreview();
  });

  els.giftName.addEventListener('input', syncGiftPreview);
  els.giftMsg.addEventListener('input', syncGiftPreview);

  function copyPersonalLink(p) {
    copyText(buildPersonalUrl(p)).then(function (ok) {
      if (!ok) {
        toast('复制失败，请手动复制链接');
        return;
      }
      if (location.protocol === 'file:') toast('已复制本地链接；发布上线后才能发给朋友');
      else toast(p.voice ? '专属链接（含语音）已复制，去发给 TA 吧' : '专属链接已复制，去发给 TA 吧');
    });
  }

  function preparePersonalWithShortVoice() {
    syncGiftPreview();
    var p = readGiftForm();
    if (voiceDraft && !voiceRemote) {
      return ensureVoiceUploaded().then(function (ref) {
        if (!ref) return { failed: true };
        p.voice = ref;
        return { p: p, failed: false };
      });
    }
    if (voiceRemote) p.voice = voiceRemote;
    return Promise.resolve({ p: p, failed: false });
  }

  els.giftCopyBtn.addEventListener('click', function () {
    preparePersonalWithShortVoice().then(function (res) {
      if (res.failed) {
        toast('语音上传失败，请检查网络后重试');
        return;
      }
      copyPersonalLink(res.p);
    });
  });

  els.giftPreviewBtn.addEventListener('click', function () {
    preparePersonalWithShortVoice().then(function (res) {
      if (res.failed) {
        toast('语音上传失败，请检查网络后重试');
        return;
      }
      closeOverlay(els.giftOverlay);
      applyPersonal(res.p, { showLetter: true, updateUrl: true });
    });
  });

  els.giftReset.addEventListener('click', function () {
    clearGiftVoice();
    closeOverlay(els.giftOverlay);
    applyPersonal(null, { updateUrl: true });
    toast('已恢复普通版');
  });

  els.gvRec.addEventListener('click', startVoiceRecord);
  els.gvPlay.addEventListener('click', toggleGiftVoicePlay);
  els.gvDel.addEventListener('click', function () {
    clearGiftVoice();
    setGiftVoiceUI('已删除语音，可重新录音');
  });
  if (els.gvAudio) {
    ['play', 'pause', 'ended', 'loadedmetadata'].forEach(function (evt) {
      els.gvAudio.addEventListener(evt, updateGiftVoicePlayUI);
    });
    els.gvAudio.addEventListener('error', function () {
      if (els.gvInfo && voiceDraft) els.gvInfo.textContent = '试听失败，但仍会随链接发给 TA';
    });
  }

  if (els.heroVoiceBtn) els.heroVoiceBtn.addEventListener('click', toggleVoicePlayback);
  if (els.letterVoice) els.letterVoice.addEventListener('click', toggleVoicePlayback);
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'error'].forEach(function (evt) {
    voiceAudio.addEventListener(evt, onVoiceAudioEvent);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && recState.recording) stopVoiceRecord();
  });

  els.bookBtn.addEventListener('click', function () {
    renderBookGrid();
    openOverlay(els.bookOverlay);
  });

  els.bookGrid.addEventListener('click', function (e) {
    var tile = e.target.closest ? e.target.closest('.book-tile.is-owned') : null;
    if (!tile) return;
    var id = Number(tile.getAttribute('data-id'));
    var f = null;
    for (var i = 0; i < FORTUNES.length; i++) {
      if (FORTUNES[i].id === id) { f = FORTUNES[i]; break; }
    }
    if (!f) return;
    closeOverlay(els.bookOverlay);
    freshId = null;
    renderBookGrid();
    setTimeout(function () { showFortuneDirect(f); }, 220);
  });

  document.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', function () {
      var which = el.getAttribute('data-close');
      if (which === 'share') {
        closeOverlay(els.shareOverlay);
      } else if (which === 'book') {
        closeOverlay(els.bookOverlay);
        freshId = null;
        renderBookGrid();
      } else if (which === 'letter') {
        closeOverlay(els.letterOverlay);
      } else if (which === 'gift') {
        closeOverlay(els.giftOverlay);
      } else if (which === 'owner') {
        closeOverlay(els.ownerOverlay);
      } else if (which === 'draw') {
        closeOverlay(els.drawOverlay);
        resetDrawStage();
      }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (isOpen(els.ownerOverlay)) {
      closeOverlay(els.ownerOverlay);
    } else if (isOpen(els.giftOverlay)) {
      closeOverlay(els.giftOverlay);
    } else if (isOpen(els.shareOverlay)) {
      closeOverlay(els.shareOverlay);
    } else if (isOpen(els.bookOverlay)) {
      closeOverlay(els.bookOverlay);
      freshId = null;
      renderBookGrid();
    } else if (isOpen(els.letterOverlay)) {
      closeOverlay(els.letterOverlay);
    } else if (isOpen(els.drawOverlay)) {
      closeOverlay(els.drawOverlay);
      resetDrawStage();
    }
  });

  /* ---------------- 背景星点 ---------------- */
  function initStars() {
    var host = document.getElementById('stars');
    if (!host) return;
    var frag = document.createDocumentFragment();
    var count = reducedMotion ? 22 : 46;
    for (var i = 0; i < count; i++) {
      var s = document.createElement('span');
      s.className = 'star';
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 100).toFixed(2) + '%';
      var size = (Math.random() * 1.6 + 1).toFixed(1);
      s.style.width = size + 'px';
      s.style.height = size + 'px';
      s.style.animationDelay = (-Math.random() * 4).toFixed(2) + 's';
      s.style.animationDuration = (2.8 + Math.random() * 3).toFixed(2) + 's';
      if (Math.random() < 0.3) s.style.background = '#ffd9a0';
      frag.appendChild(s);
    }
    host.appendChild(frag);
  }

  /* ---------------- 启动 ---------------- */
  loadStore();
  initStars();
  updateBookUI();
  initOwner();
  initPersonal();
})();
