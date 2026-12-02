/* Knowledge Base (B7; DES-26 Knowledge Base and News & Bulletins surfaces; legacy web 59 and 60, legacy
   mobile 58 and 59), web. 1 library for what the fleet should know: recalls, service bulletins, supplier
   notices and how-to articles. Featured carousel (marketing kit, M8) while nothing is searched; kind filter
   with counts; a search field in the header's search slot; rows open the item (article). Manuals keep their
   own library, linked at the foot.
   Manage articles tab (#/kb?tab=manage): full CMS article editor for supervisors.
   State: #/kb   #/kb?kind=Recall   #/kb?q=lowering   #/kb?tab=manage   #/kb?tab=edit&id=cms-seed-1 */
SE.titles.kb = 'Knowledge Base';

/* ── CMS manage-articles view ────────────────────────────────────────────── */
function _kbManageList(el, p) {
  var esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var cms = SE.cms;
  var filter = p.filter || 'all';
  var now = new Date();
  var FILTERS = [['all','All'],['published','Published'],['draft','Draft'],['scheduled','Scheduled'],['expired','Expired']];
  var STATUS_TONE = { published: 'warning', draft: 'neutral', scheduled: 'info', expired: 'danger' };

  function getStatus(a) {
    if (a.status === 'draft') return 'draft';
    if (a.status === 'scheduled') return 'scheduled';
    if (a.expiryDate && new Date(a.expiryDate) < now) return 'expired';
    return 'published';
  }

  function render() {
    var all = cms.getArticles('all');
    var c = { all: all.length, published: 0, draft: 0, scheduled: 0, expired: 0 };
    all.forEach(function (a) { var st = getStatus(a); if (c[st] !== undefined) c[st]++; });
    var filtered = filter === 'all' ? all : all.filter(function (a) { return getStatus(a) === filter; });

    el.querySelector('#kbcms-seg').innerHTML = UI.seg('Status', FILTERS.map(function (f) { return [f[0], f[1], c[f[0]]]; }), filter);

    if (!filtered.length) {
      el.querySelector('#kbcms-list').innerHTML = UI.empty({ icon: 'document', tone: 'neutral',
        title: 'No ' + (filter === 'all' ? '' : filter + ' ') + 'articles yet',
        text: filter === 'all' ? 'Create the first article for your fleet.' : 'Nothing in this filter.' });
      return;
    }

    var cols = [['Article'], ['Status', 'nowrap'], ['Type', 'nowrap'], ['Priority', 'nowrap'], ['Posted by', 'nowrap'], ['', 'nowrap']];
    var rows = filtered.map(function (a) {
      var status = getStatus(a);
      var tm = cms.TYPES[a.type] || cms.TYPES.notice;
      var pri = cms.PRIORITIES.find(function (pr) { return pr.value === a.priority; }) || cms.PRIORITIES[2];
      return [
        '<b>' + esc(a.title) + '</b>' + (a.summary ? '<span class="sub">' + esc(a.summary.slice(0, 70) + (a.summary.length > 70 ? '…' : '')) + '</span>' : ''),
        SE.chip(status.charAt(0).toUpperCase() + status.slice(1), STATUS_TONE[status] || 'neutral'),
        '<span style="background:' + esc(tm.bg) + ';color:' + esc(tm.color) + ';padding:2px 8px;border-radius:6px;font-size:11px;font-weight:600;">' + esc(tm.label) + '</span>',
        esc(pri.label),
        esc(a.poster || '') + (a.postedDate ? '<span class="sub">' + esc(a.postedDate) + '</span>' : ''),
        '<div style="display:flex;gap:6px;justify-content:flex-end;">' +
          '<button class="btn btn-secondary" style="height:32px;padding:0 10px;" data-cms-edit="' + esc(a.id) + '" aria-label="Edit">' + icon('pencil') + '</button>' +
          '<button class="btn btn-danger" style="height:32px;padding:0 10px;" data-cms-delete="' + esc(a.id) + '" aria-label="Delete">' + icon('trash') + '</button>' +
        '</div>',
      ];
    });
    el.querySelector('#kbcms-list').innerHTML = UI.table(cols, rows, {
      rowAttrs: function (i) { return 'data-row="' + esc(filtered[i].id) + '" tabindex="0"'; }
    });
  }

  var s = SE.shell(el, {
    nav: 'kb', title: 'Knowledge Base', crumbs: [['Home', 'home'], ['Knowledge Base', 'kb']],
    sub: 'Manage articles',
    actions: '<button class="btn btn-secondary" data-kb-back>' + icon('arrow-small-left') + 'Library</button>' +
             '<button class="btn btn-primary" data-cms-new>' + icon('plus-small') + 'New article</button>',
    body: '<section class="sec"><div id="kbcms-seg" style="margin-bottom:16px;"></div><div id="kbcms-list"></div></section>',
  });
  render();

  el.addEventListener('click', function (e) {
    var t = e.target.closest('button, tr[data-row]');
    if (!t) return;
    if (t.hasAttribute('data-kb-back')) { SE.go('kb'); return; }
    if (t.hasAttribute('data-cms-new')) { SE.go('kb', { params: { tab: 'edit' } }); return; }
    if (t.dataset.seg !== undefined) {
      filter = t.dataset.seg;
      history.replaceState(null, '', '#/kb?tab=manage' + (filter !== 'all' ? '&filter=' + filter : ''));
      render(); return;
    }
    if (t.hasAttribute('data-cms-delete')) {
      e.stopPropagation();
      var did = t.dataset.cmsDelete;
      (function () {
        var dlg = UI.dialog({
          title: 'Delete article',
          body: '<p style="font-size:14px;color:var(--muted);">This will permanently remove the article. This cannot be undone.</p>',
          foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button>' +
                '<button type="button" class="btn btn-danger" id="kbcms-confirm-del">Delete</button>',
        });
        dlg.el.querySelector('#kbcms-confirm-del').addEventListener('click', function () {
          SE.cms.deleteArticle(did); dlg.close(); render();
        });
      }());
      return;
    }
    if (t.hasAttribute('data-cms-edit')) { SE.go('kb', { params: { tab: 'edit', id: t.dataset.cmsEdit } }); return; }
    if (t.dataset.row) { SE.go('kb', { params: { tab: 'edit', id: t.dataset.row } }); }
  });

  el.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('tr[data-row]');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); SE.go('kb', { params: { tab: 'edit', id: r.dataset.row } }); }
  });

  return s.cleanup;
}

