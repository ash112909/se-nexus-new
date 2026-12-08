// Module-level session state — persists across nav
var _diagSessions = [];
var _diagActiveId = null;

function _dsEnsure() {
  if (!_diagSessions.length) {
    var s = { id: 'ds-' + Date.now(), title: 'New chat', messages: [], createdAt: Date.now() };
    _diagSessions.push(s);
    _diagActiveId = s.id;
  }
}
_dsEnsure();

var _DS = {
  getSessions: function() { return _diagSessions; },
  getActive: function() {
    return _diagSessions.filter(function(s) { return s.id === _diagActiveId; })[0] || _diagSessions[0] || null;
  },
  createSession: function(t) {
    var s = { id: 'ds-' + Date.now(), title: t || 'New chat', messages: [], createdAt: Date.now() };
    _diagSessions.unshift(s); _diagActiveId = s.id; return s;
  },
  setActive: function(id) { _diagActiveId = id; },
  deleteSession: function(id) {
    _diagSessions = _diagSessions.filter(function(s) { return s.id !== id; });
    if (_diagActiveId === id) _diagActiveId = _diagSessions.length ? _diagSessions[0].id : null;
    _dsEnsure();
  },
  getMessages: function() { var a = _DS.getActive(); return a ? a.messages : []; },
  addMessage: function(msg) {
    var a = _DS.getActive();
    if (!a) { _DS.createSession('New chat'); a = _DS.getActive(); }
    a.messages.push(msg);
    if (msg.role === 'user' && a.messages.filter(function(m) { return m.role === 'user'; }).length === 1)
      a.title = (msg.text || '').slice(0, 40) || 'New chat';
  },
  clearMessages: function() { var a = _DS.getActive(); if (a) a.messages = []; }
};

SE.titles = SE.titles || {};
SE.titles.diagnostics = 'Diagnostic Assistant';

