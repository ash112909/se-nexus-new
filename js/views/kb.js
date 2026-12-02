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
  var postTo = existing ? (existing.postTo || ['kb']) : ['kb'];
  var a = existing || {
    id: 'cms-' + Date.now(), type: 'fleet', subtype: 'Operations', priority: 'medium',
    status: 'draft', postTo: ['kb'],
    title: '', summary: '', body: '',
    poster: SE.data.user ? SE.data.user.short : '',
    postedDate: new Date().toISOString().slice(0, 10),
    expiryDate: '', language: 'en',
    tags: [], attachments: [], locations: ['all'],
    banner: false, bannerDismissible: true, bannerText: '',
    notifyAll: false,
  };

  var subtypeOpts = (cms.SUBTYPES[a.type] || []).map(function (s) {
    return '<option value="' + esc(s) + '"' + (a.subtype === s ? ' selected' : '') + '>' + esc(s) + '</option>';
  }).join('');
  var today = new Date().toISOString().slice(0, 10);
  var isFuture = a.postedDate && a.postedDate > today;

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
  function sel(id, opts, attrs) {
    return '<div class="control"><select id="' + id + '"' + (attrs ? ' ' + attrs : '') + '>' + opts + '</select></div>';
  }
  function area(id, placeholder, value) {
    return '<div class="control area"><textarea id="' + id + '" rows="5" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea></div>';
  }
  function chkRow(id, label, checked) {
    return '<label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;">' +
      '<input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + ' style="width:16px;height:16px;accent-color:var(--ink);cursor:pointer;"/>' + label + '</label>';
  }
  function chkOption(cls, val, label, checked) {
    return '<label style="display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--line-field);border-radius:12px;cursor:pointer;font-size:14px;">' +
      '<input type="checkbox" class="' + cls + '" value="' + esc(val) + '"' + (checked ? ' checked' : '') + ' style="accent-color:var(--ink);width:16px;height:16px;cursor:pointer;flex-shrink:0;"/>' +
      esc(label) + '</label>';
  }

  var hasBanner = postTo.indexOf('banner') >= 0;
  var allLocs = a.locations || ['all'];
  var locAll = allLocs.indexOf('all') >= 0;

  function renderLocList(q) {
    var locs = SE.data.locations.filter(function (l) {
      if (!q) return true;
      var s = q.toLowerCase();
      return l.name.toLowerCase().indexOf(s) >= 0 || (l.id || '').toLowerCase().indexOf(s) >= 0;
    });
    var allVisible = !q;
    var html = allVisible ? chkOption('kbcms-loc', 'all', 'All locations', locAll) : '';
    html += locs.map(function (l) {
      return chkOption('kbcms-loc', l.id, l.name, !locAll && allLocs.indexOf(l.id) >= 0);
    }).join('');
    if (!html) html = '<div style="padding:10px 12px;font-size:13px;color:var(--muted);">No locations match</div>';
    return html;
  }

  var editorBody =
    '<div style="display:grid;grid-template-columns:1fr 320px;gap:20px;align-items:start;padding:4px 0 40px;">' +
      /* left column */
      '<div>' +
        panel(icon('document') + ' Article content',
          fr('Title *', inp('kbcms-f-title', 'text', 'Headline — clear and specific', a.title)) +
          fr('Summary / teaser', inp('kbcms-f-summary', 'text', 'One-sentence description shown in the news feed', a.summary)) +
          fr('Body *',
            '<div style="border:1px solid var(--line-field);border-radius:12px;overflow:hidden;background:var(--surface);">' +
              '<div style="display:flex;align-items:center;gap:4px;padding:6px 10px;border-bottom:1px solid var(--line-field);">' +
                '<button type="button" class="kbcms-fmt-btn btn btn-secondary" style="height:28px;padding:0 10px;font-size:13px;font-weight:700;" data-fmt="bold" title="Bold — wraps selection in **...**"><b>B</b></button>' +
                '<button type="button" class="kbcms-fmt-btn btn btn-secondary" style="height:28px;padding:0 10px;font-size:13px;" data-fmt="bullet" title="Bullet list — prefixes lines with -">&#8226; List</button>' +
                '<button type="button" class="kbcms-fmt-btn btn btn-secondary" style="height:28px;padding:0 10px;font-size:13px;" data-fmt="numbered" title="Numbered list — prefixes lines with 1. 2. 3.">1. List</button>' +
                '<span style="margin-left:6px;font-size:11px;color:var(--muted);">Select text, then tap a style</span>' +
              '</div>' +
              '<textarea id="kbcms-f-body" rows="8" placeholder="Full article content…" style="display:block;width:100%;box-sizing:border-box;border:0;outline:0;resize:vertical;padding:12px 16px;font-size:15px;line-height:1.6;color:var(--ink);background:transparent;">' + esc(a.body || '') + '</textarea>' +
            '</div>'
          ) +
          fr('Tags (comma-separated)', inp('kbcms-f-tags', 'text', 'e.g. hydraulics, safety, toyota', (a.tags || []).join(', ')))
        ) +
        panel(icon('document') + ' Attachments',
          '<div id="kbcms-attach-list" style="display:flex;flex-direction:column;gap:6px;">' +
            (a.attachments || []).map(function (f) {
              var iicon = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(f) ? 'picture' : /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(f) ? 'play' : 'document';
              return '<div class="kbcms-attach-row" style="display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-size:13px;">' +
                icon(iicon) + '<span class="kbcms-attach-name" style="flex:1;font-weight:500;">' + esc(f) + '</span>' +
                '<button type="button" class="kbcms-attach-remove btn btn-secondary" style="height:28px;padding:0 8px;" aria-label="Remove">' + icon('cross-small') + '</button>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;">' +
            '<input type="file" id="kbcms-file-input" style="display:none;" multiple accept="image/*,.pdf,video/*,.mp4,.mov,.avi,.mkv,.webm,.m4v"/>' +
            '<button type="button" class="btn btn-secondary" id="kbcms-upload-btn">' + icon('download') + 'Upload file</button>' +
            '<span style="font-size:12px;color:var(--muted);">PDF, images, video</span>' +
          '</div>'
        ) +
      '</div>' +
      /* right column — sticky sidebar */
      '<div style="position:sticky;top:32px;max-height:calc(100vh - 64px);overflow-y:auto;">' +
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
          fr('Publish date', inp('kbcms-f-date', 'date', '', a.postedDate || '')) +
          fr('Expiry date', inp('kbcms-f-expiry', 'date', '', a.expiryDate || '')) +
          fr('Language', sel('kbcms-f-language',
            cms.LANGUAGES.map(function (l) {
              return '<option value="' + esc(l.value) + '"' + (a.language === l.value ? ' selected' : '') + '>' + esc(l.label) + '</option>';
            }).join('')
          )) +
          fr('Locations',
            '<div style="border:1px solid var(--line-field);border-radius:12px;overflow:hidden;">' +
              '<div class="control" style="border:none;border-bottom:1px solid var(--line-field);border-radius:0;flex-shrink:0;">' +
                '<input id="kbcms-loc-search" type="search" placeholder="Search by name or code…" autocomplete="off" style="flex:1;min-width:0;height:100%;border:0;outline:0;background:none;font-size:15px;color:var(--ink);"/>' +
              '</div>' +
              '<div id="kbcms-loc-list" style="display:flex;flex-direction:column;gap:4px;max-height:200px;overflow-y:auto;padding:6px;">' +
                renderLocList('') +
              '</div>' +
            '</div>'
          )
        ) +
        panel(icon('envelope') + ' Post to',
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
            cms.POST_TO.map(function (opt) {
              return chkOption('kbcms-postto', opt.value, opt.label, postTo.indexOf(opt.value) >= 0);
            }).join('') +
          '</div>' +
          '<div id="kbcms-banner-opts" style="display:' + (hasBanner ? 'flex' : 'none') + ';flex-direction:column;gap:10px;margin-top:4px;">' +
            fr('Banner text', inp('kbcms-f-banner-text', 'text', 'Short message shown in the banner', a.bannerText || a.summary || '')) +
            chkRow('kbcms-f-dismissible', 'Users can dismiss banner', a.bannerDismissible !== false) +
            '<div style="padding:10px 14px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;border-radius:10px;background:#FFFBEB;border:1.5px solid #B45309;color:#B45309;" id="kbcms-banner-live">' +
              icon('megaphone') + '<span id="kbcms-banner-live-text">' + esc(a.bannerText || a.summary || 'Banner preview') + '</span>' +
            '</div>' +
          '</div>' +
          chkRow('kbcms-f-featured', 'Feature this article', a.featured || false) +
          chkRow('kbcms-f-notify', 'Send notification to all users', a.notifyAll)
        ) +
      '</div>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;padding:14px 0;border-top:1px solid var(--line);">' +
      '<button class="btn btn-secondary" data-cms-back>' + icon('arrow-small-left') + 'Back to articles</button>' +
      '<div style="flex:1;"></div>' +
      '<button class="btn btn-secondary" data-cms-save="draft">' + icon('document') + 'Save draft</button>' +
      '<button class="btn btn-secondary" id="kbcms-btn-schedule"' + (!isFuture ? ' disabled' : '') + ' data-cms-save="scheduled">' + icon('calendar') + 'Schedule</button>' +
      '<button class="btn btn-primary" id="kbcms-btn-publish"' + (isFuture ? ' disabled' : '') + ' data-cms-save="published">' + icon('envelope') + 'Publish now</button>' +
    '</div>';

  var s = SE.shell(el, {
    nav: 'kb', title: 'Knowledge Base',
    crumbs: [['Home', 'home'], ['Knowledge Base', 'kb'], ['Manage articles', 'kb?tab=manage']],
    sub: editId ? 'Edit article' : 'New article',
    body: '<section class="sec" style="padding-top:4px;">' + editorBody + '</section>',
  });

  /* attachments: upload button → file input */
  var uploadBtn  = el.querySelector('#kbcms-upload-btn');
  var fileInput  = el.querySelector('#kbcms-file-input');
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      var list = el.querySelector('#kbcms-attach-list');
      if (!list) return;
      var allowed = /^(image\/|video\/|application\/pdf$)/;
      var rejected = [];
      Array.from(fileInput.files).forEach(function (f) {
        if (!allowed.test(f.type)) { rejected.push(f.name); return; }
        var iicon = f.type.startsWith('image/') ? 'picture' : f.type.startsWith('video/') ? 'play' : 'document';
        var row = document.createElement('div');
        row.className = 'kbcms-attach-row';
        row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-size:13px;';
        row.innerHTML = icon(iicon) +
          '<span class="kbcms-attach-name" style="flex:1;font-weight:500;">' + SE.esc(f.name) + '</span>' +
          '<button type="button" class="kbcms-attach-remove btn btn-secondary" style="height:28px;padding:0 8px;" aria-label="Remove">' + icon('cross-small') + '</button>';
        list.appendChild(row);
      });
      fileInput.value = '';
      if (rejected.length) {
        SE.toast('Only images, PDFs and videos are supported — ' + rejected.join(', ') + ' not added', 'exclamation');
      }
    });
  }

  /* remove attachment on × click */
  el.addEventListener('click', function (e) {
    var rmBtn = e.target.closest('.kbcms-attach-remove');
    if (rmBtn) { rmBtn.closest('.kbcms-attach-row').remove(); }
  });

  /* keep textarea selection when toolbar buttons are clicked */
  el.addEventListener('mousedown', function (e) {
    if (e.target.closest('.kbcms-fmt-btn')) e.preventDefault();
  });

  /* body formatting toolbar */
  el.addEventListener('click', function (e) {
    var btn = e.target.closest('.kbcms-fmt-btn');
    if (!btn) return;
    var ta = el.querySelector('#kbcms-f-body');
    if (!ta) return;
    var fmt = btn.dataset.fmt;
    var start = ta.selectionStart, end = ta.selectionEnd, val = ta.value;
    var sel = val.slice(start, end);
    if (fmt === 'bold') {
      var inner = sel || 'bold text';
      var rep = '**' + inner + '**';
      ta.value = val.slice(0, start) + rep + val.slice(end);
      ta.selectionStart = start + 2; ta.selectionEnd = start + 2 + inner.length;
    } else {
      var lineStart = val.lastIndexOf('\n', start - 1) + 1;
      if (!sel) {
        var prefix = fmt === 'bullet' ? '- ' : '1. ';
        ta.value = val.slice(0, lineStart) + prefix + val.slice(lineStart);
        ta.selectionStart = ta.selectionEnd = start + prefix.length;
      } else {
        var lines = sel.split('\n');
        var rep2 = lines.map(function (l, i) {
          return (fmt === 'bullet' ? '- ' : (i + 1) + '. ') + l;
        }).join('\n');
        ta.value = val.slice(0, start) + rep2 + val.slice(end);
        ta.selectionStart = start; ta.selectionEnd = start + rep2.length;
      }
    }
    ta.focus();
  });

  /* live banner preview */
  var bannerInput = el.querySelector('#kbcms-f-banner-text');
  if (bannerInput) {
    bannerInput.addEventListener('input', function () {
      var t = el.querySelector('#kbcms-banner-live-text');
      if (t) t.textContent = bannerInput.value || 'Banner preview';
    });
  }

  /* location search */
  var locSearch = el.querySelector('#kbcms-loc-search');
  var locList   = el.querySelector('#kbcms-loc-list');
  if (locSearch && locList) {
    locSearch.addEventListener('input', function () {
      locList.innerHTML = renderLocList(locSearch.value.trim());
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

  /* publish date → update Schedule / Publish Now button states */
  var dateInput = el.querySelector('#kbcms-f-date');
  if (dateInput) {
    dateInput.addEventListener('change', function () {
      var future = dateInput.value && dateInput.value > today;
      var btnSched = el.querySelector('#kbcms-btn-schedule');
      var btnPub   = el.querySelector('#kbcms-btn-publish');
      if (btnSched) btnSched.disabled = !future;
      if (btnPub)   btnPub.disabled   = !!future;
    });
  }

  /* post-to checkboxes → show/hide banner opts */
  el.addEventListener('change', function (e) {
    var cb = e.target.closest('.kbcms-postto');
    if (cb) {
      var checked = Array.from(el.querySelectorAll('.kbcms-postto:checked')).map(function (x) { return x.value; });
      var bo = el.querySelector('#kbcms-banner-opts');
      if (bo) bo.style.display = checked.indexOf('banner') >= 0 ? 'flex' : 'none';
      return;
    }
    /* location checkboxes: "all" is mutually exclusive with individual branches */
    var lc = e.target.closest('.kbcms-loc');
    if (lc) {
      if (lc.value === 'all') {
        if (lc.checked) {
          locAll = true;
          allLocs = ['all'];
          /* uncheck all individual checkboxes currently in the list */
          el.querySelectorAll('.kbcms-loc:not([value="all"])').forEach(function (x) { x.checked = false; });
        }
      } else {
        if (lc.checked) {
          locAll = false;
          if (allLocs.indexOf(lc.value) < 0) allLocs.push(lc.value);
          if (allLocs.indexOf('all') >= 0) allLocs = allLocs.filter(function (v) { return v !== 'all'; });
          var allCb = el.querySelector('.kbcms-loc[value="all"]');
          if (allCb) allCb.checked = false;
        } else {
          allLocs = allLocs.filter(function (v) { return v !== lc.value; });
          if (!allLocs.length) { locAll = true; allLocs = ['all']; }
          var allCb2 = el.querySelector('.kbcms-loc[value="all"]');
          if (allCb2) allCb2.checked = locAll;
        }
      }
    }
  });

  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t || t.disabled) return;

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
  var postTo = Array.from(el.querySelectorAll('.kbcms-postto:checked')).map(function (x) { return x.value; });
  if (!postTo.length) postTo = ['kb'];
  var hasBanner = postTo.indexOf('banner') >= 0;
  var dismissEl  = document.getElementById('kbcms-f-dismissible');
  var notifyEl   = document.getElementById('kbcms-f-notify');
  var featuredEl = document.getElementById('kbcms-f-featured');
  var locChecked = Array.from(el.querySelectorAll('.kbcms-loc:checked')).map(function (x) { return x.value; });
  var locations = locChecked.length ? locChecked : ['all'];
  return {
    id: existing ? existing.id : defaultId,
    type: g('kbcms-f-type'), subtype: g('kbcms-f-subtype'), priority: g('kbcms-f-priority'),
    postTo: postTo,
    title: title, summary: g('kbcms-f-summary'), body: body,
    poster: SE.data.user ? SE.data.user.short : '',
    postedDate: g('kbcms-f-date'), expiryDate: g('kbcms-f-expiry'), language: g('kbcms-f-language'),
    tags: g('kbcms-f-tags').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
    attachments: Array.from(el.querySelectorAll('#kbcms-attach-list .kbcms-attach-name')).map(function (n) { return n.textContent.trim(); }),
    locations: locations,
    banner: hasBanner,
    bannerDismissible: dismissEl ? dismissEl.checked : true,
    bannerText: hasBanner ? g('kbcms-f-banner-text') : '',
    notifyAll: notifyEl ? notifyEl.checked : false,
    featured: featuredEl ? featuredEl.checked : false,
  };
}

/* ── CMS article read view ───────────────────────────────────────────────── */
function _kbCmsView(el, p) {
  var esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var cms = SE.cms;
  var a = cms.getArticle(p.id);
  var crumbs = [['Home', 'home'], ['Knowledge Base', 'kb']];

  if (!a) {
    var s0 = SE.shell(el, { nav: 'kb', title: 'Article not found', crumbs: crumbs,
      body: UI.empty({ icon: 'document', tone: 'neutral', title: 'Article not found',
        text: 'It may have been removed or the link is out of date.',
        action: '<a class="btn btn-secondary" href="#/kb">Knowledge Base</a>' }) });
    return s0.cleanup;
  }

  var tm = cms.TYPES[a.type] || cms.TYPES.fleet;
  var pri = cms.PRIORITIES.find(function (pr) { return pr.value === a.priority; }) || { label: 'Medium' };

  function renderBody(text) {
    if (!text) return '';
    var lines = text.split('\n');
    var html = '';
    var inUl = false, inOl = false, olN = 0;
    function closeLists() {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (inOl) { html += '</ol>'; inOl = false; olN = 0; }
    }
    function inlineFmt(s) {
      return s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    }
    lines.forEach(function (line) {
      var t = line.trim();
      if (/^[-*]\s/.test(t)) {
        if (inOl) { html += '</ol>'; inOl = false; olN = 0; }
        if (!inUl) { html += '<ul class="ar-list">'; inUl = true; }
        html += '<li>' + inlineFmt(esc(t.replace(/^[-*]\s+/, ''))) + '</li>';
      } else if (/^\d+\.\s/.test(t)) {
        if (inUl) { html += '</ul>'; inUl = false; }
        if (!inOl) { html += '<ol class="ar-steps">'; inOl = true; olN = 0; }
        olN++;
        html += '<li><span class="ar-n">' + olN + '</span>' + inlineFmt(esc(t.replace(/^\d+\.\s+/, ''))) + '</li>';
      } else {
        closeLists();
        if (t) html += '<p>' + inlineFmt(esc(t)) + '</p>';
      }
    });
    closeLists();
    return html;
  }

  var tagsHtml = '';
  if (a.tags && a.tags.length) {
    tagsHtml = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:16px;">' +
      a.tags.map(function (tag) {
        return '<span style="background:var(--fill);color:var(--muted);padding:3px 10px;border-radius:20px;font-size:12px;font-weight:500;">' + esc(tag) + '</span>';
      }).join('') + '</div>';
  }

  var attachSidebar = '';
  if (a.attachments && a.attachments.length) {
    attachSidebar = '<aside style="width:260px;flex-shrink:0;">' +
      '<div class="card" style="padding:16px;">' +
      '<h2 class="od-h" style="margin-bottom:12px;">' + icon('document') + 'Attachments</h2>' +
      '<ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px;">' +
      a.attachments.map(function (f) {
        var iicon = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(f) ? 'picture' : /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(f) ? 'play' : 'document';
        return '<li style="display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-size:13px;">' +
          icon(iicon) + '<span style="flex:1;font-weight:500;word-break:break-word;">' + esc(f) + '</span></li>';
      }).join('') +
      '</ul></div></aside>';
  }

  var articleCard = '<article class="card ar-main">' +
    '<div class="ar-top">' +
      '<span style="background:' + esc(tm.bg) + ';color:' + esc(tm.color) + ';padding:2px 8px;border-radius:6px;font-size:11px;font-weight:600;">' + esc(tm.label) + '</span>' +
      '<span>' + esc([a.subtype, a.postedDate, a.poster].filter(Boolean).join(' · ')) + '</span>' +
    '</div>' +
    (a.summary ? '<p class="ar-lede">' + esc(a.summary) + '</p>' : '') +
    '<div class="ar-body">' + renderBody(a.body) + '</div>' +
    tagsHtml +
    '</article>';

  var layoutBody = attachSidebar
    ? '<div style="display:flex;align-items:flex-start;gap:20px;flex-wrap:wrap;">' +
        '<div style="flex:1;min-width:0;">' + articleCard + '</div>' +
        attachSidebar +
      '</div>'
    : articleCard;

  var s = SE.shell(el, {
    nav: 'kb', title: a.title, crumbs: crumbs,
    sub: esc(tm.label + (a.subtype ? ' · ' + a.subtype : '') + (pri ? ' · ' + pri.label : '')),
    body: '<div class="sec">' + layoutBody + '</div>',
  });
  return s.cleanup;
}

/* ── Library view ────────────────────────────────────────────────────────── */
SE.views.kb = function (el, p) {
  /* Route to manage sub-views */
  if (p.tab === 'manage') return _kbManageList(el, p);
  if (p.tab === 'edit')   return _kbManageEdit(el, p);
  if (p.tab === 'view')   return _kbCmsView(el, p);

  var D = SE.data, esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var KINDS = [['all', 'All'], ['Recall', 'Recalls'], ['Bulletin', 'Bulletins'], ['Notice', 'Notices'], ['Article', 'Articles']];
  var TONE = { Recall: 'danger', Bulletin: 'warning', Notice: 'neutral', Article: 'info' };
  var kind = KINDS.some(function (k) { return k[0] === p.kind; }) ? p.kind : 'all';
  var date = p.date || 'all';
  var by = p.by || 'all';
  var q = p.q || '';
  var customFrom = p.cfrom || '';
  var customTo = p.cto || '';

  function supplierId(machineId) {
    if (!machineId || !D.machines[machineId]) return null;
    return D.machines[machineId].supplier || null;
  }

  function parseItemDate(str) {
    if (!str) return null;
    var d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(str) ? str + 'T00:00:00' : str);
    return isNaN(d.getTime()) ? null : d;
  }

  function dateInRange(dateStr) {
    if (date === 'all') return true;
    var d = parseItemDate(dateStr);
    if (!d) return false;
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (date === '30d') return d >= new Date(+today - 30 * 86400000);
    if (date === '60d') return d >= new Date(+today - 60 * 86400000);
    if (date === '90d') return d >= new Date(+today - 90 * 86400000);
    if (date === 'custom') {
      if (customFrom && d < new Date(customFrom + 'T00:00:00')) return false;
      if (customTo   && d > new Date(customTo   + 'T23:59:59')) return false;
      return true;
    }
    return true;
  }

  function items() {
    var cmsItems = SE.cms.getArticles('published').filter(function (a) {
      return a.postTo && a.postTo.indexOf('kb') >= 0;
    }).map(function (a) {
      var tm = SE.cms.TYPES[a.type] || SE.cms.TYPES.fleet;
      return { id: a.id, kind: tm.label, title: a.title, summary: a.summary,
               meta: (a.poster || '') + (a.postedDate ? ' · ' + a.postedDate : ''),
               dateStr: a.postedDate || null, supplier: null, isCms: true };
    });
    return D.news.map(function (n) {
      var mc = n.machine ? SE.machine(n.machine) : null;
      return { id: n.id, kind: n.kind, title: n.title, summary: n.summary,
               meta: (mc ? mc.name + ' · ' : '') + n.date,
               dateStr: n.date || null, supplier: supplierId(n.machine) };
    }).concat(D.kb.map(function (a) {
      return { id: a.id, kind: 'Article', title: a.title, summary: a.summary,
               meta: a.topic + ' · ' + a.minutes + ' min read',
               dateStr: null, supplier: supplierId(a.machine) };
    })).concat(cmsItems);
  }

  function match(x, k) {
    if (k !== 'all' && x.kind !== k) return false;
    if (date !== 'all' && !dateInRange(x.dateStr)) return false;
    if (by !== 'all' && x.supplier !== by) return false;
    return !q.trim() || SE.hitTokens([x.title, x.summary, x.kind, x.meta].join(' '), SE.qTokens(q));
  }

  function kindSel() {
    return '<select id="kb-kind-sel" aria-label="Type">' +
      KINDS.map(function (k) { return '<option value="' + esc(k[0]) + '"' + (kind === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function dateSel() {
    var opts = [['all','All time'],['30d','Last 30 days'],['60d','Last 60 days'],['90d','Last 90 days'],['custom','Custom range…']];
    return '<select id="kb-date-sel" aria-label="Date range">' +
      opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (date === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function bySel() {
    return '<select id="kb-by-sel" aria-label="Supplier"><option value="all">All suppliers</option>' +
      D.suppliers.map(function (s) { return '<option value="' + esc(s.id) + '"' + (by === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function customRangePanel() {
    var show = date === 'custom';
    return '<div id="kb-custom-range" style="display:' + (show ? 'flex' : 'none') + ';align-items:flex-end;gap:12px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:4px 0 8px;">' +
      '<div><div style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin-bottom:4px;">FROM</div>' +
        '<div class="control" style="height:40px;width:170px;"><input type="date" id="kb-date-from" value="' + esc(customFrom) + '" style="font-size:13px;"/></div></div>' +
      '<div><div style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin-bottom:4px;">TO</div>' +
        '<div class="control" style="height:40px;width:170px;"><input type="date" id="kb-date-to" value="' + esc(customTo) + '" style="font-size:13px;"/></div></div>' +
      '<button type="button" class="btn btn-primary" id="kb-date-apply">Apply</button>' +
    '</div>';
  }
  function row(x) {
    var href = x.isCms ? '#/kb?tab=view&id=' + encodeURIComponent(x.id) : '#/article?id=' + encodeURIComponent(x.id);
    var tone = x.isCms ? 'info' : (TONE[x.kind] || 'neutral');
    return '<li><a class="kb-row card" href="' + href + '">' +
      '<span class="kb-kind">' + SE.chip(x.kind, tone) + '<small>' + esc(x.meta) + '</small></span>' +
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
      '<div id="kb-custom-wrap">' + customRangePanel() + '</div>' +
      '<div id="kb-list">' + list() + '</div></section>',
  });
  var input = el.querySelector('#kb-q');
  var stopMkt = SE.mkt ? SE.mkt.bind(el) : null;

  function updateUrl() {
    var h = [];
    if (kind !== 'all') h.push('kind=' + kind);
    if (date !== 'all') h.push('date=' + encodeURIComponent(date));
    if (date === 'custom' && customFrom) h.push('cfrom=' + customFrom);
    if (date === 'custom' && customTo)   h.push('cto='   + customTo);
    if (by !== 'all') h.push('by=' + encodeURIComponent(by));
    if (q.trim()) h.push('q=' + encodeURIComponent(q.trim()));
    history.replaceState(null, '', '#/kb' + (h.length ? '?' + h.join('&') : ''));
  }

  function render() {
    el.querySelector('#kb-kind-sel').value = kind;
    el.querySelector('#kb-date-sel').value = date;
    el.querySelector('#kb-by-wrap').innerHTML = bySel();
    var cw = el.querySelector('#kb-custom-wrap');
    if (cw) cw.innerHTML = customRangePanel();
    el.querySelector('#kb-list').innerHTML = list();
    el.querySelector('#kb-feat').hidden = !!q.trim();
    updateUrl();
  }

  el.querySelector('#kb-feat').hidden = !!q.trim();
  input.addEventListener('input', function () { q = input.value; render(); });
  el.querySelector('[data-kb-form]').addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); q = input.value; render(); });
  el.querySelector('#kb-kind-sel').addEventListener('change', function (e) { kind = e.target.value; render(); });
  el.querySelector('#kb-date-sel').addEventListener('change', function (e) {
    date = e.target.value;
    if (date !== 'custom') { customFrom = ''; customTo = ''; render(); }
    else {
      var cw = el.querySelector('#kb-custom-wrap');
      if (cw) cw.innerHTML = customRangePanel();
    }
  });
  el.querySelector('#kb-by-sel').addEventListener('change', function (e) { by = e.target.value; render(); });
  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-clear')) {
      q = ''; input.value = ''; kind = 'all'; date = 'all'; by = 'all'; customFrom = ''; customTo = '';
      render();
      return;
    }
    if (t.id === 'kb-date-apply') {
      var fromEl = el.querySelector('#kb-date-from'), toEl = el.querySelector('#kb-date-to');
      customFrom = fromEl ? fromEl.value : '';
      customTo   = toEl   ? toEl.value   : '';
      render();
    }
  });
  return function () { if (stopMkt) stopMkt(); s.cleanup(); };
};