function _kbManageEdit(el, p) {
  var esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var cms = SE.cms;
  var editId = p.id || null;
  var existing = editId ? cms.getArticle(editId) : null;
  var a = existing || {
    id: 'cms-' + Date.now(), type: 'fleet', subtype: 'Operations', priority: 'medium',
    status: 'draft', postAs: 'news',
    title: '', summary: '', body: '',
    poster: SE.data.user ? SE.data.user.short : '',
    postedDate: new Date().toISOString().slice(0, 10),
    expiryDate: '', language: 'en',
    tags: [], attachments: [], locations: ['all'],
    banner: false, bannerDismissible: true, bannerText: '',
    orderMsg: false, placement: '', showOnOrders: false, vendorName: '',
  };

  var tm = cms.TYPES[a.type] || cms.TYPES.notice;
  var subtypeOpts = (cms.SUBTYPES[a.type] || []).map(function (s) {
    return '<option value="' + esc(s) + '"' + (a.subtype === s ? ' selected' : '') + '>' + esc(s) + '</option>';
  }).join('');
  var locationOpts = '<option value="all"' + ((a.locations || []).indexOf('all') >= 0 ? ' selected' : '') + '>All locations</option>' +
    SE.data.locations.map(function (l) {
      return '<option value="' + esc(l.id) + '"' + ((a.locations || []).indexOf(l.id) >= 0 ? ' selected' : '') + '>' + esc(l.name) + '</option>';
    }).join('');

  function panel(hdr, body) {
    return '<div style="background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;margin-bottom:16px;">' +
      '<div style="padding:12px 18px;border-bottom:1px solid var(--line);font-size:12px;font-weight:700;color:var(--ink);display:flex;align-items:center;gap:6px;">' + hdr + '</div>' +
      '<div style="padding:16px;display:flex;flex-direction:column;gap:14px;">' + body + '</div>' +
    '</div>';
  }
  function fr(label, ctrl) { return '<div class="form-row"><label>' + label + '</label>' + ctrl + '</div>'; }
  function inp(id, type, placeholder, value) {
    return '<div class="control"><input id="' + id + '" type="' + (type || 'text') + '" placeholder="' + esc(placeholder || '') + '" value="' + esc(value || '') + '"/></div>';
  }
  function sel(id, opts) { return '<div class="control"><select id="' + id + '">' + opts + '</select></div>'; }
  function area(id, placeholder, value) {
    return '<div class="control area"><textarea id="' + id + '" rows="8" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea></div>';
  }
  function chkRow(id, label, checked) {
    return '<label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;">' +
      '<input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + ' style="width:16px;height:16px;accent-color:var(--ink);cursor:pointer;"/>' + label + '</label>';
  }

  var editorBody =
    '<div style="display:grid;grid-template-columns:1fr 340px;gap:20px;align-items:start;padding:4px 0 40px;">' +
      /* left column */
      '<div>' +
        panel(icon('document') + ' Article content',
          fr('Title *', inp('kbcms-f-title', 'text', 'Headline — clear and specific', a.title)) +
          fr('Summary / teaser', inp('kbcms-f-summary', 'text', 'One-sentence description shown in the news feed', a.summary)) +
          fr('Body *', area('kbcms-f-body', 'Full article content…', a.body)) +
          fr('Tags (comma-separated)', inp('kbcms-f-tags', 'text', 'e.g. hydraulics, safety, toyota', (a.tags || []).join(', ')))
        ) +
        panel(icon('receipt') + ' Transactional messages',
          '<div style="background:var(--sunken);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;">' +
            '<span style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;">Fleet order message</span>' +
            chkRow('kbcms-f-ordermsg', 'Show this article as a message on the checkout order summary', a.orderMsg) +
            '<div id="kbcms-ordermsg-opts"' + (a.orderMsg ? '' : ' hidden') + '>' +
              fr('Placement', sel('kbcms-f-placement',
                '<option value="top"' + (a.placement === 'top' ? ' selected' : '') + '>Top of order summary</option>' +
                '<option value="bottom"' + (a.placement === 'bottom' ? ' selected' : '') + '>Bottom of order summary</option>'
              )) +
            '</div>' +
          '</div>' +
          '<div style="background:var(--sunken);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;">' +
            '<span style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;">Supplier order message</span>' +
            chkRow('kbcms-f-showonorders', 'Show as a supplier message on orders containing this vendor', a.showOnOrders) +
            '<div id="kbcms-supplier-opts"' + (a.showOnOrders ? '' : ' hidden') + '>' +
              fr('Vendor name (must match supplier exactly)', inp('kbcms-f-vendorname', 'text', 'e.g. JLG, Skyjack', a.vendorName || '')) +
            '</div>' +
          '</div>'
        ) +
      '</div>' +
      /* right column */
      '<div>' +
        panel(icon('info') + ' Classification',
          fr('Type', sel('kbcms-f-type',
            Object.keys(cms.TYPES).map(function (v) {
              return '<option value="' + esc(v) + '"' + (a.type === v ? ' selected' : '') + '>' + esc(cms.TYPES[v].label) + '</option>';
            }).join('')
          )) +
          fr('Sub-type', sel('kbcms-f-subtype', subtypeOpts)) +
          fr('Urgency', sel('kbcms-f-priority',
            cms.PRIORITIES.map(function (pr) {
              return '<option value="' + esc(pr.value) + '"' + (a.priority === pr.value ? ' selected' : '') + '>' + esc(pr.label) + '</option>';
            }).join('')
          )) +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
            fr('Publish date', inp('kbcms-f-date', 'date', '', a.postedDate || '')) +
            fr('Expiry date', inp('kbcms-f-expiry', 'date', '', a.expiryDate || '')) +
          '</div>' +
          fr('Language', sel('kbcms-f-language',
            cms.LANGUAGES.map(function (l) {
              return '<option value="' + esc(l.value) + '"' + (a.language === l.value ? ' selected' : '') + '>' + esc(l.label) + '</option>';
            }).join('')
          )) +
          fr('Locations', sel('kbcms-f-locations', locationOpts))
        ) +
        panel(icon('envelope') + ' Post as',
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
            cms.POST_AS.map(function (opt) {
              return '<label style="display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--line-field);border-radius:12px;cursor:pointer;font-size:14px;">' +
                '<input type="radio" name="kbcms-postas" value="' + esc(opt.value) + '"' + (a.postAs === opt.value ? ' checked' : '') + ' style="accent-color:var(--ink);width:16px;height:16px;cursor:pointer;"/>' +
                esc(opt.label) + '</label>';
            }).join('') +
          '</div>' +
          '<input type="hidden" id="kbcms-f-postas" value="' + esc(a.postAs) + '"/>' +
          '<div id="kbcms-banner-opts"' + (a.postAs === 'news' ? ' hidden' : '') + ' style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">' +
            fr('Banner text', inp('kbcms-f-banner-text', 'text', 'Short message shown in the banner', a.bannerText || a.summary || '')) +
            chkRow('kbcms-f-dismissible', 'Users can dismiss banner', a.bannerDismissible !== false) +
            '<div style="padding:10px 14px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;border-radius:10px;background:#FFFBEB;border:1.5px solid #B45309;color:#B45309;" id="kbcms-banner-live">' +
              icon('megaphone') + '<span id="kbcms-banner-live-text">' + esc(a.bannerText || a.summary || 'Banner preview') + '</span>' +
            '</div>' +
          '</div>'
        ) +
      '</div>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;padding:14px 0;border-top:1px solid var(--line);">' +
      '<button class="btn btn-secondary" data-cms-back>' + icon('arrow-small-left') + 'Back to articles</button>' +
      '<div style="flex:1;"></div>' +
      '<button class="btn btn-secondary" data-cms-save="draft">' + icon('document') + 'Save draft</button>' +
      '<button class="btn btn-secondary" data-cms-save="scheduled">' + icon('calendar') + 'Schedule</button>' +
      '<button class="btn btn-primary" data-cms-save="published">' + icon('envelope') + 'Publish now</button>' +
    '</div>';

  var s = SE.shell(el, {
    nav: 'kb', title: 'Knowledge Base',
    crumbs: [['Home', 'home'], ['Knowledge Base', 'kb'], ['Manage articles', 'kb?tab=manage']],
    sub: editId ? 'Edit article' : 'New article',
    body: '<section class="sec" style="padding-top:4px;">' + editorBody + '</section>',
  });

  /* live banner preview */
  var bannerInput = el.querySelector('#kbcms-f-banner-text');
  if (bannerInput) {
    bannerInput.addEventListener('input', function () {
      var t = el.querySelector('#kbcms-banner-live-text');
      if (t) t.textContent = bannerInput.value || 'Banner preview';
    });
  }

  /* toggle ordermsg opts */
  var orderMsgCb = el.querySelector('#kbcms-f-ordermsg');
  if (orderMsgCb) {
    orderMsgCb.addEventListener('change', function () {
      var opts = el.querySelector('#kbcms-ordermsg-opts');
      if (opts) opts.hidden = !orderMsgCb.checked;
    });
  }

  /* toggle supplier opts */
  var showOnOrdersCb = el.querySelector('#kbcms-f-showonorders');
  if (showOnOrdersCb) {
    showOnOrdersCb.addEventListener('change', function () {
      var opts = el.querySelector('#kbcms-supplier-opts');
      if (opts) opts.hidden = !showOnOrdersCb.checked;
    });
  }

  /* type change → update subtypes */
  var typeSelect = el.querySelector('#kbcms-f-type');
  if (typeSelect) {
    typeSelect.addEventListener('change', function () {
      var st = el.querySelector('#kbcms-f-subtype');
      if (st) st.innerHTML = (cms.SUBTYPES[typeSelect.value] || []).map(function (s) {
        return '<option>' + SE.esc(s) + '</option>';
      }).join('');
    });
  }

  /* post-as radio → sync hidden field + banner opts */
  el.addEventListener('change', function (e) {
    var r = e.target.closest('input[type=radio][name=kbcms-postas]');
    if (!r) return;
    var fi = el.querySelector('#kbcms-f-postas');
    if (fi) fi.value = r.value;
    var bo = el.querySelector('#kbcms-banner-opts');
    if (bo) bo.hidden = r.value === 'news';
  });

  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;

    if (t.hasAttribute('data-cms-back')) {
      SE.go('kb', { params: { tab: 'manage' } });
      return;
    }

    if (t.hasAttribute('data-cms-save')) {
      var status = t.dataset.cmsSave;
      var article = _kbCmsCollectForm(el, a.id, existing);
      if (!article) return;
      article.status = status;
      cms.saveArticle(article);
      SE.toast(status === 'published' ? 'Article published' : status === 'scheduled' ? 'Article scheduled' : 'Draft saved', 'check');
      SE.go('kb', { params: { tab: 'manage' } });
    }
  });

  return s.cleanup;
}