SE.views.diagnostics = function(el, p) {
  var _ctx = { type: 'none' };

  // ── Session helpers ───────────────────────────────────────────────────────
  function renderSessions() {
    var panel = document.getElementById('diag-sessions-panel');
    if (!panel) return;
    var sessions = _DS.getSessions();
    var active = _DS.getActive();
    var activeId = active ? active.id : null;
    panel.innerHTML =
      '<div class="ds-header">' +
        '<button class="ds-new-btn" onclick="diagNewChat()">' + SE.icon('plus-small') + ' New chat</button>' +
      '</div>' +
      '<div class="ds-list">' +
        (sessions.length === 0 ? '<div style="padding:12px 10px;font-size:11px;color:var(--muted);text-align:center;">No previous chats</div>' : '') +
        sessions.map(function(s) {
          return '<div class="ds-item ' + (s.id === activeId ? 'ds-item-active' : '') + '" onclick="diagSwitchSession(\'' + s.id + '\')">' +
            '<div class="ds-item-title">' + escHtml(s.title) + '</div>' +
            '<div class="ds-item-foot">' +
              '<span class="ds-item-time">' + _relTime(s.createdAt) + '</span>' +
              '<button class="ds-item-del" onclick="event.stopPropagation();diagDeleteSession(\'' + s.id + '\')" title="Delete">' + SE.icon('trash') + '</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
  }

  function _relTime(ts) {
    var diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  window.diagNewChat = function() {
    _DS.createSession('New chat');
    renderSessions();
    renderMessages();
    renderContextBar();
    var inp = document.getElementById('diag-chat-input');
    if (inp) inp.focus();
  };

  window.diagSwitchSession = function(id) {
    _DS.setActive(id);
    renderSessions();
    renderMessages();
  };

  window.diagDeleteSession = function(id) {
    _DS.deleteSession(id);
    renderSessions();
    renderMessages();
  };

  // ── Cart state ────────────────────────────────────────────────────────────
  var _diagCart = [];
  var _cartOpen = false;

  var PART_INFO = {
    'SKJ-103100':  { desc: 'Lift Cylinder Seal Kit (full)',      price: 148.00 },
    'SKJ-103278':  { desc: 'Pressure Relief Valve Assembly',     price: 212.50 },
    'SKJ-103445':  { desc: 'Cylinder Rod Wiper Seal',            price: 42.00  },
    'SKJ-103512':  { desc: 'Cylinder Piston Seal',               price: 58.00  },
    'SKJ-103601':  { desc: 'Hydraulic Pump O-ring Set',          price: 24.00  },
    'SKJ-CHK-302': { desc: 'Check Valve — Lift Circuit',    price: 94.00  },
    'SKJ-HYD-200': { desc: 'Gear Pump — Complete',          price: 485.00 },
    'SKJ-HYD-201': { desc: 'Gear Pump Seal Kit',                 price: 67.50  },
    'SKJ-HF046-1G':{ desc: 'Hydraulic Fluid ISO 46 AW (1 gal)', price: 18.00  },
    'SKJ-104880':  { desc: 'Hydraulic Filter Element 10-micron', price: 32.00  },
    'SKJ-SOL-301': { desc: 'Lift Solenoid Valve Coil',           price: 88.00  },
    'SKJ-BAT-500': { desc: '6V 220Ah Battery (each)',            price: 310.00 },
    'SKJ-CHR-501': { desc: 'Battery Charger — 24V',         price: 560.00 },
    'SKJ-CTL-502': { desc: 'Base Controller Board',              price: 1420.00},
    'SKJ-JOY-503': { desc: 'Platform Joystick Module',           price: 640.00 },
    'SKJ-LIM-504': { desc: 'Descent Safety Bar Limit Switch',    price: 44.00  },
    'SKJ-MTR-400': { desc: 'Drive Motor — Brushless 24V',   price: 890.00 },
    'SKJ-HUB-401': { desc: 'Drive Hub Assembly',                 price: 245.00 },
    'SKJ-PAD-601': { desc: 'Scissor Arm Wear Pad Set (8pc)',     price: 76.00  },
    'SKJ-PIN-600': { desc: 'Scissor Arm Pin 25mm',               price: 38.00  }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  function escHtml(str) {
    return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderMd(text) {
    return (text || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '</p><p class="rp">')
      .replace(/\n/g, '<br>');
  }

  function severityBadge(sev) {
    var map = {
      critical: ['var(--danger)', 'var(--tint-danger)', 'CRITICAL'],
      high:     ['var(--warning)', 'var(--tint-warning)', 'HIGH'],
      medium:   ['var(--warning)', 'var(--tint-warning)', 'MEDIUM'],
      low:      ['var(--ink)', 'var(--tint-warning)', 'LOW']
    };
    var m = map[sev] || map.low;
    return '<span style="background:' + m[1] + ';color:' + m[0] + ';border:1px solid ' + m[0] + '30;border-radius:4px;padding:1px 7px;font-size:10px;font-weight:700;letter-spacing:.7px;">' + m[2] + '</span>';
  }

  function partInfo(partNo) { return PART_INFO[partNo] || { desc: partNo, price: null }; }

  function cartTotal() {
    return _diagCart.reduce(function(s, i) { return s + (i.price || 0) * i.qty; }, 0);
  }

  function cartHasItem(partNo) {
    return _diagCart.some(function(i) { return i.partNo === partNo; });
  }

  // ── Context helpers ───────────────────────────────────────────────────────
  function ctxLabel(ctx) {
    if (!ctx || ctx.type === 'none') return 'General';
    if (ctx.type === 'wo') {
      var wo = SE.wo && SE.wo(ctx.woId);
      return wo ? 'WO #' + wo.id + ' — ' + wo.machine : 'WO #' + ctx.woId;
    }
    if (ctx.type === 'parts') return ctx.query ? 'Parts: "' + ctx.query + '"' : 'Parts search';
    return 'General';
  }
  function ctxIcon(ctx) {
    if (!ctx || ctx.type === 'none') return 'comment';
    if (ctx.type === 'wo') return 'clipboard-list';
    if (ctx.type === 'parts') return 'search';
    return 'comment';
  }
  function ctxColor(ctx) {
    if (!ctx || ctx.type === 'none') return 'var(--muted)';
    if (ctx.type === 'wo') return 'var(--ink)';
    if (ctx.type === 'parts') return '#7C6FF7';
    return 'var(--muted)';
  }

  // ── Rich response card ────────────────────────────────────────────────────
  function renderAiCard(resp) {
    var sev = severityBadge(resp.severity);

    var stepsHtml = resp.steps && resp.steps.length
      ? '<div class="rc-section">' +
          '<div class="rc-section-lbl">Step-by-step procedure</div>' +
          '<ol class="rc-steps">' + resp.steps.map(function(s) { return '<li>' + renderMd(s) + '</li>'; }).join('') + '</ol>' +
        '</div>'
      : '';

    var manualsHtml = resp.manualRefs && resp.manualRefs.length
      ? '<div class="rc-section">' +
          '<div class="rc-section-lbl">Manual references</div>' +
          '<div class="rc-chips">' + resp.manualRefs.map(function(ref) {
            return '<span class="rc-chip rc-chip-manual" onclick="diagOpenManual(\'' + ref.id + '\',\'' + escHtml(ref.title) + '\')" title="' + escHtml(ref.summary || '') + '">' +
              SE.icon('book-alt') + ' Ch.' + ref.chapter + ' — ' + escHtml(ref.title) +
              '<span style="opacity:.6;margin-left:3px;">p.' + ref.page + '</span>' +
            '</span>';
          }).join('') + '</div>' +
        '</div>'
      : '';

    var fcHtml = resp.faultCodes && resp.faultCodes.length
      ? '<div class="rc-chips" style="margin-bottom:8px;">' +
          resp.faultCodes.map(function(fc) {
            return '<span class="rc-chip rc-chip-fc" onclick="diagLookupFc(\'' + fc + '\')">' + fc + '</span>';
          }).join('') +
        '</div>'
      : '';

    var partsHtml = resp.parts && resp.parts.length
      ? '<div class="rc-section">' +
          '<div class="rc-section-lbl">Recommended parts</div>' +
          '<div class="rc-parts">' + resp.parts.map(function(p) {
            var pi = partInfo(p);
            var inCart = cartHasItem(p);
            var pid = 'pcard-' + p.replace(/[^A-Za-z0-9]/g, '-');
            return '<div class="rc-part-card" id="' + pid + '">' +
              '<div class="rc-part-no">' + p + '</div>' +
              '<div class="rc-part-desc">' + escHtml(pi.desc) + '</div>' +
              '<div class="rc-part-foot">' +
                (pi.price ? '<span class="rc-part-price">$' + pi.price.toFixed(2) + '</span>' : '') +
                (inCart
                  ? '<button class="rc-part-btn rc-part-btn-added" disabled>' + SE.icon('check') + ' In cart</button>'
                  : '<button class="rc-part-btn" onclick="diagAddToCart(\'' + p + '\')">' + SE.icon('shopping-cart') + ' Add to cart</button>') +
              '</div>' +
            '</div>';
          }).join('') + '</div>' +
        '</div>'
      : '';

    return '<div class="response-card">' +
      '<div class="rc-header">' +
        '<div class="rc-meta">' +
          '<span class="rc-tag">SmartEquip AI · ' + escHtml(resp.machine || 'SJIII 3219') + '</span>' +
          sev +
        '</div>' +
        '<div class="rc-title">' + escHtml(resp.title) + '</div>' +
      '</div>' +
      '<div class="rc-body">' +
        fcHtml +
        '<p class="rp">' + renderMd(resp.body) + '</p>' +
        stepsHtml +
        manualsHtml +
        partsHtml +
      '</div>' +
    '</div>';
  }

  // ── Cart panel ────────────────────────────────────────────────────────────
  function renderCart() {
    var wrap = document.getElementById('diag-cart-panel');
    if (!wrap) return;
    if (!_cartOpen || !_diagCart.length) {
      wrap.innerHTML = '';
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'flex';
    var total = cartTotal();
    var rows = _diagCart.map(function(item, i) {
      return '<div class="cart-row">' +
        '<div class="cart-row-info">' +
          '<div class="cart-row-no">' + item.partNo + '</div>' +
          '<div class="cart-row-desc">' + escHtml(item.desc) + '</div>' +
        '</div>' +
        '<div class="cart-row-right">' +
          '<div class="cart-qty-ctrl">' +
            '<button onclick="diagCartQty(' + i + ',-1)">−</button>' +
            '<span>' + item.qty + '</span>' +
            '<button onclick="diagCartQty(' + i + ',1)">+</button>' +
          '</div>' +
          (item.price ? '<div class="cart-row-price">$' + (item.price * item.qty).toFixed(2) + '</div>' : '') +
          '<button class="cart-row-del" onclick="diagCartRemove(' + i + ')" title="Remove">' + SE.icon('cross-small') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');
    wrap.innerHTML =
      '<div class="cart-header">' +
        '<div class="cart-title">' + SE.icon('shopping-cart') + ' Parts Cart (' + _diagCart.length + ')</div>' +
        '<button class="cart-close-btn" onclick="diagToggleCart()">' + SE.icon('cross-small') + '</button>' +
      '</div>' +
      '<div class="cart-rows">' + rows + '</div>' +
      '<div class="cart-footer">' +
        '<div class="cart-actions">' +
          '<button class="btn btn-secondary" onclick="diagSaveToList()">' +
            SE.icon('star') + 'Save to list' +
          '</button>' +
          '<button class="btn btn-brand" onclick="diagAddToWO()">' +
            SE.icon('clipboard-list') + 'Add to work order · $' + total.toFixed(2) +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderCartBadge() {
    var btn = document.getElementById('diag-cart-btn');
    if (!btn) return;
    var badge = btn.querySelector('.cart-badge');
    if (badge) badge.textContent = _diagCart.length || '';
    btn.style.display = _diagCart.length ? 'flex' : 'none';
  }

  // ── Messages ──────────────────────────────────────────────────────────────
  function renderMessages() {
    var area = document.getElementById('diag-chat-area');
    if (!area) return;
    var history = _DS.getMessages();
    if (!history.length) {
      area.innerHTML =
        '<div style="text-align:center;padding:48px 20px;">' +
          '<div style="width:48px;height:48px;background:var(--chip-high-bg);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;color:var(--chip-high-ink);margin:0 auto 14px;">' + SE.icon('star') + '</div>' +
          '<div style="font-size:14px;font-weight:600;color:var(--ink);margin-bottom:6px;">Diagnostic Assistant — Skyjack SJIII 3219</div>' +
          '<div style="font-size:13px;color:var(--muted);max-width:320px;margin:0 auto;line-height:1.6;">Describe a fault code, symptom, or ask about a service interval. Parts can be added to a cart and converted to a work order.</div>' +
        '</div>';
      return;
    }
    area.innerHTML = history.map(function(msg) {
      if (msg.role === 'system') {
        return '<div class="msg-system">' + SE.icon('arrow-small-right') + ' ' + escHtml(msg.text) + '</div>';
      }
      if (msg.role === 'user') {
        var ctxPill = msg.ctx && msg.ctx.type !== 'none'
          ? '<div class="msg-ctx-pill" style="color:' + ctxColor(msg.ctx) + ';border-color:' + ctxColor(msg.ctx) + '40;">' +
              SE.icon(ctxIcon(msg.ctx)) + ' ' + ctxLabel(msg.ctx) +
            '</div>'
          : '';
        return '<div class="msg-user">' + ctxPill + '<div class="msg-user-bubble">' + escHtml(msg.text) + '</div></div>';
      }
      if (msg.role === 'ai' && msg.resp) {
        return '<div class="msg-ai">' +
          '<div class="ai-avatar">' + SE.icon('star') + '</div>' +
          '<div class="ai-bubble">' + renderAiCard(msg.resp) + '</div>' +
        '</div>';
      }
      return '<div class="msg-ai">' +
        '<div class="ai-avatar">' + SE.icon('star') + '</div>' +
        '<div class="ai-bubble">' +
          '<div class="response-card">' +
            '<div class="rc-header"><div class="rc-title">SmartEquip AI</div></div>' +
            '<div class="rc-body"><p class="rp">' + escHtml(msg.text) + '</p></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    area.scrollTop = area.scrollHeight;
  }

  function renderContextBar() {
    var bar = document.getElementById('diag-ctx-bar');
    if (!bar) return;
    var color = ctxColor(_ctx);
    var iconName = ctxIcon(_ctx);
    var label = ctxLabel(_ctx);
    var detail = '';
    if (_ctx.type === 'wo') {
      var wo = SE.wo && SE.wo(_ctx.woId);
      if (wo) detail = '<span class="ctx-detail">' + (wo.asset || '') + ' · ' + wo.status + '</span>';
    }
    bar.innerHTML =
      '<div class="ctx-active" style="border-color:' + color + '20;background:' + color + '10;">' +
        SE.icon(iconName) +
        '<span class="ctx-active-label" style="color:' + color + ';">' + label + '</span>' +
        detail +
        '<button class="ctx-switch-btn" onclick="diagSwitchContext()">Switch context ' + SE.icon('swap') + '</button>' +
      '</div>' +
      (_ctx.type !== 'none' ? '<button class="ctx-clear-btn" onclick="diagClearContext()" title="Remove context">' + SE.icon('cross-small') + '</button>' : '');
  }

  // ── Send ──────────────────────────────────────────────────────────────────
  function sendMessage() {
    var inp = document.getElementById('diag-chat-input');
    if (!inp) return;
    var text = inp.value.trim();
    if (!text) return;
    _DS.addMessage({ role: 'user', text: text, ctx: { type: _ctx.type, woId: _ctx.woId, query: _ctx.query } });
    inp.value = '';
    renderSessions();
    renderMessages();
    setTimeout(function() {
      var resp = diagGenerateResponse(text, _ctx);
      _DS.addMessage({ role: 'ai', resp: resp });
      renderMessages();
    }, 500);
  }

  // ── Cart actions ──────────────────────────────────────────────────────────
  window.diagAddToCart = function(partNo) {
    if (cartHasItem(partNo)) return;
    var pi = partInfo(partNo);
    _diagCart.push({ partNo: partNo, qty: 1, desc: pi.desc, price: pi.price });
    var id = 'pcard-' + partNo.replace(/[^A-Za-z0-9]/g, '-');
    var card = document.getElementById(id);
    if (card) {
      var btn = card.querySelector('.rc-part-btn');
      if (btn) btn.outerHTML = '<button class="rc-part-btn rc-part-btn-added" disabled>' + SE.icon('check') + ' In cart</button>';
    }
    if (!_cartOpen) _cartOpen = true;
    renderCart();
    renderCartBadge();
  };

  window.diagCartQty = function(idx, delta) {
    _diagCart[idx].qty = Math.max(1, (_diagCart[idx].qty || 1) + delta);
    renderCart();
  };

  window.diagCartRemove = function(idx) {
    _diagCart.splice(idx, 1);
    if (!_diagCart.length) _cartOpen = false;
    renderCart();
    renderCartBadge();
    renderMessages();
  };

  window.diagToggleCart = function() {
    _cartOpen = !_cartOpen;
    renderCart();
  };

  window.diagLookupFc = function(code) {
    var inp = document.getElementById('diag-chat-input');
    if (inp) { inp.value = 'Fault code ' + code; inp.focus(); }
  };

  window.diagOpenManual = function(sectionId, title) {
    var sec = (window.SJ3219_SECTIONS || []).filter(function(s) { return s.id === sectionId; })[0];
    var pdfPage = sec ? sec.pdfPage : null;
    var pdfFile = window.SJIII_MANUAL_PDF || 'manuals/skj-3219-service.pdf';
    var pdfSrc = pdfFile + (pdfPage ? '#page=' + pdfPage : '');
    var manPage = sec ? sec.page : null;

    var existing = document.getElementById('diag-pdf-fullscreen');
    if (existing) existing.remove();

    var ov = document.createElement('div');
    ov.id = 'diag-pdf-fullscreen';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0D0D0D;display:flex;flex-direction:column;';
    ov.innerHTML =
      '<div style="background:#0D0D0D;padding:8px 14px;display:flex;align-items:center;gap:10px;flex-shrink:0;border-bottom:0.5px solid #2A2D35;">' +
        SE.icon('book-alt') +
        '<span style="color:var(--muted);font-size:11px;flex:1;">Skyjack SJIII Series Operating Manual (ANSI/CSA) · ' + escHtml(title || '') + '</span>' +
        (manPage ? '<span style="font-size:11px;color:var(--muted);display:flex;align-items:center;gap:4px;">' + SE.icon('marker') + ' Page ' + manPage + '</span>' : '') +
        '<a href="' + pdfFile + '" download style="font-size:11px;color:rgba(255,255,255,.6);background:#0A0A0A;border:0.5px solid #3C4052;border-radius:5px;padding:4px 10px;text-decoration:none;display:flex;align-items:center;gap:4px;">' + SE.icon('download') + ' Download</a>' +
        '<button onclick="document.getElementById(\'diag-pdf-fullscreen\').remove();" style="background:rgba(255,255,255,.1);border:0.5px solid #3C4052;border-radius:5px;padding:4px 10px;color:#FFF;cursor:pointer;font-size:12px;font-family:inherit;">Close</button>' +
      '</div>' +
      '<iframe src="' + pdfSrc + '" style="flex:1;border:none;background:#525659;width:100%;" title="' + escHtml(title || 'Manual') + '"></iframe>';
    document.body.appendChild(ov);
  };

  // ── Close dialog helper ───────────────────────────────────────────────────
  function _closeDialog() {
    var btns = document.querySelectorAll('[data-dlg-close]');
    if (btns.length) btns[btns.length - 1].click();
  }

  // ── WO flows ──────────────────────────────────────────────────────────────
  window.diagCreateWO = function() {
    if (!SE.work || typeof SE.work.newDialog !== 'function') {
      SE.ui.dialog({ title: 'Error', body: '<p style="font-size:13px;color:var(--muted);">Work order form not available.</p>', foot: '<button data-dlg-close>Close</button>' });
      return;
    }
    SE.work.newDialog({
      onCreate: function(newWO) {
        _diagCart = [];
        _cartOpen = false;
        renderCart();
        renderCartBadge();
        renderMessages();
        SE.ui.dialog({
          title: 'Work order created',
          body: '<div style="text-align:center;padding:12px 0;">' +
                  '<div style="font-size:32px;margin-bottom:8px;color:var(--ink);">✓</div>' +
                  '<div style="font-size:14px;font-weight:600;color:var(--ink);margin-bottom:4px;">Work Order #' + (newWO ? newWO.id : '') + ' created</div>' +
                  '<div style="font-size:13px;color:var(--muted);">Skyjack SJIII 3219 · parts attached</div>' +
                '</div>',
          foot: '<button data-dlg-close>Close</button>'
        });
      }
    });
  };

  // Combined WO picker — matches the part card's "Add to work order" flow
  window.diagAddToWO = function() {
    var openWos = SE.allWorkOrders ? SE.allWorkOrders().filter(function(w) { return w.status !== 'Done' && !SE.state.cancelled[w.id]; }) : [];
    var rows = openWos.map(function(w) {
      return '<label class="wo-pick-row"><input type="radio" name="diag-wo-pick" value="' + SE.esc(w.id) + '">' +
        '<span class="wo-pick-label"><b>#' + SE.esc(w.id) + '</b><span>' + SE.esc(w.issue || w.equip) + ' · ' + SE.esc(w.equip) + '</span></span>' +
      '</label>';
    }).join('');
    var body = (rows ? '<div class="wo-pick-list">' + rows + '</div>' : '') +
      '<button class="btn btn-secondary" type="button" id="diag-wo-pick-new" style="margin-top:8px;width:100%;">' + SE.icon('plus') + 'Create new work order</button>';
    var dlg = SE.ui.dialog({
      title: 'Add to work order',
      body: body,
      foot: '<button class="btn btn-secondary" type="button" data-dlg-close>Cancel</button>' +
            (rows ? '<button class="btn btn-brand" type="button" id="diag-wo-pick-confirm">Add to order</button>' : ''),
    });
    dlg.el.querySelector('#diag-wo-pick-new').addEventListener('click', function() {
      dlg.close();
      if (!SE.work || typeof SE.work.newDialog !== 'function') return;
      SE.work.newDialog({ onCreate: function(newWO) {
        _diagCart = []; _cartOpen = false;
        renderCart(); renderCartBadge(); renderMessages();
        SE.toast('Work order #' + (newWO ? newWO.id : '') + ' created', 'check');
      }});
    });
    var confirmBtn = dlg.el.querySelector('#diag-wo-pick-confirm');
    if (confirmBtn) confirmBtn.addEventListener('click', function() {
      var sel = dlg.el.querySelector('input[name="diag-wo-pick"]:checked');
      if (!sel) { SE.toast('Select a work order first', 'exclamation'); return; }
      dlg.close();
      _diagCart = []; _cartOpen = false;
      renderCart(); renderCartBadge(); renderMessages();
      SE.toast('Parts added to work order #' + sel.value, 'check');
    });
  };

  // Save all cart parts to a shopping list
  window.diagSaveToList = function() {
    if (!_diagCart.length) return;
    var D = SE.data, esc = SE.esc, icon = SE.icon, UI = SE.ui;
    var myId = D.user.username;

    function doAddAll(listId) {
      var list = SE.list(listId);
      if (!list) return;
      var added = 0;
      _diagCart.forEach(function(item) {
        var pn = item.partNo;
        var exists = list.items.some(function(i) { return i.pn === pn; });
        if (!exists) { list.items.push({ pn: pn, qty: item.qty }); added++; }
      });
      if (SE.saveLists) SE.saveLists();
      SE.toast(added + ' part' + (added !== 1 ? 's' : '') + ' saved to "' + list.name + '"', 'star');
    }

    function buildRows() {
      var cur = SE.lists ? SE.lists().filter(function(l) { return !l.ownerId || l.ownerId === myId; }) : [];
      return cur.map(function(l) {
        return '<div class="slp-row" data-slpick="' + esc(l.id) + '">' +
          '<span class="slp-name">' + esc(l.name) + '</span>' +
          '<span class="slp-cnt">' + l.items.length + ' part' + (l.items.length !== 1 ? 's' : '') + '</span>' +
          '<button type="button" class="btn btn-secondary slp-add" data-slpick="' + esc(l.id) + '">Add</button>' +
        '</div>';
      }).join('') || '<p class="slp-empty">No lists yet.</p>';
    }

    var createHtml = '<div id="slp-create" style="display:none;border-top:1px solid var(--line);padding:12px 0 4px;">' +
      '<input id="slp-new-name" placeholder="New list name…" class="slp-new-input" />' +
      '<div style="display:flex;gap:8px;margin-top:8px;">' +
        '<button type="button" class="btn btn-primary" id="slp-new-save">Create &amp; add</button>' +
        '<button type="button" class="btn btn-secondary" id="slp-new-cancel">Cancel</button>' +
      '</div></div>';

    var dlg = UI.dialog({
      title: 'Save to list',
      body: '<div style="margin-bottom:12px;font-size:13px;color:var(--muted);">Saving ' + _diagCart.length + ' part' + (_diagCart.length !== 1 ? 's' : '') + ' from cart</div>' +
        '<div id="slp-rows">' + buildRows() + '</div>' +
        '<button type="button" class="btn btn-secondary slp-new-toggle" style="margin-top:8px;width:100%;">' + icon('plus-small') + 'Create new list</button>' +
        createHtml,
      foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Close</button>',
    });

    dlg.el.addEventListener('click', function(e) {
      var pick = e.target.closest('[data-slpick]');
      if (pick) { dlg.close(); doAddAll(pick.dataset.slpick); return; }
      if (e.target.closest('.slp-new-toggle')) {
        var c = dlg.el.querySelector('#slp-create'); c.style.display = 'block';
        var inp = dlg.el.querySelector('#slp-new-name'); if (inp) inp.focus();
        return;
      }
      if (e.target.closest('#slp-new-save')) {
        var name = (dlg.el.querySelector('#slp-new-name') || {}).value || '';
        if (!name.trim()) return;
        var newList = { id: 'sl-' + Date.now().toString(36), name: name.trim(), description: '', tag: D.listTags[0], machine: null, items: [], ownerId: myId, pinned: false, public: false, updatedBy: D.user.name, updatedAt: SE.lx ? SE.lx.today() : '' };
        if (SE.lists) SE.lists().unshift(newList);
        if (SE.saveLists) SE.saveLists();
        dlg.close(); doAddAll(newList.id);
        return;
      }
      if (e.target.closest('#slp-new-cancel')) {
        var cr = dlg.el.querySelector('#slp-create'); if (cr) cr.style.display = 'none'; return;
      }
    });
  };

  window.diagAddToExistingWO = function() {
    var _done = { 'Done': 1, 'Cancelled': 1, 'Delivered': 1 };
    var wos = SE.allWorkOrders ? SE.allWorkOrders().filter(function(w) { return !_done[w.status]; }) : [];
    if (!wos.length) {
      SE.ui.dialog({ title: 'No active orders', body: '<p style="font-size:13px;color:var(--muted);">There are no active work orders to add parts to. Create a new work order instead.</p>', foot: '<button data-dlg-close>Close</button>' });
      return;
    }
    SE.ui.dialog({
      title: 'Add parts to existing work order',
      body: '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Select the order to add ' + _diagCart.length + ' part(s) to:</div>' +
              wos.map(function(wo) {
                return '<div class="ctx-option" onclick="diagConfirmAddToWO(' + wo.id + ')" style="cursor:pointer;">' +
                  SE.icon('clipboard-list') +
                  '<div style="flex:1;">' +
                    '<div style="font-size:12px;font-weight:600;color:var(--ink);">Order #' + wo.id + ' — ' + escHtml(wo.machine || '') + '</div>' +
                    '<div style="font-size:11px;color:var(--muted);">' + (wo.asset || '') + ' · ' + (wo.status || '') + '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<style>.ctx-option{display:flex;align-items:center;gap:10px;padding:10px 12px;border:0.5px solid var(--line);border-radius:9px;transition:background .1s;}.ctx-option:hover{background:var(--sunken);}</style>',
      foot: '<button data-dlg-close>Cancel</button>'
    });
  };

  window.diagConfirmAddToWO = function(woId) {
    _closeDialog();
    _diagCart = [];
    _cartOpen = false;
    renderCart();
    renderCartBadge();
    renderMessages();
    SE.ui.dialog({
      title: 'Parts added',
      body: '<div style="text-align:center;padding:12px 0;font-size:13px;color:var(--muted);">Parts have been added to Work Order #' + woId + '.</div>',
      foot: '<button data-dlg-close>Close</button>'
    });
  };

  // ── Context switcher ──────────────────────────────────────────────────────
  window.diagSwitchContext = function() {
    var _done = { 'Done': 1, 'Cancelled': 1, 'Delivered': 1 };
    var wos = SE.allWorkOrders ? SE.allWorkOrders().filter(function(w) { return !_done[w.status]; }) : [];
    var partsQ = _ctx.type === 'parts' ? (_ctx.query || '') : '';
    SE.ui.dialog({
      title: 'Switch context',
      body: '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<div class="ctx-option ' + (_ctx.type === 'none' ? 'selected' : '') + '" onclick="diagSetCtx(\'none\')">' +
                SE.icon('comment') +
                '<div style="flex:1;"><div style="font-size:12px;font-weight:600;color:var(--ink);">General question</div><div style="font-size:11px;color:var(--muted);">No machine or WO attached</div></div>' +
              '</div>' +
              '<div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin:8px 0 2px;">Parts lookup</div>' +
              '<div class="ctx-option ' + (_ctx.type === 'parts' ? 'selected' : '') + '" id="ctx-parts-opt" style="' + (_ctx.type === 'parts' ? 'border-color:#7C6FF7;background:#F5F4FF;' : '') + '">' +
                SE.icon('search') +
                '<div style="flex:1;">' +
                  '<div style="font-size:12px;font-weight:600;color:var(--ink);margin-bottom:5px;">Parts search context</div>' +
                  '<input id="ctx-parts-query" type="text" placeholder="Part number or description…" value="' + escHtml(partsQ) + '" onclick="event.stopPropagation()" style="width:100%;border:1px solid var(--line);border-radius:6px;padding:6px 9px;font-size:12px;font-family:inherit;outline:none;box-sizing:border-box;color:var(--ink);" onfocus="this.style.borderColor=\'#7C6FF7\'" onblur="this.style.borderColor=\'var(--line)\'"/>' +
                  '<div style="font-size:11px;color:var(--muted);margin-top:4px;">AI will focus answers on this part or category</div>' +
                '</div>' +
                '<button onclick="event.stopPropagation();var q=document.getElementById(\'ctx-parts-query\').value.trim();if(q)diagSetCtx(\'parts\',null,q);" style="background:#7C6FF7;border:none;border-radius:6px;padding:5px 11px;font-size:11px;font-weight:600;color:#FFF;cursor:pointer;font-family:inherit;flex-shrink:0;">Set</button>' +
              '</div>' +
              '<div style="font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin:8px 0 2px;">Work orders</div>' +
              (wos.length
                ? wos.map(function(w) {
                    var isSel = _ctx.type === 'wo' && _ctx.woId === w.id;
                    return '<div class="ctx-option ' + (isSel ? 'selected' : '') + '" onclick="diagSetCtx(\'wo\',' + w.id + ')" ' + (isSel ? 'style="border-color:var(--brand);background:var(--chip-high-bg);"' : '') + '>' +
                      SE.icon('clipboard-list') +
                      '<div style="flex:1;"><div style="font-size:12px;font-weight:600;color:var(--ink);">Order #' + w.id + ' — ' + escHtml(w.machine || '') + '</div><div style="font-size:11px;color:var(--muted);">' + (w.asset || '') + ' · ' + (w.status || '') + '</div></div>' +
                    '</div>';
                  }).join('')
                : '<div style="font-size:12px;color:var(--muted);padding:8px 12px;">No active work orders</div>') +
            '</div>' +
            '<style>.ctx-option{display:flex;align-items:center;gap:10px;padding:10px 12px;border:0.5px solid var(--line);border-radius:9px;cursor:pointer;transition:background .1s;}.ctx-option:hover{background:var(--sunken);}.ctx-option.selected{background:var(--sunken);border-color:var(--line-strong);}</style>',
      foot: '<button data-dlg-close>Cancel</button>'
    });
  };

  window.diagSetCtx = function(type, woId, partsQuery) {
    var prev = ctxLabel(_ctx);
    if (type === 'none') _ctx = { type: 'none' };
    else if (type === 'wo') _ctx = { type: 'wo', woId: woId };
    else if (type === 'parts') _ctx = { type: 'parts', query: partsQuery || '' };
    var next = ctxLabel(_ctx);
    _closeDialog();
    if (prev !== next) _DS.addMessage({ role: 'system', text: 'Context switched to: ' + next });
    renderContextBar();
    renderMessages();
    var inp = document.getElementById('diag-chat-input');
    if (inp) inp.focus();
  };

  window.diagClearContext = function() {
    _ctx = { type: 'none' };
    _DS.addMessage({ role: 'system', text: 'Context cleared.' });
    renderContextBar();
    renderMessages();
  };

  // ── Layout ────────────────────────────────────────────────────────────────
  var s = SE.shell(el, {
    nav: 'diagnostics',
    title: 'Diagnostic Assistant',
    sub: '',
    crumbs: [['Home', 'home'], ['Diagnostic Assistant', null]],
    body: ''
  });

  // Make the diagnostics page fill the full viewport height edge-to-edge.
  // The shell is a CSS grid (.shell); .main is a grid item. For .main to
  // fill the full height the grid row must be 1fr, and .main itself must be
  // a flex container so its children can grow into it.
  var _mainEl = s.content.closest('.main');
  var _shellEl = _mainEl ? _mainEl.closest('.shell') : null;
  var _mainOrigStyle = _mainEl ? _mainEl.style.cssText : '';
  var _shellOrigRows = _shellEl ? _shellEl.style.gridTemplateRows : '';

  if (_shellEl) _shellEl.style.gridTemplateRows = '1fr';
  if (_mainEl) _mainEl.style.cssText = 'padding:0;display:flex;flex-direction:column;min-height:0;overflow:hidden;';

  s.content.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden;padding:0;max-width:none;gap:0;margin:0;';

  // Keep the page-head (title + breadcrumbs) but give it its own padding.
  var _pageHead = s.content.querySelector('.page-head');
  if (_pageHead) { _pageHead.style.cssText = 'flex-shrink:0;padding:20px 32px 16px;border-bottom:0.5px solid var(--line);'; }

  // Inject styles into <head> so they don't wipe the page-head
  var _diagStyle = document.createElement('style');
  _diagStyle.id = 'diag-view-styles';
  _diagStyle.textContent =
'.diag-view .i{width:1em;height:1em;display:inline-flex;vertical-align:middle;fill:currentColor;flex-shrink:0;}\n' +
'.diag-layout{flex:1;display:flex;min-height:0;overflow:hidden;}\n' +
'.diag-main{flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden;}\n' +
'#diag-sessions-panel{width:210px;flex-shrink:0;border-right:0.5px solid var(--line);background:var(--container-low);display:flex;flex-direction:column;overflow:hidden;}\n' +
'.ds-header{padding:12px;border-bottom:0.5px solid var(--line);flex-shrink:0;}\n' +
'.ds-new-btn{width:100%;background:var(--surface);border:1px solid var(--line-strong);border-radius:12px;padding:0 16px;height:44px;font-size:14px;font-weight:600;color:var(--ink);cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:8px;}\n' +
'.ds-new-btn:hover{background:var(--container-low);}\n' +
'.ds-list{flex:1;overflow-y:auto;padding:6px 6px;}\n' +
'.ds-item{padding:8px 10px;border-radius:7px;cursor:pointer;margin-bottom:2px;}\n' +
'.ds-item:hover{background:var(--container-high);}\n' +
'.ds-item-active{background:var(--container-high) !important;border:0.5px solid var(--line-strong);}\n' +
'.ds-item-title{font-size:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4;}\n' +
'.ds-item-active .ds-item-title{color:var(--ink);font-weight:600;}\n' +
'.ds-item-foot{display:flex;align-items:center;justify-content:space-between;margin-top:3px;}\n' +
'.ds-item-time{font-size:10px;color:var(--muted);}\n' +
'.ds-item-del{background:none;border:none;color:var(--muted);cursor:pointer;padding:0;display:none;align-items:center;justify-content:center;width:18px;height:18px;border-radius:3px;}\n' +
'.ds-item:hover .ds-item-del,.ds-item-active .ds-item-del{display:flex;}\n' +
'.ds-item-del:hover{background:var(--tint-danger);color:var(--danger);}\n' +
'.diag-ctx-strip{background:var(--sunken);padding:0 22px;height:44px;display:flex;align-items:center;gap:8px;border-bottom:0.5px solid var(--line);flex-shrink:0;}\n' +
'.ctx-active{display:flex;align-items:center;gap:7px;padding:5px 12px;border-radius:8px;border:1px solid;flex:1;}\n' +
'.ctx-active-label{font-size:13px;font-weight:600;flex:1;}\n' +
'.ctx-detail{font-size:11px;color:var(--muted);padding-left:6px;border-left:1px solid var(--line);margin-left:2px;}\n' +
'.ctx-switch-btn{margin-left:auto;background:var(--surface);border:1px solid var(--line-strong);border-radius:8px;padding:4px 12px;font-size:12px;font-weight:600;color:var(--ink);cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:4px;white-space:nowrap;}\n' +
'.ctx-switch-btn:hover{background:var(--container-low);}\n' +
'.ctx-clear-btn{width:26px;height:26px;background:none;border:0.5px solid var(--line);border-radius:6px;color:var(--muted);cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;}\n' +
'.ctx-clear-btn:hover{border-color:var(--danger);color:var(--danger);}\n' +
'.diag-toolbar{background:var(--sunken);border-bottom:0.5px solid var(--line);padding:0 22px;height:52px;display:flex;align-items:center;gap:8px;flex-shrink:0;}\n' +
'.diag-clear-btn{font-size:13px;font-weight:600;color:var(--ink);background:var(--surface);border:1px solid var(--line-strong);border-radius:10px;padding:0 14px;height:36px;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:6px;}\n' +
'.diag-clear-btn:hover{background:var(--container);}\n' +
'.diag-cart-btn{font-size:13px;font-weight:600;color:var(--chip-high-ink);background:var(--chip-high-bg);border:1px solid var(--brand);border-radius:10px;padding:0 14px;height:36px;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:6px;}\n' +
'.diag-cart-btn:hover{background:var(--tint-warning);}\n' +
'.cart-badge{background:var(--inverse);color:var(--ink-inverse);border-radius:10px;padding:0 5px;font-size:10px;font-weight:700;min-width:16px;text-align:center;}\n' +
'.chat-area{flex:1;overflow-y:auto;padding:20px 24px;display:flex;flex-direction:column;gap:18px;}\n' +
'.msg-system{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--muted);justify-content:center;padding:2px 0;}\n' +
'.msg-user{display:flex;flex-direction:column;align-items:flex-end;gap:4px;}\n' +
'.msg-ctx-pill{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:600;padding:2px 7px;border-radius:5px;border:1px solid;}\n' +
'.msg-user-bubble{background:var(--brand);color:var(--brand-on);border-radius:14px 14px 4px 14px;padding:12px 16px;max-width:60%;font-size:14px;line-height:1.5;}\n' +
'.msg-ai{display:flex;gap:12px;align-items:flex-start;}\n' +
'.ai-avatar{width:32px;height:32px;background:var(--container-high);border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px;color:var(--ink);flex-shrink:0;margin-top:2px;}\n' +
'.ai-bubble{flex:1;min-width:0;}\n' +
'.response-card{background:var(--surface);border:0.5px solid var(--line);border-radius:12px;overflow:hidden;}\n' +
'.rc-header{padding:12px 16px 10px;border-bottom:0.5px solid var(--container);}\n' +
'.rc-meta{display:flex;align-items:center;gap:8px;margin-bottom:6px;}\n' +
'.rc-tag{font-size:11px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);}\n' +
'.rc-title{font-size:15px;font-weight:700;color:var(--ink);line-height:1.3;}\n' +
'.rc-body{padding:14px 16px;display:flex;flex-direction:column;gap:14px;}\n' +
'p.rp{margin:0;font-size:14px;color:var(--ink);line-height:1.6;}\n' +
'.rc-section{display:flex;flex-direction:column;gap:6px;}\n' +
'.rc-section-lbl{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted);}\n' +
'.rc-steps{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;}\n' +
'.rc-steps li{font-size:13px;color:var(--ink);line-height:1.55;}\n' +
'.rc-chips{display:flex;flex-wrap:wrap;gap:5px;}\n' +
'.rc-chip{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:500;cursor:pointer;border:1px solid;}\n' +
'.rc-chip-manual{background:var(--chip-high-bg);color:var(--chip-high-ink);border-color:var(--brand);}\n' +
'.rc-chip-manual:hover{background:var(--tint-warning);}\n' +
'.rc-chip-fc{background:var(--chip-high-bg);color:var(--chip-warning);border-color:var(--brand);}\n' +
'.rc-chip-fc:hover{background:var(--tint-warning);}\n' +
'.rc-parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;}\n' +
'.rc-part-card{background:var(--sunken);border:0.5px solid var(--line);border-radius:9px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;}\n' +
'.rc-part-no{font-size:11px;font-weight:700;color:#7C6FF7;font-family:monospace;}\n' +
'.rc-part-desc{font-size:12px;color:var(--ink);flex:1;line-height:1.4;}\n' +
'.rc-part-foot{display:flex;align-items:center;justify-content:space-between;margin-top:6px;}\n' +
'.rc-part-price{font-size:12px;font-weight:600;color:var(--ink);}\n' +
'.rc-part-btn{font-size:11px;font-weight:600;color:var(--chip-high-ink);background:var(--chip-high-bg);border:1px solid var(--brand);border-radius:5px;padding:3px 8px;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:3px;}\n' +
'.rc-part-btn:hover{background:var(--tint-warning);}\n' +
'.rc-part-btn-added{color:var(--success);background:var(--tint-success);border-color:var(--success);cursor:default;}\n' +
'#diag-cart-panel{width:300px;flex-shrink:0;border-left:0.5px solid var(--line);background:var(--sunken);display:flex;flex-direction:column;overflow:hidden;}\n' +
'.cart-header{padding:14px 16px;border-bottom:0.5px solid var(--line);display:flex;align-items:center;justify-content:space-between;background:var(--surface);flex-shrink:0;}\n' +
'.cart-title{font-size:14px;font-weight:700;color:var(--ink);display:flex;align-items:center;gap:6px;}\n' +
'.cart-close-btn{width:24px;height:24px;background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;justify-content:center;border-radius:4px;}\n' +
'.cart-close-btn:hover{background:var(--container);color:var(--ink);}\n' +
'.cart-rows{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px;}\n' +
'.cart-row{background:var(--surface);border:0.5px solid var(--line);border-radius:8px;padding:11px 12px;display:flex;align-items:center;gap:8px;}\n' +
'.cart-row-info{flex:1;min-width:0;}\n' +
'.cart-row-no{font-size:11px;font-weight:700;color:#7C6FF7;font-family:monospace;}\n' +
'.cart-row-desc{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}\n' +
'.cart-row-right{display:flex;align-items:center;gap:6px;flex-shrink:0;}\n' +
'.cart-qty-ctrl{display:flex;align-items:center;gap:2px;}\n' +
'.cart-qty-ctrl button{width:20px;height:20px;background:var(--container);border:none;border-radius:4px;cursor:pointer;font-size:13px;line-height:1;color:var(--ink);display:flex;align-items:center;justify-content:center;}\n' +
'.cart-qty-ctrl span{font-size:13px;font-weight:600;color:var(--ink);width:20px;text-align:center;}\n' +
'.cart-row-price{font-size:11px;font-weight:600;color:var(--ink);width:46px;text-align:right;}\n' +
'.cart-row-del{width:22px;height:22px;background:none;border:none;cursor:pointer;color:var(--muted);display:flex;align-items:center;justify-content:center;border-radius:4px;}\n' +
'.cart-row-del:hover{background:var(--tint-danger);color:var(--danger);}\n' +
'.cart-footer{border-top:0.5px solid var(--line);padding:14px 16px;background:var(--surface);flex-shrink:0;}\n' +
'.cart-actions{display:flex;flex-direction:column;gap:6px;}\n' +
'.cart-actions .btn{width:100%;justify-content:center;}\n' +
'.input-area{background:var(--surface);border-top:0.5px solid var(--line);padding:14px 24px;flex-shrink:0;}\n' +
'.input-row{display:flex;align-items:flex-end;gap:10px;}\n' +
'.input-wrap{flex:1;position:relative;}\n' +
'.input-box{width:100%;min-height:44px;max-height:120px;background:var(--container-low);border:1.5px solid var(--line);border-radius:12px;padding:11px 16px;font-size:15px;font-family:inherit;color:var(--ink);outline:none;resize:none;line-height:1.5;box-sizing:border-box;}\n' +
'.input-box:focus{border-color:var(--ink);background:var(--surface);}\n' +
'.input-box::placeholder{color:var(--muted);}\n' +
'.send-btn{width:44px;height:44px;background:var(--brand);border:none;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px;color:var(--brand-on);flex-shrink:0;}\n' +
'.send-btn:hover{background:var(--brand-pressed);}\n' +
'.input-hints{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;}\n' +
'.hint-chip{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:5px 11px;cursor:pointer;color:var(--ink);font-size:12px;}\n' +
'.hint-chip:hover{background:var(--container);border-color:var(--line-strong);}\n' +
  document.head.appendChild(_diagStyle);

  var _diagWrap = document.createElement('div');
  _diagWrap.className = 'diag-view';
  _diagWrap.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden;';
  _diagWrap.innerHTML =
'<div class="diag-ctx-strip" id="diag-ctx-bar"></div>' +
'<div class="diag-layout">' +
  '<div id="diag-sessions-panel"></div>' +
  '<div class="diag-main">' +
    '<div class="diag-toolbar">' +
      '<button class="diag-clear-btn" id="diag-clear-btn">' + SE.icon('trash') + ' Clear chat</button>' +
      '<button class="diag-cart-btn" id="diag-cart-btn" onclick="diagToggleCart()" style="display:none;">' +
        SE.icon('shopping-cart') +
        'Cart <span class="cart-badge">0</span>' +
      '</button>' +
    '</div>' +
    '<div class="chat-area" id="diag-chat-area"></div>' +
    '<div class="input-area">' +
      '<div class="input-row">' +
        '<div class="input-wrap">' +
          '<textarea class="input-box" id="diag-chat-input" rows="1" placeholder="Describe a fault, enter a code (e.g. HYD-04), or ask about service intervals…"></textarea>' +
        '</div>' +
        '<button class="send-btn" id="diag-send-btn">' + SE.icon('arrow-small-right') + '</button>' +
      '</div>' +
      '<div class="input-hints">' +
        '<span class="hint-chip" onclick="document.getElementById(\'diag-chat-input\').value=\'Fault code HYD-04 — platform won\\\'t elevate\';document.getElementById(\'diag-chat-input\').focus();">HYD-04 — won\'t elevate</span>' +
        '<span class="hint-chip" onclick="document.getElementById(\'diag-chat-input\').value=\'Platform is drifting down slowly on its own\';document.getElementById(\'diag-chat-input\').focus();">Platform drift</span>' +
        '<span class="hint-chip" onclick="document.getElementById(\'diag-chat-input\').value=\'There is a hydraulic fluid leak near the cylinder\';document.getElementById(\'diag-chat-input\').focus();">Hydraulic leak</span>' +
        '<span class="hint-chip" onclick="document.getElementById(\'diag-chat-input\').value=\'Machine won\\\'t drive, wheels not turning\';document.getElementById(\'diag-chat-input\').focus();">Won\'t drive</span>' +
        '<span class="hint-chip" onclick="document.getElementById(\'diag-chat-input\').value=\'What is the maintenance schedule?\';document.getElementById(\'diag-chat-input\').focus();">Maintenance intervals</span>' +
      '</div>' +
    '</div>' +
  '</div>' +
  '<div id="diag-cart-panel" style="display:none;"></div>' +
'</div>';

  s.content.appendChild(_diagWrap);

  renderContextBar();
  renderSessions();
  renderMessages();
  renderCartBadge();

  document.getElementById('diag-send-btn').addEventListener('click', sendMessage);
  document.getElementById('diag-chat-input').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  document.getElementById('diag-clear-btn').addEventListener('click', function() {
    SE.ui.dialog({
      title: 'Clear chat?',
      body: '<p style="font-size:14px;color:var(--ink);margin:0;">Clear all messages in this conversation?</p>',
      foot: '<button class="btn btn-secondary" data-dlg-close>Cancel</button>' +
            '<button class="btn btn-primary" data-dlg-close onclick="window._diagClearConfirm()" style="margin-left:8px;">Clear</button>'
    });
  });

  window._diagClearConfirm = function() {
    _DS.clearMessages();
    renderMessages();
    renderSessions();
  };


  function cleanup() {
    var pdfOv = document.getElementById('diag-pdf-fullscreen');
    if (pdfOv) pdfOv.remove();
    var styleEl = document.getElementById('diag-view-styles');
    if (styleEl) styleEl.remove();
    if (_shellEl) _shellEl.style.gridTemplateRows = _shellOrigRows;
    if (_mainEl) _mainEl.style.cssText = _mainOrigStyle;
  }

  return cleanup;
};
