/* Notifications page (B6, legacy web 10 and 11). Segmented filter with counts, rows in the Home
   notification style (tinted icon, title, sub, time, unread dot). A row marks itself read and opens
   what it is about (n.go); Mark all read; the shell bell badge follows. News (notices: a milestone, a team
   visit) are about no record and open their own page (notice).
   State: #/notifications?filter=all|unread|approval|order|bulletin|notice */
SE.titles.notifications = 'Notifications';
SE.views.notifications = function (el, p) {
  var D = SE.data, esc = SE.esc, icon = SE.icon, UI = SE.ui;
  var FILTERS = [['all', 'All'], ['unread', 'Unread'], ['approval', 'Approvals'], ['order', 'Orders'], ['bulletin', 'Bulletins'], ['notice', 'News']];
  var filter = FILTERS.some(function (f) { return f[0] === p.filter; }) ? p.filter : 'all';
  function isUnread(n) { return n.unread && !SE.state.read[n.id]; }
  function match(n, f) { return f === 'all' ? true : f === 'unread' ? isUnread(n) : n.kind === f; }
  function sub() { var u = SE.unread(); return u ? u + ' unread' : 'All caught up'; }
  function seg() { return SE.ui.seg('Filter notifications', FILTERS.map(function (f) { return [f[0], f[1], D.notifications.filter(function (n) { return match(n, f[0]); }).length]; }), filter); }
  function row(n) {
    var u = isUnread(n), tone = n.tone === 'neutral' ? 'success' : n.tone;
    return '<li><button type="button" class="note nf-note' + (u ? ' unread' : '') + '" data-note="' + n.id + '"><span class="note-mark ' + tone + '">' + icon(n.icon) + '</span>' +
      '<span class="note-text"><b>' + esc(n.title) + '</b><span>' + esc(n.sub) + '</span></span>' +
      '<time>' + esc(n.time) + '</time><span class="note-dot ' + tone + '" role="img" aria-label="' + (u ? 'Unread' : 'Read') + '"></span></button></li>';
  }
  function list() {
    var items = D.notifications.filter(function (n) { return match(n, filter); });
    if (!items.length) return filter === 'unread'
      ? SE.ui.empty({ icon: 'check', title: 'All caught up', text: 'You have read every notification.', action: '<button type="button" class="btn btn-card nf-show" data-seg="all">Show all</button>' })
      : SE.ui.empty({ icon: 'bell', tone: 'neutral', title: 'Nothing here yet', text: 'New items of this kind will show up here.' });
    return '<ul class="notes">' + items.map(row).join('') + '</ul>';
  }

  var s = SE.shell(el, {
    nav: 'notifications', title: 'Notifications', sub: esc(sub()), crumbs: [['Home', 'home']],
    actions: '<button class="btn btn-secondary" data-manage-banners>' + icon('megaphone') + 'Manage banners</button>',
    body: '<section class="sec nf" aria-label="Notifications">' +
      '<div class="nf-bar"><div id="nf-seg">' + seg() + '</div><button type="button" class="sec-action nf-mark" data-markall>' + icon('check') + 'Mark all read</button></div>' +
      '<div id="nf-list">' + list() + '</div></section>',
  });

  function bannerStatus(b) {
    var today = new Date().toISOString().slice(0, 10);
    if (b.publishDate && b.publishDate > today) return 'scheduled';
    if (b.expiryDate && b.expiryDate < today) return 'expired';
    return 'active';
  }

  function openBannerManager() {
    var today = new Date().toISOString().slice(0, 10);
    var STATUS_TONE = { active: 'warning', scheduled: 'info', expired: 'neutral' };

    function buildRow(b) {
      var st = bannerStatus(b);
      var dates = [];
      if (b.publishDate) dates.push('Publish ' + b.publishDate);
      if (b.expiryDate)  dates.push('Expires ' + b.expiryDate);
      return '<div style="display:flex;align-items:flex-start;gap:12px;padding:14px 20px;border-bottom:1px solid var(--line);">' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:5px;">' +
            SE.chip(st.charAt(0).toUpperCase() + st.slice(1), STATUS_TONE[st]) +
            SE.chip(b.dismissible !== false ? 'Dismissible' : 'Persistent', b.dismissible !== false ? 'neutral' : 'warning') +
            (dates.length ? '<span style="font-size:12px;color:var(--muted);">' + esc(dates.join(' · ')) + '</span>' : '') +
            (b.createdBy ? '<span style="font-size:12px;color:var(--muted);">· ' + esc(b.createdBy) + '</span>' : '') +
          '</div>' +
          '<div style="font-size:13px;font-weight:600;color:var(--ink);line-height:1.4;">' + esc(b.text) + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-danger" style="height:32px;padding:0 12px;font-size:12px;border-radius:8px;flex-shrink:0;" data-mgr-del="' + esc(b.id) + '">Remove</button>' +
      '</div>';
    }

    function listHtml() {
      var all = SE.banners.getAll();
      return all.length
        ? all.map(buildRow).join('')
        : '<div style="font-size:13px;color:var(--muted);text-align:center;padding:28px 0;">No banners yet.</div>';
    }

    var dlg = UI.dialog({
      title: 'Site-wide banners',
      wide: true,
      body: '<div style="max-height:560px;overflow-y:auto;margin:-16px;">' +

        '<div style="padding:20px;border-bottom:1px solid var(--line);">' +
          '<div style="font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin-bottom:16px;">New banner</div>' +
          '<div style="display:grid;gap:14px;">' +

            '<div class="form-row"><label for="nb-text">Message *</label>' +
              '<div class="control"><input id="nb-text" type="text" placeholder="Short, action-oriented message shown at the top of every page"/></div></div>' +

            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
              '<div class="form-row"><label for="nb-publish">Publish date</label>' +
                '<div class="control"><input id="nb-publish" type="date" value="' + esc(today) + '"/></div></div>' +
              '<div class="form-row"><label for="nb-expiry">Expiry date</label>' +
                '<div class="control"><input id="nb-expiry" type="date"/></div></div>' +
            '</div>' +

            '<label style="display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer;">' +
              '<input type="checkbox" id="nb-dismiss" checked style="width:16px;height:16px;accent-color:var(--ink);cursor:pointer;"/>' +
              'Users can dismiss this banner' +
            '</label>' +

            '<div style="padding:10px 14px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;border-radius:10px;background:#FFFBEB;border:1.5px solid #B45309;color:#B45309;">' +
              icon('megaphone') + '<span id="nb-preview" style="flex:1;">Banner preview</span>' +
            '</div>' +

            '<button type="button" class="btn btn-primary" data-mgr-add style="width:100%;">' + icon('megaphone') + 'Post banner</button>' +

          '</div>' +
        '</div>' +

        '<div>' +
          '<div style="padding:12px 20px 6px;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--link);" id="nb-count-label">Active banners</div>' +
          '<div id="nb-list">' + listHtml() + '</div>' +
        '</div>' +

      '</div>',
      foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Done</button>',
    });

    var textEl    = dlg.el.querySelector('#nb-text');
    var previewEl = dlg.el.querySelector('#nb-preview');
    if (textEl) {
      textEl.addEventListener('input', function () {
        if (previewEl) previewEl.textContent = textEl.value.trim() || 'Banner preview';
      });
    }

    function refreshList() {
      var nb = dlg.el.querySelector('#nb-list');
      if (nb) nb.innerHTML = listHtml();
    }

    dlg.el.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      if (t.hasAttribute('data-mgr-add')) {
        var text = textEl ? textEl.value.trim() : '';
        if (!text) { SE.toast('Message is required', 'exclamation'); return; }
        var dismissEl  = dlg.el.querySelector('#nb-dismiss');
        var publishEl  = dlg.el.querySelector('#nb-publish');
        var expiryEl   = dlg.el.querySelector('#nb-expiry');
        var publishVal = publishEl ? publishEl.value : '';
        var expiryVal  = expiryEl  ? expiryEl.value  : '';
        if (expiryVal && publishVal && expiryVal < publishVal) {
          SE.toast('Expiry date must be after the publish date', 'exclamation'); return;
        }
        SE.banners.save({
          id: 'banner-' + Date.now(),
          text: text,
          dismissible: dismissEl ? dismissEl.checked : true,
          status: 'active',
          publishDate: publishVal || '',
          expiryDate:  expiryVal  || '',
          createdDate: today,
          createdBy: SE.data.user ? SE.data.user.short : '',
        });
        SE.toast('Banner posted', 'megaphone');
        if (textEl) textEl.value = '';
        if (previewEl) previewEl.textContent = 'Banner preview';
        if (expiryEl) expiryEl.value = '';
        refreshList();
        if (SE.refreshShell) SE.refreshShell();
        return;
      }
      if (t.dataset.mgrDel) {
        SE.banners.del(t.dataset.mgrDel);
        refreshList();
        if (SE.refreshShell) SE.refreshShell();
        SE.toast('Banner removed', 'check');
      }
    });
  }

  function render() {
    el.querySelector('#nf-seg').innerHTML = seg();
    el.querySelector('#nf-list').innerHTML = list();
    el.querySelector('[data-markall]').disabled = !SE.unread();
    var sl = el.querySelector('#subline'); if (sl) sl.textContent = sub();
    s.refresh();
  }

  function openNewBannerDialog() {
    var dlg = UI.dialog({
      title: 'New site-wide banner',
      body: '<div style="display:flex;flex-direction:column;gap:14px;">' +
        '<div class="form-row"><label for="nb-text">Banner message *</label>' +
          '<div class="control"><input id="nb-text" type="text" placeholder="Short, action-oriented message shown at the top of every page" style="font-size:15px;"/></div></div>' +
        '<label style="display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer;">' +
          '<input type="checkbox" id="nb-dismiss" checked style="width:16px;height:16px;accent-color:var(--ink);cursor:pointer;"/>' +
          'Users can dismiss this banner' +
        '</label>' +
        '<div style="padding:12px 16px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500;border-radius:10px;background:#FFFBEB;border:1.5px solid #B45309;color:#B45309;" id="nb-preview">' +
          icon('megaphone') + '<span id="nb-preview-text" style="flex:1;">Banner preview</span>' +
        '</div>' +
      '</div>',
      foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button>' +
            '<button type="button" class="btn btn-primary" id="nb-save">' + icon('megaphone') + 'Post banner</button>',
    });
    var textEl = dlg.el.querySelector('#nb-text');
    var previewEl = dlg.el.querySelector('#nb-preview-text');
    if (textEl) {
      textEl.addEventListener('input', function () {
        if (previewEl) previewEl.textContent = textEl.value.trim() || 'Banner preview';
      });
    }
    dlg.el.querySelector('#nb-save').addEventListener('click', function () {
      var text = textEl ? textEl.value.trim() : '';
      if (!text) { SE.toast('Banner message is required', 'exclamation'); return; }
      var dismissEl = dlg.el.querySelector('#nb-dismiss');
      SE.banners.save({
        id: 'banner-' + Date.now(),
        text: text,
        dismissible: dismissEl ? dismissEl.checked : true,
        status: 'active',
        createdDate: new Date().toISOString().slice(0, 10),
        createdBy: SE.data.user ? SE.data.user.short : '',
      });
      SE.toast('Banner posted', 'megaphone');
      dlg.close();
      renderBanners();
      if (SE.refreshShell) SE.refreshShell();
    });
  }

  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t || t.dataset.go) return;
    if (t.hasAttribute('data-manage-banners')) { openBannerManager(); return; }
    if (t.dataset.seg) {
      filter = t.dataset.seg;
      history.replaceState(null, '', '#/notifications' + (filter === 'all' ? '' : '?filter=' + filter));
      render();
      var sel = el.querySelector('#nf-seg [aria-selected="true"]'); if (sel && !SE.capture) sel.focus();
      return;
    }
    if (t.hasAttribute('data-markall')) {
      D.notifications.forEach(function (n) { SE.state.read[n.id] = true; });
      SE.save(); render();
      SE.toast('All notifications marked read', 'check');
      return;
    }
    if (t.dataset.note) {
      var n = D.notifications.find(function (x) { return x.id === t.dataset.note; });
      SE.state.read[n.id] = true; SE.save(); s.refresh();
      var parts = n.go.split('?'), params = {};
      new URLSearchParams(parts[1] || '').forEach(function (v, k) { params[k] = v; });
      SE.go(parts[0], { params: params });
    }
  });
  el.querySelector('[data-markall]').disabled = !SE.unread();
  return s.cleanup;
};