function _kbCmsCollectForm(el, defaultId, existing) {
  function g(id) { var el2 = document.getElementById(id); return el2 ? el2.value : ''; }
  var title = g('kbcms-f-title').trim();
  if (!title) { SE.toast('Title is required', 'exclamation'); return null; }
  var body = g('kbcms-f-body').trim();
  if (!body) { SE.toast('Body content is required', 'exclamation'); return null; }
  var postAs = g('kbcms-f-postas') || 'news';
  var orderMsgEl = document.getElementById('kbcms-f-ordermsg');
  var showOnOrdersEl = document.getElementById('kbcms-f-showonorders');
  var dismissEl = document.getElementById('kbcms-f-dismissible');
  return {
    id: existing ? existing.id : defaultId,
    type: g('kbcms-f-type'), subtype: g('kbcms-f-subtype'), priority: g('kbcms-f-priority'),
    postAs: postAs,
    title: title, summary: g('kbcms-f-summary'), body: body,
    poster: SE.data.user ? SE.data.user.short : '',
    postedDate: g('kbcms-f-date'), expiryDate: g('kbcms-f-expiry'), language: g('kbcms-f-language'),
    tags: g('kbcms-f-tags').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
    attachments: existing ? (existing.attachments || []) : [],
    locations: [g('kbcms-f-locations') || 'all'],
    banner: postAs !== 'news',
    bannerDismissible: dismissEl ? dismissEl.checked : true,
    bannerText: g('kbcms-f-banner-text'),
    orderMsg: orderMsgEl ? orderMsgEl.checked : false,
    placement: g('kbcms-f-placement'),
    showOnOrders: showOnOrdersEl ? showOnOrdersEl.checked : false,
    vendorName: g('kbcms-f-vendorname').trim(),
  };
}

