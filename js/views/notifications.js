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

  function bannerRow(b) {
    return '<div style="display:flex;align-items:flex-start;gap:12px;padding:14px 0;border-bottom:1px solid var(--line);">' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">' +
          SE.chip(b.dismissible !== false ? 'Dismissible' : 'Persistent', b.dismissible !== false ? 'neutral' : 'warning') +
          (b.createdDate ? '<span style="font-size:12px;color:var(--muted);">' + esc(b.createdDate) + '</span>' : '') +
          (b.createdBy ? '<span style="font-size:12px;color:var(--muted);">' + esc('· ' + b.createdBy) + '</span>' : '') +
        '</div>' +
        '<div style="font-size:14px;font-weight:500;color:var(--ink);line-height:1.4;">' + esc(b.text) + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-danger" style="height:32px;padding:0 12px;font-size:12px;border-radius:8px;flex-shrink:0;" data-banner-del="' + esc(b.id) + '">Remove</button>' +
    '</div>';
  }
  function bannerList() {
    var active = SE.banners.getAll();
    if (!active.length) {
      return '<div style="font-size:13px;color:var(--muted);padding:20px 0 4px;">No active site-wide banners.</div>';
    }
    return active.map(bannerRow).join('');
  }

  var s = SE.shell(el, {
    nav: 'notifications', title: 'Notifications', sub: esc(sub()), crumbs: [['Home', 'home']],
    body: '<section class="sec nf" aria-label="Notifications">' +
      '<div class="nf-bar"><div id="nf-seg">' + seg() + '</div><button type="button" class="sec-action nf-mark" data-markall>' + icon('check') + 'Mark all read</button></div>' +
      '<div id="nf-list">' + list() + '</div></section>' +
      '<section class="sec" aria-label="Site-wide banners" style="margin-top:0;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">' +
          '<h2 style="font-size:14px;font-weight:700;color:var(--ink);margin:0;display:flex;align-items:center;gap:6px;">' + icon('megaphone') + 'Site-wide banners</h2>' +
          '<button type="button" class="btn btn-primary" data-banner-new style="height:34px;padding:0 14px;">' + icon('plus-small') + 'New banner</button>' +
        '</div>' +
        '<div id="nf-banners">' + bannerList() + '</div>' +
      '</section>',
  });

  function renderBanners() {
    var wrap = el.querySelector('#nf-banners');
    if (wrap) wrap.innerHTML = bannerList();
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
    if (t.hasAttribute('data-banner-new')) { openNewBannerDialog(); return; }
    if (t.dataset.bannerDel) {
      var bid = t.dataset.bannerDel;
      var dlg2 = UI.dialog({
        title: 'Remove banner',
        body: '<p style="font-size:14px;color:var(--muted);">Remove this banner from all pages? This cannot be undone.</p>',
        foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Cancel</button>' +
              '<button type="button" class="btn btn-danger" id="nb-confirm-del">Remove</button>',
      });
      dlg2.el.querySelector('#nb-confirm-del').addEventListener('click', function () {
        SE.banners.del(bid);
        dlg2.close();
        renderBanners();
        if (SE.refreshShell) SE.refreshShell();
        SE.toast('Banner removed', 'check');
      });
      return;
    }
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
