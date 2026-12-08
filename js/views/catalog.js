/* Parts catalog (B2, DES-44 fleet view), web. The models you own come first with their unit counts, then
   the suppliers in the network: JLG and Skyjack live (fleet units, Browse catalog), the 6 others greyed
   "Not connected" and not clickable.
   #/catalog   (+ &wo= from a work order: banner, wo kept on every link)
   Also defines SE.cat, the helpers the catalog pages share: supplier badge, work order banner/ribbon, wo attribute,
   the unit in context and serial pricing (DES-47), the price cell, the search panel (keyword/WO/equip/model/serial
   modes), and the catalog tree panel with its page layout (DES-44). */
(function () {
  'use strict';
  var esc = SE.esc, icon = SE.icon;
  var C = SE.cat = {};
  // search state persists across navigations within the catalog (reset only on page reload)
  if (!SE._catSearch) SE._catSearch = { mode: 'keyword', query: '', woFilter: null };
  C.search = SE._catSearch;

  C.badge = function (s, cls) { return '<span class="sup-badge' + (s.active ? '' : ' off') + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + esc(s.id) + '</span>'; };
  C.wo = function (id) { return id && SE.wo(id) ? SE.wo(id) : null; };
  C.woAttr = function (id) { return id ? ' data-wo="' + esc(id) + '"' : ''; };
  C.woQ = function (id) { return id ? '&wo=' + encodeURIComponent(id) : ''; };
  C.woBanner = function (id) {
    var w = C.wo(id);
    if (!w) return '';
    return '<div class="wo-strip">' + icon('clipboard-list') + '<p>Finding parts for work order <a href="#/work-order?id=' + w.id + '"><b>#' + w.id + '</b></a> · ' + esc(w.machine) + ' ' + esc(w.equip) + '</p></div>';
  };
  // full-width dark WO context ribbon (shown above the catalog layout when a WO is active)
  C.woRibbon = function (id) {
    var w = C.wo(id);
    if (!w) return '';
    return '<div class="cat-wo-ribbon">' +
      icon('clipboard-list', 'wr-icon') +
      '<div class="wr-item">WO context: <strong>#' + esc(w.id) + '</strong></div>' +
      '<span class="wr-sep">·</span>' +
      '<div class="wr-item"><strong>' + esc(w.machine) + '</strong></div>' +
      '<span class="wr-sep">·</span>' +
      '<div class="wr-item"><strong>' + esc(w.equip) + '</strong></div>' +
      '<div class="wr-actions">' +
        '<a class="wr-back" href="#/work-order?id=' + esc(w.id) + '">' + icon('arrow-small-left') + 'Back to WO</a>' +
        '<button class="wr-clear" onclick="SE.catClearWo()" aria-label="Remove WO context" type="button">×</button>' +
      '</div>' +
    '</div>';
  };
  C.units = function (s) { return s.machines.reduce(function (n, k) { return n + SE.machine(k).units.length; }, 0); };
  C.lines = function (sup) { return SE.data.enhancedCategories[sup] || []; };
  C.ecatBySup = {
    JLG: [
      { id: 'drive',      name: 'Drive & Mobility',     subs: [['motors','Drive Motors'],['wheels','Wheels & Tires'],['brakes','Brakes']] },
      { id: 'hydraulics', name: 'Hydraulic Systems',     subs: [['pumps','Pumps & Motors'],['cylinders','Cylinders'],['valves','Valves & Fittings']] },
      { id: 'electrical', name: 'Electrical & Controls', subs: [['controllers','Controllers & Modules'],['sensors','Sensors & Switches'],['charging','Charging Systems']] },
      { id: 'platform',   name: 'Structural & Platform', subs: [['extensions','Platform Extensions'],['guardrails','Guardrails & Safety']] }
    ],
    SKJ: [
      { id: 'drive',     name: 'Drive Components',    subs: [['motors','Hub Motors'],['wheels','Wheels & Hubs']] },
      { id: 'structure', name: 'Platform & Structure', subs: [['arms','Scissor Arms & Pins'],['deck','Deck & Extensions'],['guardrails','Guardrails']] },
      { id: 'electrical',name: 'Electrical Systems',  subs: [['boards','Control Boards'],['valves','Solenoid Valves']] },
      { id: 'fluids',    name: 'Consumables & Fluids', subs: [['hydraulic','Hydraulic Fluid & Filters'],['lubricants','Lubricants & Greases']] }
    ]
  };
  C.ccatData = [
    { id: 'shop-supplies',  name: 'Shop Supplies',        subs: [['lubricants','Lubricants & Fluids'],['consumables','Consumables'],['cleaning','Cleaning Agents']] },
    { id: 'safety',         name: 'Safety Equipment',     subs: [['ppe','PPE'],['fall-protection','Fall Protection'],['inspection','Inspection & Tags']] },
    { id: 'standard-parts', name: 'Standard Stock Parts', subs: [['filters','Filters'],['belts-chains','Belts & Chains'],['bearings','Bearings & Seals']] },
    { id: 'tools',          name: 'Tools & Equipment',    subs: [['hand-tools','Hand Tools'],['test-equip','Test Equipment'],['special-tooling','Special Tooling']] },
    { id: 'hardware',       name: 'Fasteners & Hardware', subs: [['bolts-nuts','Bolts & Nuts'],['pins-clips','Pins & Clips'],['washers','Washers & Retaining']] },
    { id: 'docs',           name: 'Internal Documents',   subs: [['inspection-forms','Inspection Forms'],['checklists','Checklists'],['specs','Internal Specs']] }
  ];
  C.lineItems = function (sup, id) { return SE.data.parts.filter(function (x) { return !x.machine && x.supplier === sup && x.enhanced === id; }); };
  C.per = function (part) { return part.uom === 'each' ? 'each' : 'per ' + part.uom; };
  // the unit a part is being bought for: the work order's unit, else the unit chosen in the search context
  C.unit = function (wo) {
    var w = C.wo(wo);
    if (w) return SE.asset(w.equip) || null;
    var c = SE.ctx();
    return c.equip ? SE.asset(c.equip) || null : c.serial ? SE.asset(c.serial) || null : null;
  };
  // serial-priced parts show price and availability only with a serial of their own model in context
  // (a work order's unit counts: a WO-scoped route resolves the price)
  C.priceOk = function (part, unit) { return !part.serialPricing || !!(unit && unit.model === part.machine); };
  C.addable = function (part, unit) { return !part.supersededBy && C.priceOk(part, unit); };
  C.priceCell = function (part, unit) { return C.priceOk(part, unit) ? SE.money(part.price) : '<span class="need-serial">Serial needed</span>'; };
  C.listBtn = function (part) {
    return '<button class="btn btn-secondary q-add q-list" type="button" data-list-add="' + esc(part.pn) + '" data-list-name="' + esc(part.name) + '" data-list-price="' + esc(part.price || '') + '" aria-label="Save ' + esc(part.name) + ' to a list">' + icon('star') + '<span class="q-add-l">Save</span></button>';
  };
  C.listAdd = function (pn, name, price) {
    var edit = SE.state && SE.state._listEdit;
    if (edit) {
      var list = SE.list(edit.id);
      if (list) {
        var exists = list.items.some(function (i) { return i.pn === pn; });
        if (!exists) { list.items.push({ pn: pn, qty: 1 }); SE.saveLists(); }
        SE.toast((exists ? 'Already on “' : 'Added to “') + list.name + '”', 'star');
      }
      return;
    }
    var part = SE.part(pn) || { pn: pn, name: name, price: price };
    SE.addToShoppingList(part);
  };
  C.quickBtn = function (part, unit) {
    if (!C.addable(part, unit)) return '<span class="q-none">' + (part.supersededBy ? 'Replaced' : 'Pick unit') + '</span>';
    return '<button class="btn btn-secondary q-add" type="button" data-quick="' + part.pn + '" aria-label="Add ' + esc(part.name) + ' to cart">' + icon('plus-small') + '<span class="q-add-l">Add</span></button>';
  };
  C.quickAdd = function (pn, wo) { var unit = C.unit(wo); SE.addToCart(pn, 1, wo || null, { unit: unit && unit.equip, serial: unit && unit.serial }); SE.toast('Added to cart', 'shopping-cart'); };

  // ---------- search panel (above the catalog tree). mode: keyword | wo | equip | model | serial
  var SEARCH_MODES = [
    { id: 'keyword', label: 'Keyword', ph: 'Parts, keywords…' },
    { id: 'wo',      label: 'By WO',   ph: null },
    { id: 'equip',   label: 'Equip. #', ph: 'e.g. FL-112' },
    { id: 'model',   label: 'Model',   ph: 'e.g. 1930ES' },
    { id: 'serial',  label: 'Serial #', ph: 'e.g. JL1930-04417' },
  ];
  C.searchPanel = function (wo, extra) {
    var s = C.search;
    var modes = extra ? SEARCH_MODES.slice(0, 1) : SEARCH_MODES;
    if (extra && s.mode !== 'keyword') { s.mode = 'keyword'; s.query = ''; s.woFilter = null; }
    var modeRow = modes.length > 1 ? modes.map(function (m) {
      return '<button class="smode-btn' + (s.mode === m.id ? ' on' : '') + '" type="button" onclick="SE.catMode(\'' + m.id + '\')">' + esc(m.label) + '</button>';
    }).join('') : '';
    var inputRow;
    if (!extra && s.mode === 'wo') {
      var wos = SE.allWorkOrders().filter(function (w) { return w.status !== 'Cancelled'; });
      var opts = '<option value="">Select work order…</option>' + wos.map(function (w) {
        return '<option value="' + esc(w.id) + '"' + (s.woFilter === w.id ? ' selected' : '') + '>#' + esc(w.id) + ' · ' + esc(w.machine) + ' (' + esc(w.equip) + ')</option>';
      }).join('');
      inputRow = '<div class="ctree-s-row">' +
        '<select class="ctree-s-sel" id="ctree-wo-sel" onchange="SE.catWoSel(this.value)">' + opts + '</select>' +
        '<button class="ctree-s-go" type="button" onclick="SE.catGoWo(\'' + esc(wo || '') + '\')">Go</button>' +
        '</div>';
    } else {
      var mode = SEARCH_MODES.find(function (m) { return m.id === s.mode; });
      var ph = esc(mode ? mode.ph || 'Search…' : 'Search…');
      inputRow = '<div class="ctree-s-wrap">' +
        icon('search') +
        '<input class="ctree-sinput" id="ctree-sinput" type="search" placeholder="' + ph + '" value="' + esc(s.query) + '" ' +
          'oninput="SE.catQuery(this.value)" ' +
          'onkeydown="if(event.key===\'Enter\')SE.catSearch(\'' + esc(wo || '') + '\')">' +
        '</div>';
    }
    return '<div class="ctree-search">' + (modeRow ? '<div class="smode-row">' + modeRow + '</div>' : '') + inputRow + '</div>';
  };

  // ---------- catalog tree (left panel). cur: { sup, m, cat, sub, line }. Only the current path is open
  // (opening a node closes its siblings); 4 levels at most: supplier, model, assembly group, sub-assembly.
  C.tree = function (cur, wo) {
    var D = SE.data, q = C.woQ(wo);
    function node(level, label, href, on, count, open, kids, off) {
      var inner = '<span class="tn-label">' + esc(label) + '</span>' + (count != null ? '<span class="tn-n">' + count + '</span>' : '');
      var exp = kids != null ? icon(open ? 'angle-small-down' : 'angle-small-right', 'tn-chev') : '<span class="tn-chev sp" aria-hidden="true"></span>';
      var el = off ? '<span class="tn off" aria-disabled="true">' + exp + inner + '<span class="tn-soon">Soon</span></span>'
        : '<a class="tn" href="' + href + '"' + (on ? ' aria-current="page"' : '') + (kids != null ? ' aria-expanded="' + open + '"' : '') + '>' + exp + inner + '</a>';
      return '<li class="lv' + level + '">' + el + (open && kids ? '<ul>' + kids + '</ul>' : '') + '</li>';
    }
    var sups = D.suppliers.filter(function (s) { return s.active; }).map(function (s) {
      var sOpen = s.id === cur.sup;
      var kids = '';
      if (sOpen) {
        kids += s.machines.map(function (k) {
          var m = SE.machine(k), mOpen = k === cur.m;
          var cats = !mOpen ? '' : m.categories.map(function (c) {
            if (!c.live) return node(3, c.name, '', false, null, false, null, true);
            var parts = D.parts.filter(function (x) { return x.machine === k && x.cat === c.id; }), subs = [];
            parts.forEach(function (x) { if (subs.indexOf(x.sub) < 0) subs.push(x.sub); });
            var cOpen = c.id === cur.cat;
            var subN = !cOpen ? '' : subs.map(function (sb) {
              return node(4, sb, '#/category?m=' + k + '&cat=' + c.id + '&sub=' + encodeURIComponent(sb) + q, sb === cur.sub, parts.filter(function (x) { return x.sub === sb; }).length);
            }).join('');
            return node(3, c.name, '#/category?m=' + k + '&cat=' + c.id + q, cOpen && !cur.sub, parts.length, cOpen, subN);
          }).join('');
          return node(2, m.model, '#/machine?m=' + k + q, mOpen && !cur.cat, m.units.length + ' units', mOpen, cats);
        }).join('');
        kids += '<li class="tn-group" aria-hidden="true">' + esc(s.name) + ' lines</li>' + C.lines(s.id).map(function (l) {
          return node(2, l[1], '#/supplier?sup=' + s.id + '&line=' + l[0] + q, l[0] === cur.line, C.lineItems(s.id, l[0]).length);
        }).join('');
      }
      return node(1, s.name, '#/supplier?sup=' + s.id + q, sOpen && !cur.m && !cur.line, null, sOpen, kids);
    }).join('');
    var navHead = '<nav class="ctree" aria-label="Catalog tree">';
    // Company Catalog tree: 2 levels — category → sub-category
    if (cur.extra === 'company-catalog') {
      var ccItems = C.ccatData.map(function (cat) {
        var cOpen = cur.ccat === cat.id;
        var subKids = !cOpen ? '' : cat.subs.map(function (sub) {
          return node(2, sub[1],
            '#/company-catalog?cat=' + cat.id + '&sub=' + sub[0] + (wo ? '&wo=' + encodeURIComponent(wo) : ''),
            cur.csub === sub[0], null, false, null);
        }).join('');
        return node(1, cat.name,
          '#/company-catalog?cat=' + cat.id + (wo ? '&wo=' + encodeURIComponent(wo) : ''),
          cOpen && !cur.csub, null, cOpen, subKids);
      }).join('');
      return navHead + '<ul>' + ccItems + '</ul></nav>';
    }
    // Enhanced Catalog tree: 4 levels — supplier → category → sub-category
    if (cur.extra === 'enhanced-catalog') {
      var ECAT_BY_SUP = C.ecatBySup;
      var connSups = D.suppliers.filter(function (s) { return s.active && s.status === 'Connected'; });
      var eItems = connSups.map(function (s) {
        var esOpen = cur.esup === s.id;
        var catList = ECAT_BY_SUP[s.id] || [];
        var catKids = !esOpen ? '' : catList.map(function (cat) {
          var cOpen = cur.ecat === cat.id;
          var subKids = !cOpen ? '' : (cat.subs || []).map(function (sub) {
            return node(3, sub[1],
              '#/enhanced-catalog?sup=' + esc(s.id) + '&cat=' + cat.id + '&sub=' + sub[0] + (wo ? '&wo=' + encodeURIComponent(wo) : ''),
              cur.esub === sub[0], null, false, null);
          }).join('');
          return node(2, cat.name,
            '#/enhanced-catalog?sup=' + esc(s.id) + '&cat=' + cat.id + (wo ? '&wo=' + encodeURIComponent(wo) : ''),
            cOpen && !cur.esub, null, cOpen, subKids);
        }).join('');
        return node(1, s.name,
          '#/enhanced-catalog?sup=' + esc(s.id) + (wo ? '&wo=' + encodeURIComponent(wo) : ''),
          esOpen && !cur.ecat, null, esOpen, catKids);
      }).join('');
      return navHead + '<ul>' + eItems + '</ul></nav>';
    }
    // Parts catalog tree (default): suppliers only
    return navHead + '<ul>' + sups + '</ul></nav>';
  };
  // catalog type selector bar: switches between Parts / Company / Enhanced catalog
  C.typeBar = function (cur, wo) {
    var q = wo ? '?wo=' + encodeURIComponent(wo) : '';
    var types = [
      { label: 'Parts Catalog',    href: '#/catalog' + q,          active: !cur.extra },
      { label: 'Company Catalog',  href: '#/company-catalog' + q,  active: cur.extra === 'company-catalog' },
      { label: 'Enhanced Catalog', href: '#/enhanced-catalog' + q, active: cur.extra === 'enhanced-catalog' },
    ];
    return '<div class="cat-type-bar">' + types.map(function (t) {
      return '<a class="ctb-btn' + (t.active ? ' on' : '') + '" href="' + t.href + '"' + (t.active ? ' aria-current="true"' : '') + '>' + esc(t.label) + '</a>';
    }).join('') + '</div>';
  };
  // page body with the tree beside it; under 960px of content the tree folds away and the breadcrumb leads.
  // The WO ribbon (dark bar) and search panel live in the aside above the tree.
  C.layout = function (cur, wo, main) {
    var edit = SE.state && SE.state._listEdit;
    var banner = edit
      ? '<div class="cat-list-banner">' + icon('star') +
        '<span>Adding parts to <b>' + esc(edit.name) + '</b></span>' +
        '<a class="btn btn-secondary btn-sm" href="#/lists?id=' + esc(edit.id) + '" onclick="SE.listEditDone()">Done</a>' +
        '<button type="button" class="cat-list-cancel icon-btn" onclick="SE.listEditCancel()" aria-label="Stop adding to list">' + icon('cross-small') + '</button>' +
        '</div>'
      : '';
    return C.woRibbon(wo) +
      C.typeBar(cur, wo) +
      banner +
      '<div class="cat-layout"><aside class="ctree-col">' +
      C.searchPanel(wo, cur.extra) +
      C.tree(cur, wo) +
      '</aside><div class="cat-main">' + main + '</div></div>';
  };
})();