/* ── Library view ────────────────────────────────────────────────────────── */
SE.views.kb = function (el, p) {
  /* Route to manage sub-views */
  if (p.tab === 'manage') return _kbManageList(el, p);
  if (p.tab === 'edit')   return _kbManageEdit(el, p);

  var D = SE.data, esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var KINDS = [['all', 'All'], ['Recall', 'Recalls'], ['Bulletin', 'Bulletins'], ['Notice', 'Notices'], ['Article', 'Articles']];
  var TONE = { Recall: 'danger', Bulletin: 'warning', Notice: 'neutral', Article: 'info' };
  var kind = KINDS.some(function (k) { return k[0] === p.kind; }) ? p.kind : 'all';
  var date = p.date || 'all';
  var by = p.by || 'all';
  var q = p.q || '';

  function supName(machineId) {
    if (!machineId || !D.machines[machineId]) return null;
    var sup = SE.supplier(D.machines[machineId].supplier);
    return sup ? sup.name : null;
  }
  function dateGroup(d) {
    if (!d) return null;
    var m = d.match(/^(\w+)\s+\d+,?\s+(\d{4})$/);
    return m ? m[1] + ' ' + m[2] : d;
  }

  function items() {
    return D.news.map(function (n) {
      var mc = n.machine ? SE.machine(n.machine) : null;
      return { id: n.id, kind: n.kind, title: n.title, summary: n.summary,
               meta: (mc ? mc.name + ' · ' : '') + n.date,
               dateGroup: dateGroup(n.date), by: supName(n.machine) };
    }).concat(D.kb.map(function (a) {
      return { id: a.id, kind: 'Article', title: a.title, summary: a.summary,
               meta: a.topic + ' · ' + a.minutes + ' min read',
               dateGroup: null, by: supName(a.machine) };
    }));
  }
  function match(x, k) {
    if (k !== 'all' && x.kind !== k) return false;
    if (date !== 'all' && x.dateGroup !== date) return false;
    if (by !== 'all' && x.by !== by) return false;
    return !q.trim() || SE.hitTokens([x.title, x.summary, x.kind, x.meta].join(' '), SE.qTokens(q));
  }

  function kindSel() {
    return '<select id="kb-kind-sel" aria-label="Type">' +
      KINDS.map(function (k) { return '<option value="' + esc(k[0]) + '"' + (kind === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function dateSel() {
    var seen = {}, dates = [];
    items().forEach(function (x) { if (x.dateGroup && !seen[x.dateGroup]) { seen[x.dateGroup] = 1; dates.push(x.dateGroup); } });
    return '<select id="kb-date-sel" aria-label="Date posted"><option value="all">All dates</option>' +
      dates.map(function (d) { return '<option value="' + esc(d) + '"' + (date === d ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function bySel() {
    var seen = {}, bys = [];
    items().forEach(function (x) { if (x.by && !seen[x.by]) { seen[x.by] = 1; bys.push(x.by); } });
    return '<select id="kb-by-sel" aria-label="Posted by"><option value="all">All sources</option>' +
      bys.map(function (b) { return '<option value="' + esc(b) + '"' + (by === b ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function row(x) {
    return '<li><a class="kb-row card" href="#/article?id=' + encodeURIComponent(x.id) + '">' +
      '<span class="kb-kind">' + SE.chip(x.kind, TONE[x.kind]) + '<small>' + esc(x.meta) + '</small></span>' +
      '<b>' + SE.hl(x.title, q) + '</b><span class="kb-sum">' + SE.hl(x.summary, q) + '</span>' + icon('angle-small-right', 'chev') + '</a></li>';
  }
  function list() {
    var l = items().filter(function (x) { return match(x, kind); });
    if (!l.length) return UI.empty({ icon: 'search', tone: 'neutral', title: 'Nothing matches' + (q.trim() ? ' "' + q.trim() + '"' : ''), text: 'Try another word, or show every kind.',
      action: '<button type="button" class="btn btn-secondary" data-clear>Clear search and filters</button>' });
    return '<p class="sr-meta"><b>' + l.length + ' item' + (l.length === 1 ? '' : 's') + '</b></p><ul class="kb-list">' + l.map(row).join('') + '</ul>';
  }
  var field = '<form class="search mw-find kb-find" role="search" data-kb-form><label class="sr-only" for="kb-q">Search the knowledge base</label>' + icon('search') +
    '<input id="kb-q" type="search" value="' + esc(q) + '" placeholder="Search bulletins, recalls and articles" autocomplete="off"></form>';
  var s = SE.shell(el, {
    nav: 'kb', title: 'Knowledge Base', crumbs: [['Home', 'home']],
    sub: esc(D.news.length + ' bulletins, recalls and notices · ' + D.kb.length + ' how-to articles'),
    actions: '<a class="btn btn-secondary" href="#/kb?tab=manage">' + icon('pencil') + 'Manage articles</a>',
    body: '<div id="kb-feat">' + (SE.mkt ? SE.mkt.featured() : '') + '</div>' +
      '<section class="sec kb" aria-label="Library"><div class="sx-bar">' + field +
        '<div class="flt-sel" id="kb-kind-wrap">' + kindSel() + '</div>' +
        '<div class="flt-sel" id="kb-date-wrap">' + dateSel() + '</div>' +
        '<div class="flt-sel" id="kb-by-wrap">' + bySel() + '</div>' +
      '</div>' +
      '<div id="kb-list">' + list() + '</div></section>' +
      UI.sec('Manuals', '', '<a class="sr-browse card" href="#/manuals">' + icon('book-alt') + '<span><b>Manuals & Docs</b><small>' + D.manuals.length + ' manuals and bulletins by machine</small></span>' + icon('angle-small-right') + '</a>'),
  });
  var input = el.querySelector('#kb-q');
  var stopMkt = SE.mkt ? SE.mkt.bind(el) : null;
  function render() {
    el.querySelector('#kb-kind-sel').value = kind;
    el.querySelector('#kb-date-wrap').innerHTML = dateSel();
    el.querySelector('#kb-by-wrap').innerHTML = bySel();
    el.querySelector('#kb-list').innerHTML = list();
    el.querySelector('#kb-feat').hidden = !!q.trim();
    var h = [];
    if (kind !== 'all') h.push('kind=' + kind);
    if (date !== 'all') h.push('date=' + encodeURIComponent(date));
    if (by !== 'all') h.push('by=' + encodeURIComponent(by));
    if (q.trim()) h.push('q=' + encodeURIComponent(q.trim()));
    history.replaceState(null, '', '#/kb' + (h.length ? '?' + h.join('&') : ''));
  }
  el.querySelector('#kb-feat').hidden = !!q.trim();
  input.addEventListener('input', function () { q = input.value; render(); });
  el.querySelector('[data-kb-form]').addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); q = input.value; render(); });
  el.querySelector('#kb-kind-sel').addEventListener('change', function (e) { kind = e.target.value; render(); });
  el.querySelector('#kb-date-sel').addEventListener('change', function (e) { date = e.target.value; render(); });
  el.querySelector('#kb-by-sel').addEventListener('change', function (e) { by = e.target.value; render(); });
  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-clear')) { q = ''; input.value = ''; kind = 'all'; date = 'all'; by = 'all'; render(); }
  });
  return function () { if (stopMkt) stopMkt(); s.cleanup(); };
};
