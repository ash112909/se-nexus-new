/* Manuals and documents (B7, legacy web 51; DES-31 Manuals Search, DES-26 scoped entry). Machine filter
   (segmented), a search field scoped to manuals, language (All, English, Spanish) and type filters,
   recent manual searches, document cards with Open and Download.
   Search matches titles, the machine, section headings and section text (sections[].text). Each card
   shows its document type badge (Text, Scanned, Mixed) and language. Text documents list up to 2 matching
   sections with a highlighted snippet and "Section 4.3 · page 4"; choosing one opens the viewer at that
   page. Scanned and mixed documents match at document level only and open at page 1.
   Query and filters are kept for the session (SE.state.search.manuals).
   State: #/manuals?m=1930ES&type=Service&lang=es&q=seal */
SE.titles.manuals = 'Manuals & Docs';
SE.views.manuals = function (el, p) {
  var D = SE.data, esc = SE.esc, icon = SE.icon;
  var MACHINES = [['all', 'All machines']].concat(Object.keys(D.machines).map(function (k) { return [k, D.machines[k].name]; }));
  var TYPES = ['Service', 'Operator', 'Bulletin', 'Parts'];
  var TONE = { Service: 'info', Operator: 'neutral', Bulletin: 'warning', Parts: 'success' };
  var LANGS = [['any', 'All languages'], ['en', 'English'], ['es', 'Spanish']];
  var LANG = { en: 'English', es: 'Spanish' };
  var FORMAT = { text: 'Text', scan: 'Scanned', mixed: 'Mixed' };
  var supMap = {};
  D.manuals.forEach(function (d) { var mc = D.machines[d.machine]; if (mc && !supMap[mc.supplier]) supMap[mc.supplier] = mc.make || mc.supplier; });
  var SUPS = [['any', 'All suppliers']].concat(Object.keys(supMap).sort().map(function (s) { return [s, supMap[s]]; }));
  var S = SE.state.search || (SE.state.search = {});
  var mem = S.manuals || (S.manuals = { q: '', m: 'all', type: null, lang: 'any', sup: 'any' });
  var fromUrl = p.m != null || p.type != null || p.lang != null || p.q != null || p.sup != null;
  var m = D.machines[p.m] ? p.m : fromUrl ? 'all' : (mem.m || 'all');
  var type = TYPES.indexOf(p.type) >= 0 ? p.type : fromUrl ? null : mem.type;
  var lang = LANG[p.lang] ? p.lang : fromUrl ? 'any' : (mem.lang || 'any');
  var sup = supMap[p.sup] ? p.sup : fromUrl ? 'any' : (mem.sup || 'any');
  var q = p.q != null ? p.q : fromUrl ? '' : (mem.q || '');

  function tokens(s) { return String(s || '').toLowerCase().split(/\s+/).filter(Boolean); }
  function hl(text, query) {
    text = String(text); var t = tokens(query);
    if (!t.length) return esc(text);
    var low = text.toLowerCase(), on = [];
    t.forEach(function (w) { var i = low.indexOf(w); while (i >= 0) { for (var k = i; k < i + w.length; k++) on[k] = 1; i = low.indexOf(w, i + w.length); } });
    var out = '', open = false;
    for (var i = 0; i < text.length; i++) {
      if (on[i] && !open) { out += '<mark class="mark-hl">'; open = true; }
      if (!on[i] && open) { out += '</mark>'; open = false; }
      out += esc(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }
  function has(h, t) { h = h.toLowerCase(); return t.every(function (w) { return h.indexOf(w) >= 0; }); }
  var searchable = function (d) { return d.format === 'text'; };
  function hit(d) {
    var t = tokens(q), mc = D.machines[d.machine];
    if (!t.length) return { doc: d, sections: [], page: 1 };
    var secs = d.sections || [];
    var docHay = [d.title, mc.name, d.type, FORMAT[d.format], LANG[d.language]].concat(secs.map(function (s) { return s.title + ' ' + (searchable(d) ? s.text : ''); })).join(' ');
    if (!has(docHay, t)) return null;
    var found = searchable(d) ? secs.filter(function (s) { return has(s.title + ' ' + s.text, t); }) : [];
    return { doc: d, sections: found.slice(0, 2), page: found.length ? found[0].page : 1 };
  }
  function inMachine(d) { return m === 'all' || d.machine === m; }
  function inLang(d) { return lang === 'any' || d.language === lang; }
  function inSupplier(d) { return sup === 'any' || (D.machines[d.machine] && D.machines[d.machine].supplier === sup); }
  function base() { return D.manuals.filter(function (d) { return inMachine(d) && inLang(d) && inSupplier(d); }).map(hit).filter(Boolean); }
  function pick() { return base().filter(function (h) { return !type || h.doc.type === type; }); }
  function machSel() {
    return '<select id="mw-m-sel" aria-label="Machine">' +
      MACHINES.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (m === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function typeOpts() {
    var b = base();
    return '<option value="">All types</option>' +
      TYPES.map(function (t) {
        var n = b.filter(function (h) { return h.doc.type === t; }).length;
        return '<option value="' + esc(t) + '"' + (type === t ? ' selected' : '') + (n || type === t ? '' : ' disabled') + '>' + esc(t) + ' (' + n + ')</option>';
      }).join('');
  }
  function typeSel() { return '<select id="mw-type-sel" aria-label="Document type">' + typeOpts() + '</select>' + icon('angle-small-down'); }
  function langSel() {
    return '<select id="mw-lang-sel" aria-label="Language">' +
      LANGS.map(function (l) { return '<option value="' + esc(l[0]) + '"' + (lang === l[0] ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function supSel() {
    return '<select id="mw-sup-sel" aria-label="Supplier">' +
      SUPS.map(function (s) { return '<option value="' + esc(s[0]) + '"' + (sup === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') +
      '</select>' + icon('angle-small-down');
  }
  function secLabel(s) { var n = /^(\d+(?:\.\d+)*)\s/.exec(s.title); return (n ? 'Section ' + n[1] : s.title) + ' · page ' + s.page; }
  function snippet(text) {
    var t = tokens(q), low = text.toLowerCase(), at = -1;
    t.forEach(function (w) { var i = low.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i; });
    if (at < 0) at = 0;
    var start = Math.max(0, at - 50);
    if (start > 0) { var sp = text.indexOf(' ', start); if (sp >= 0 && sp < at) start = sp + 1; }
    var end = Math.min(text.length, start + 160);
    if (end < text.length) { var sp2 = text.lastIndexOf(' ', end); if (sp2 > at) end = sp2; }
    return (start > 0 ? '…' : '') + hl(text.slice(start, end), q) + (end < text.length ? '…' : '');
  }
  function card(h) {
    var d = h.doc, qq = tokens(q).length, open = '#/manual?id=' + d.id + (searchable(d) && h.page > 1 ? '&page=' + h.page : '');
    return '<li class="mw-card"><a class="mw-open" href="' + open + '"><span class="mw-ico t-' + TONE[d.type] + '">' + icon(d.type === 'Bulletin' ? 'megaphone' : 'document') + '</span>' +
      '<span class="mw-txt"><b>' + hl(d.title, q) + '</b><span>' + hl(D.machines[d.machine].name, q) + ' · ' + esc(d.edition) + '</span></span></a>' +
      '<div class="mw-meta">' + SE.chip(d.type, TONE[d.type]) + '<span class="mw-fmt f-' + d.format + '">' + FORMAT[d.format] + '</span><span>' + LANG[d.language] + '</span><span>' + d.pages + ' pages · PDF ' + esc(d.size) + '</span></div>' +
      (qq && !searchable(d) ? '<p class="mw-scan">' + icon('picture') + (d.format === 'scan' ? 'Scanned' : 'Mixed') + ', opens at page 1</p>' : '') +
      (h.sections.length ? '<ul class="mw-secs">' + h.sections.map(function (s) {
        return '<li><a class="mw-sec" href="#/manual?id=' + d.id + '&page=' + s.page + '"><b>' + hl(s.title, q) + '</b><span class="mw-snip">' + snippet(s.text) + '</span><small>' + esc(secLabel(s)) + '</small></a></li>';
      }).join('') + '</ul>' : '') +
      '<div class="mw-acts"><a class="btn btn-primary" href="' + open + '">' + icon('eye') + 'Open</a>' +
      '<a class="btn btn-card" href="manuals/' + d.id + '.pdf" download="' + d.id + '.pdf">' + icon('download') + 'Download</a></div></li>';
  }
  function list() {
    var items = pick();
    if (!items.length) return SE.ui.empty({ icon: 'document', tone: 'neutral', title: q.trim() ? 'No manuals match "' + q.trim() + '"' : 'No documents match',
      text: q.trim() ? 'Try a section name such as seal replacement, or another machine or language.' : 'Try another machine, language or type.', action: '<button type="button" class="btn btn-card" data-clear>Clear search and filters</button>' });
    var n = items.length + ' document' + (items.length === 1 ? '' : 's');
    return '<p class="mw-count">' + (q.trim() ? n + (items.length === 1 ? ' matches' : ' match') : n) + '</p><ul class="mw-grid">' + items.map(card).join('') + '</ul>';
  }
  var s = SE.shell(el, {
    nav: 'manuals', title: 'Manuals & Docs', sub: 'Service and operator manuals, parts manuals and bulletins for your fleet.', crumbs: [['Home', 'home']],
    body: '<section class="sec mw" aria-label="Documents">' +
      '<div class="sx-bar">' +
        '<div class="search page-search" role="search"><label class="sr-only" for="mw-q">Search manuals</label>' + icon('search') + '<input type="text" id="mw-q" value="' + esc(q) + '" placeholder="Search manuals by title or section" autocomplete="off" enterkeyhint="search">' + '<button type="button" class="sx-x" data-qx aria-label="Clear search"' + (q ? '' : ' hidden') + '>' + icon('cross-small') + '</button></div>' +
        '<div class="flt-sel" id="mw-sup-wrap">' + supSel() + '</div>' +
        '<div class="flt-sel" id="mw-m-wrap">' + machSel() + '</div>' +
        '<div class="flt-sel" id="mw-type-wrap">' + typeSel() + '</div>' +
        '<div class="flt-sel" id="mw-lang-wrap">' + langSel() + '</div>' +
      '</div>' +
      '<div id="mw-list">' + list() + '</div></section>',
  });
  function save() { mem.q = q; mem.m = m; mem.type = type; mem.lang = lang; mem.sup = sup; SE.save(); }
  function sync() {
    var h = []; if (sup !== 'any') h.push('sup=' + sup); if (m !== 'all') h.push('m=' + m); if (type) h.push('type=' + type); if (lang !== 'any') h.push('lang=' + lang); if (q.trim()) h.push('q=' + encodeURIComponent(q.trim()));
    history.replaceState(null, '', '#/manuals' + (h.length ? '?' + h.join('&') : ''));
  }
  function render() {
    el.querySelector('#mw-sup-sel').value = sup;
    el.querySelector('#mw-m-sel').value = m;
    el.querySelector('#mw-type-sel').innerHTML = typeOpts();
    el.querySelector('#mw-lang-sel').value = lang;
    el.querySelector('#mw-list').innerHTML = list();
    el.querySelector('[data-qx]').hidden = !q;
    save(); sync();
  }
  var input = el.querySelector('#mw-q');
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); q = input.value; render(); }
    if (e.key === 'Escape' && q) { e.stopPropagation(); q = ''; input.value = ''; render(); }
  });
  var searchIcon = el.querySelector('.sx-bar .search .i');
  if (searchIcon) searchIcon.addEventListener('click', function () { q = input.value; render(); });
  el.querySelector('#mw-sup-sel').addEventListener('change', function (e) {
    sup = e.target.value;
    if (type && !base().some(function (h) { return h.doc.type === type; })) type = null;
    render();
  });
  el.querySelector('#mw-m-sel').addEventListener('change', function (e) {
    m = e.target.value;
    if (type && !base().some(function (h) { return h.doc.type === type; })) type = null;
    render();
  });
  el.querySelector('#mw-type-sel').addEventListener('change', function (e) { type = e.target.value || null; render(); });
  el.querySelector('#mw-lang-sel').addEventListener('change', function (e) {
    lang = e.target.value;
    if (type && !base().some(function (h) { return h.doc.type === type; })) type = null;
    render();
  });
  el.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t || !t.closest('.mw')) return;
    if (t.hasAttribute('data-qx')) { q = ''; input.value = ''; render(); input.focus(); return; }
    if (t.hasAttribute('data-clear')) { m = 'all'; type = null; lang = 'any'; sup = 'any'; q = ''; input.value = ''; render(); }
  });
  return function () { clearTimeout(timer); s.cleanup(); };
};