// ---------- catalog search/WO handlers (global, called from inline onclick in the search panel)
SE.catRerender = function () {
  var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?');
  var name = i < 0 ? h : h.slice(0, i), params = {};
  if (i >= 0) new URLSearchParams(h.slice(i + 1)).forEach(function (v, k) { params[k] = v; });
  SE.go(name, { params: params });
};
SE.catMode = function (mode) {
  SE.cat.search.mode = mode; SE.cat.search.query = ''; SE.cat.search.woFilter = null;
  SE.catRerender();
};
SE.catQuery = function (val) { SE.cat.search.query = val; };
SE.catWoSel = function (val) { SE.cat.search.woFilter = val || null; };
SE.catGoWo = function (currentWo) {
  var woId = SE.cat.search.woFilter;
  if (!woId) return;
  var w = SE.wo(woId);
  if (!w) return;
  // navigate to the WO's machine, keeping WO context in URL
  var asset = SE.asset(w.equip);
  if (asset) { SE.go('machine', { params: { m: asset.model, wo: woId } }); return; }
  // fallback: navigate to machine by name match
  var D = SE.data, key = Object.keys(D.machines).find(function (k) { return D.machines[k].name === w.machine; });
  if (key) SE.go('machine', { params: { m: key, wo: woId } });
};
SE.catSearch = function (currentWo) {
  var s = SE.cat.search, q = (s.query || '').trim();
  if (!q) return;
  var D = SE.data;
  if (s.mode === 'keyword') {
    var h = location.hash.replace(/^#\/?/, ''), hi = h.indexOf('?');
    var routeName = hi < 0 ? h : h.slice(0, hi);
    if (routeName === 'company-catalog') {
      var ccSp = { q: q };
      if (currentWo) ccSp.wo = currentWo;
      SE.go('company-catalog', { params: ccSp });
      return;
    }
    var pgParams = {};
    if (hi >= 0) new URLSearchParams(h.slice(hi + 1)).forEach(function (v, k) { pgParams[k] = v; });
    if (routeName === 'enhanced-catalog') {
      if (!pgParams.sup) { SE.toast('Select a supplier to search the enhanced catalog', 'triangle-warning'); return; }
      var ecSp = { q: q };
      if (currentWo) ecSp.wo = currentWo;
      ecSp.sup = pgParams.sup;
      SE.go('enhanced-catalog', { params: ecSp });
      return;
    }
    var supId = pgParams.sup;
    if (!supId && pgParams.m) { var machData = SE.data.machines[pgParams.m]; if (machData) supId = machData.supplier; }
    if (!supId) { SE.toast('Select a supplier or machine to search the parts catalog', 'triangle-warning'); return; }
    var sp = { q: q };
    if (currentWo) sp.wo = currentWo;
    sp.sup = supId;
    SE.go('catalog-search', { params: sp });
    return;
  }
  if (s.mode === 'equip' || s.mode === 'serial') {
    var asset = SE.asset(q);
    if (asset) {
      var params = { m: asset.model };
      if (currentWo) params.wo = currentWo;
      SE.go('machine', { params: params });
    } else { SE.toast('No unit found for "' + q + '"', 'triangle-warning'); }
    return;
  }
  if (s.mode === 'model') {
    var ql = q.toLowerCase();
    var key = Object.keys(D.machines).find(function (k) {
      var m = D.machines[k];
      return m.model.toLowerCase().indexOf(ql) >= 0 || m.name.toLowerCase().indexOf(ql) >= 0;
    });
    if (key) {
      var mp = { m: key };
      if (currentWo) mp.wo = currentWo;
      SE.go('machine', { params: mp });
    } else { SE.toast('No model found for "' + q + '"', 'triangle-warning'); }
  }
};
SE.listEditDone = function () { if (SE.state) delete SE.state._listEdit; SE.save && SE.save(); };
SE.listEditCancel = function () { if (SE.state) delete SE.state._listEdit; SE.save && SE.save(); SE.catRerender(); };
SE.catClearWo = function () {
  var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?');
  var name = i < 0 ? h : h.slice(0, i), params = {};
  if (i >= 0) new URLSearchParams(h.slice(i + 1)).forEach(function (v, k) { params[k] = v; });
  delete params.wo;
  SE.go(name, { params: Object.keys(params).length ? params : undefined });
};

SE.titles.catalog = 'Parts catalog';
SE.views.catalog = function (el, p) {
  var D = SE.data, esc = SE.esc, icon = SE.icon, UI = SE.ui, C = SE.cat;

  var supsHtml = '<ul class="sup-grid">' + D.suppliers.map(function (s) {
    if (!s.active) return '<li><div class="sup-card off" aria-disabled="true"><div class="sc-top">' + C.badge(s) + SE.chip('Not connected', 'neutral') + '</div><b>' + esc(s.name) + '</b><span>' + esc(s.tagline) + '</span></div></li>';
    return '<li><a class="sup-card" href="#/supplier?sup=' + s.id + C.woQ(p.wo) + '"><div class="sc-top">' + C.badge(s) + '<span class="sc-units">' + C.units(s) + ' units in fleet</span></div>' +
      '<b>' + esc(s.name) + '</b><span>' + esc(s.tagline) + ' · ' + s.machines.length + ' model, ' + C.lines(s.id).length + ' own lines</span><span class="sc-go">Browse catalog' + icon('arrow-small-right') + '</span></a></li>';
  }).join('') + '</ul>';

  var s = SE.shell(el, {
    nav: 'catalog', title: 'Parts catalog', wide: true, crumbs: [['Home', 'home']],
    sub: 'Browse by supplier, model, assembly group and sub-assembly. ' + D.suppliers.filter(function(s){return s.status==='Connected';}).length + ' connected catalogs.',
    body: C.layout({}, p.wo,
      UI.sec('Suppliers in your network · ' + D.suppliers.length, '<span class="sec-note">' + D.suppliers.filter(function(s){return s.status==='Connected';}).length + ' suppliers connected to Mid-County Rental</span>', supsHtml, 'h-sups')),
  });

  return s.cleanup;
};
