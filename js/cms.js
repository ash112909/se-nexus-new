/* CMS article store for se-nexus-new.
   Exposes SE.cms with article CRUD and order-message rendering helpers.
   Persists to localStorage; seeds with demo articles on first load. */
(function () {
  'use strict';

  var CMS_TYPES = {
    bulletin: { label: 'Service Bulletin', color: '#111318', bg: '#FEF3C7' },
    fleet:    { label: 'Fleet Update',     color: '#1A1A1A', bg: '#FFFBEB' },
    safety:   { label: 'Safety Alert',     color: '#B91C1C', bg: '#FEE2E2' },
    warranty: { label: 'Warranty Notice',  color: '#111318', bg: '#E1F5EE' },
    supplier: { label: 'Supplier News',    color: '#534AB7', bg: '#EEEDFE' },
    training: { label: 'Training',         color: '#5B21B6', bg: '#EDE9FE' },
    pricing:  { label: 'Pricing Update',   color: '#6B7280', bg: '#F3F4F6' },
    machine:  { label: 'Machine Content',  color: '#065F46', bg: '#D1FAE5' },
    notice:   { label: 'General Notice',   color: '#374151', bg: '#F9FAFB' },
  };

  var CMS_SUBTYPES = {
    bulletin: ['Mandatory', 'Advisory', 'Recall'],
    fleet:    ['Operations', 'Equipment', 'Staffing'],
    safety:   ['Compliance', 'Hazard', 'PPE', 'Procedure'],
    warranty: ['Expiry', 'Claim', 'Coverage'],
    supplier: ['Pricing', 'Availability', 'Product Launch'],
    training: ['Required', 'Optional', 'Certification'],
    pricing:  ['Increase', 'Decrease', 'Promotional'],
    machine:  ['Parts Guide', 'Service Tips', 'Spec Sheet', 'Usage Guide', 'Fleet Modification Note'],
    notice:   ['Policy', 'Reminder', 'Administrative'],
  };

  var CMS_PRIORITIES = [
    { value: 'critical', label: 'Critical', color: '#B91C1C', bg: '#FEE2E2' },
    { value: 'high',     label: 'High',     color: '#C2410C', bg: '#FFF7ED' },
    { value: 'medium',   label: 'Medium',   color: '#B45309', bg: '#FFFBEB' },
    { value: 'low',      label: 'Low',      color: '#6B7280', bg: '#F9FAFB' },
  ];

  var CMS_LANGUAGES = [
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Spanish (Español)' },
    { value: 'fr', label: 'French (Français)' },
    { value: 'pt', label: 'Portuguese (Português)' },
  ];

  var CMS_POST_TO = [
    { value: 'kb',     label: 'Knowledge base article' },
    { value: 'banner', label: 'Site-wide banner' },
    { value: 'news',   label: 'News & updates feed' },
  ];

  var SEED = [
    {
      id: 'cms-seed-1', type: 'safety', subtype: 'Procedure', priority: 'critical',
      status: 'published', postTo: ['kb', 'banner', 'news'],
      title: 'Fall protection policy update – harness inspection now required at every rental',
      summary: 'Starting December 1, all aerial work platform rentals require a documented harness inspection before the unit leaves the yard.',
      body: '**What\'s changing**\nAll aerial work platform rentals now require a documented harness inspection before the unit leaves the yard. This applies to boom lifts, scissor lifts, and telehandlers operated at height.\n\n**What to inspect**\n- Check the dorsal D-ring for deformation or corrosion\n- Inspect all webbing for cuts, fraying, or chemical discoloration\n- Confirm all buckles and snaps engage and release cleanly\n- Verify the lanyard shock pack has not been deployed\n\n**Documentation**\nComplete the Harness Inspection Form (attached) and file a copy with the rental paperwork. Units may not leave without a completed and signed form.\n\n1. Print or pull up the digital form before the customer arrives\n2. Walk through each checkpoint with the customer present\n3. Both parties sign — customer keeps a copy, branch keeps a copy\n\nQuestions? Contact your branch safety coordinator.',
      poster: 'Sarah M.', postedDate: '2026-12-01', expiryDate: '', language: 'en',
      tags: ['fall protection', 'harness', 'safety', 'rental policy'],
      attachments: ['Harness_Inspection_Form_v3.pdf'],
      locations: ['all'],
      banner: true, bannerDismissible: false, bannerText: 'New policy: harness inspection required at every aerial rental — see Knowledge Base for details.',
      notifyAll: true,
    },
    {
      id: 'cms-seed-2', type: 'fleet', subtype: 'Operations', priority: 'high',
      status: 'published', postTo: ['kb', 'news'],
      title: 'Cold-weather operating procedures for the rental season',
      summary: 'Below-freezing temperatures affect batteries, hydraulics, and tires. Follow these steps before dispatching any unit.',
      body: 'As temperatures drop, follow these procedures before dispatching any unit on a rental.\n\n**Battery checks**\n- Allow batteries to warm to at least 40°F before load-testing\n- Charge overnight if the unit has been sitting outside\n- Replace any battery showing less than 80% state of health\n\n**Hydraulic systems**\n- Cycle the boom or lift through its full range before the customer takes possession\n- If movement is sluggish, allow an additional 10-minute warm-up period\n- Check hydraulic fluid level after warm-up — cold fluid contracts and can read low\n\n**Tires and stability**\n- Inspect foam-filled tires for cracking at the sidewall\n- Verify outrigger pads are not frozen to the ground before retraction\n\n**What to tell the customer**\n1. Brief them on reduced battery range in cold conditions\n2. Remind them that hydraulic response may be slower on startup\n3. Advise against parking on frozen ground overnight without blocking wheels',
      poster: 'Sarah M.', postedDate: '2026-11-18', expiryDate: '2027-03-01', language: 'en',
      tags: ['winter', 'cold weather', 'battery', 'hydraulics', 'operations'],
      attachments: ['Cold_Weather_Ops_Checklist.pdf'],
      locations: ['all'],
      banner: false, bannerDismissible: true, bannerText: '',
      notifyAll: false,
    },
    {
      id: 'cms-seed-3', type: 'training', subtype: 'Required', priority: 'high',
      status: 'published', postTo: ['kb', 'news'],
      title: 'Telematics platform rollout – what every technician needs to know',
      summary: 'We\'re activating fleet telematics across all branches by end of December. Here\'s what changes for daily operations.',
      body: 'Starting this month, telematics units will be active on all rental equipment. The system tracks location, run hours, fault codes, and idle time in real time.\n\n**What you\'ll see change**\n- Work orders will pre-populate with actual run hours from the telematics feed\n- Fault codes will appear in the system before the customer calls them in\n- Dispatch will be able to see unit location before scheduling deliveries\n\n**What you need to do**\n1. Complete the 20-minute telematics training module in the learning portal (link attached)\n2. Confirm your login credentials work before December 15\n3. Report any unit showing "device offline" to your branch lead — do not ignore these\n\n**Common questions**\n- **Will this affect how I write work orders?** Run hours will auto-fill. Everything else stays the same.\n- **What if the GPS location looks wrong?** Flag it in the system and note the actual location in the work order.\n- **Who do I call if the app won\'t load?** IT help desk, extension 4400.\n\nThe full training guide is attached below.',
      poster: 'Sarah M.', postedDate: '2026-11-25', expiryDate: '', language: 'en',
      tags: ['telematics', 'training', 'technology', 'fleet'],
      attachments: ['Telematics_Quick_Start_Guide.pdf', 'Training_Module_Link.pdf'],
      locations: ['all'],
      banner: false, bannerDismissible: true, bannerText: '',
      notifyAll: false,
    },
    {
      id: 'cms-seed-4', type: 'notice', subtype: 'Policy', priority: 'medium',
      status: 'published', postTo: ['kb'],
      title: 'Rental rate card updated for Q1 2027',
      summary: 'New daily, weekly, and monthly rates take effect January 1. Download the updated rate card.',
      body: 'The Q1 2027 rate card is now available. Rates for the following categories have been adjusted:\n\n- **Scissor lifts (electric, 19–26 ft):** Daily rate up 4%\n- **Boom lifts (40–60 ft):** Weekly rate up 6%\n- **Telehandlers:** No change\n- **Compaction equipment:** Monthly rate down 3% (promotional)\n\n**Effective date:** January 1, 2027\n\n**What to do before January 1**\n1. Download the new rate card from the attachment below\n2. Update any saved quotes that extend into Q1\n3. Notify customers on long-term rentals of the rate change in writing — the notification letter template is attached\n\nIf a customer has a written quote issued before December 1 that extends past January 1, honor the quoted rate for the duration of that quote. Contact your branch manager for any exceptions.',
      poster: 'Sarah M.', postedDate: '2026-11-30', expiryDate: '2027-03-31', language: 'en',
      tags: ['rates', 'pricing', 'Q1 2027'],
      attachments: ['Rate_Card_Q1_2027.pdf', 'Customer_Rate_Change_Letter.docx'],
      locations: ['all'],
      banner: false, bannerDismissible: true, bannerText: '',
      notifyAll: false,
    },
    {
      id: 'cms-seed-5', type: 'bulletin', subtype: 'Advisory', priority: 'medium',
      status: 'published', postTo: ['kb', 'news'],
      title: 'Charger compatibility reminder for lithium-battery scissor lifts',
      summary: 'Only use the OEM charger supplied with the unit. Third-party chargers have caused BMS faults on recent inspections.',
      body: 'Recent preventive maintenance inspections have found third-party chargers connected to lithium-battery scissor lifts at several branches. This causes battery management system (BMS) faults and can void the warranty.\n\n**The rule**\nOnly the OEM charger shipped with the unit may be used. No exceptions.\n\n**How to identify the correct charger**\n- The serial number on the charger should match the charger record on the asset card in the system\n- OEM chargers have the manufacturer logo molded into the handle\n- If a charger is missing, order a replacement through parts — do not substitute\n\n**If you find a third-party charger**\n1. Remove it from service immediately and tag it "Do not use"\n2. Inspect the battery pack for fault codes before returning the unit to rental\n3. Log the incident in the asset notes so the warranty record stays clean\n\nAny unit that has been charged with an unauthorized charger should be flagged for a battery health check before its next rental.',
      poster: 'Sarah M.', postedDate: '2026-11-10', expiryDate: '', language: 'en',
      tags: ['lithium', 'charger', 'battery', 'warranty'],
      attachments: [],
      locations: ['all'],
      banner: false, bannerDismissible: true, bannerText: '',
      notifyAll: false,
    },
    {
      id: 'cms-seed-6', type: 'notice', subtype: 'Administrative', priority: 'low',
      status: 'draft', postTo: ['kb'],
      title: 'Year-end inventory count procedures',
      summary: 'Physical inventory count is scheduled for December 28–29. All rentals must be returned or accounted for.',
      body: 'The annual physical inventory count is scheduled for December 28–29, 2026. All branches must participate.\n\n**Before December 28**\n- Confirm all long-term rentals have a confirmed return date or an active rental agreement on file\n- Pull any units from rental that are due for mandatory service — they need to be on-site and tagged during the count\n- Clear the yard of any units awaiting disposition decisions\n\n**During the count**\n1. Each branch lead will receive a count sheet by December 27\n2. Count every unit physically present — do not rely on the system list alone\n3. Note any discrepancies between the count sheet and what you find\n4. Submit completed count sheets to ops by 5pm on December 29\n\nContact the operations team with any questions about the process.',
      poster: 'Sarah M.', postedDate: '2026-12-05', expiryDate: '2026-12-29', language: 'en',
      tags: ['inventory', 'year-end', 'operations'],
      attachments: [],
      locations: ['all'],
      banner: false, bannerDismissible: true, bannerText: '',
      notifyAll: false,
    },
  ];

  var _articles;
  try {
    var saved = localStorage.getItem('se-1016-cms-articles-v2');
    _articles = saved ? JSON.parse(saved) : SEED.slice();
    // Migrate old placement values ('top'/'bottom') to current scheme
    var migrated = false;
    _articles.forEach(function (a) {
      if (a.placement === 'top')    { a.placement = 'order-top';    migrated = true; }
      if (a.placement === 'bottom') { a.placement = 'order-bottom'; migrated = true; }
    });
    if (migrated) {
      try { localStorage.setItem('se-1015-cms-articles', JSON.stringify(_articles)); } catch (e) {}
    }
  } catch (e) {
    _articles = SEED.slice();
  }

  function persist() {
    try { localStorage.setItem('se-1016-cms-articles-v2', JSON.stringify(_articles)); } catch (e) {}
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var cms = window.SE.cms = {
    TYPES: CMS_TYPES,
    SUBTYPES: CMS_SUBTYPES,
    PRIORITIES: CMS_PRIORITIES,
    LANGUAGES: CMS_LANGUAGES,
    POST_TO: CMS_POST_TO,
    esc: esc,

    getArticles: function (status) {
      if (status === 'published') return _articles.filter(function (a) { return a.status === 'published'; });
      if (!status || status === 'all') return _articles.slice();
      return _articles.filter(function (a) { return a.status === status; });
    },

    getArticle: function (id) {
      return _articles.find(function (a) { return a.id === id; }) || null;
    },

    saveArticle: function (a) {
      var idx = _articles.findIndex(function (x) { return x.id === a.id; });
      if (idx >= 0) _articles[idx] = a; else _articles.unshift(a);
      persist();
    },

    deleteArticle: function (id) {
      _articles = _articles.filter(function (a) { return a.id !== id; });
      persist();
    },

    // Order-level fleet messages.
    // placement: 'cart-top'|'cart-bottom'|'order-top'|'order-bottom'|'' ('' = all)
    // forTransfer: true to also include transfer-only messages (vendorName === '__transfers__')
    orderMessages: function (placement, forTransfer) {
      var msgs = cms.getArticles('published').filter(function (a) {
        if (!a.orderMsg) return false;
        if (placement && a.placement !== placement) return false;
        if (a.vendorName === '__transfers__') return forTransfer === true;
        return true;
      });
      if (!msgs.length) return '';
      return msgs.map(function (a) {
        return '<div style="background:#EFF4FB;border-radius:9px;padding:11px 14px;margin-bottom:10px;border-left:3px solid #111318;">' +
          '<div style="font-size:11px;font-weight:700;color:#111318;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">Fleet message' +
            (a.postedDate ? '<span style="font-weight:400;color:#9CA3AF;margin-left:8px;text-transform:none;">' + esc(a.postedDate) + '</span>' : '') +
          '</div>' +
          '<div style="font-size:13px;font-weight:600;color:#111318;margin-bottom:2px;">' + esc(a.title) + '</div>' +
          (a.body ? '<div style="font-size:12px;color:#5A5F6E;line-height:1.55;">' + esc(a.body) + '</div>' : '') +
        '</div>';
      }).join('');
    },

    // Open "Order Messages" manager dialog (shared by orders and work-orders pages)
    openMsgManager: function () {
      var UI = SE.ui;
      var PLACEMENTS = [
        { id: 'cart-top',    label: 'Top of cart',              forOrder: false },
        { id: 'cart-bottom', label: 'Bottom of cart',           forOrder: false },
        { id: 'order-top',   label: 'Top of order summary',     forOrder: true  },
        { id: 'order-bottom',label: 'Bottom of order summary',  forOrder: true  },
      ];
      var PL_IDS = PLACEMENTS.map(function (p) { return p.id; });
      var sups = (SE.data.suppliers || []).filter(function (s) { return s.active !== false; }).map(function (s) { return s.name; });

      function plLabel(id) {
        var p = PLACEMENTS.filter(function (p) { return p.id === id; })[0];
        return p ? p.label : (id || '—');
      }
      function scopeLabel(a) {
        if (a.vendorName === '__transfers__') return 'Branch transfers';
        if (a.showOnOrders && a.vendorName) return a.vendorName;
        return 'All orders';
      }

      var msgs = cms.getArticles('published').filter(function (a) {
        return PL_IDS.indexOf(a.placement) >= 0 && (a.orderMsg || (a.showOnOrders && a.vendorName));
      });

      var SCOPE_OPT = 'display:flex;align-items:center;gap:8px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;cursor:pointer;font-size:14px;color:var(--ink);';

      function buildRow(a) {
        var sl = scopeLabel(a);
        var scopeChip = sl !== 'All orders' ? ' ' + SE.chip(sl, 'neutral') : '';
        return '<div style="display:flex;align-items:flex-start;gap:12px;padding:12px 20px;border-bottom:1px solid var(--line);">' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:5px;">' +
              SE.chip(plLabel(a.placement), 'info') +
              scopeChip +
              '<span style="font-size:13px;font-weight:600;color:var(--ink);">' + esc(a.title) + '</span>' +
            '</div>' +
            (a.body ? '<div style="font-size:12px;color:var(--muted);line-height:1.5;margin-bottom:2px;">' + esc(a.body.slice(0, 100) + (a.body.length > 100 ? '…' : '')) + '</div>' : '') +
            (a.postedDate ? '<div style="font-size:11px;color:var(--muted);opacity:.7;">' + esc(a.postedDate) + '</div>' : '') +
          '</div>' +
          '<button data-oh-del="' + esc(a.id) + '" class="btn btn-danger" style="height:32px;padding:0 12px;font-size:12px;border-radius:8px;flex-shrink:0;">Remove</button>' +
        '</div>';
      }

      var listHtml = msgs.length
        ? msgs.map(buildRow).join('')
        : '<div style="font-size:13px;color:var(--muted);text-align:center;padding:28px 0;">No order messages yet.</div>';

      var supOpts = sups.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join('');

      var dlg = UI.dialog({
        title: 'Order Messages',
        wide: true,
        body: '<div style="max-height:520px;overflow-y:auto;margin:-16px;">' +

          '<div style="padding:20px;border-bottom:1px solid var(--line);">' +
            '<div style="font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);margin-bottom:16px;">Add new message</div>' +
            '<div style="display:grid;gap:14px;">' +

              '<div class="form-row"><label for="oh-msg-title">Message title</label>' +
                '<div class="control"><input id="oh-msg-title" type="text" placeholder="e.g. New inspection requirement for JLG 1930ES"></div></div>' +

              '<div class="form-row"><label for="oh-msg-body">Message content</label>' +
                '<div class="control area"><textarea id="oh-msg-body" rows="3" placeholder="Describe the message shown to users when placing or reviewing orders…"></textarea></div></div>' +

              '<div class="form-row"><label for="oh-msg-placement">Placement</label>' +
                '<div class="control"><select id="oh-msg-placement" style="-webkit-appearance:none;appearance:none;">' +
                  PLACEMENTS.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.label) + '</option>'; }).join('') +
                '</select>' + SE.icon('angle-small-down') + '</div></div>' +

              '<div id="oh-applies-wrap" hidden>' +
                '<div class="form-row"><span style="font-size:12px;font-weight:500;color:var(--muted);">Applies to</span>' +
                '<div style="display:flex;flex-direction:column;gap:6px;">' +
                  '<label style="' + SCOPE_OPT + '"><input type="radio" name="oh-scope" value="all" checked style="accent-color:var(--ink);width:14px;height:14px;cursor:pointer;"> All orders</label>' +
                  '<label style="' + SCOPE_OPT + '"><input type="radio" name="oh-scope" value="supplier" style="accent-color:var(--ink);width:14px;height:14px;cursor:pointer;"> Specific supplier</label>' +
                  '<label style="' + SCOPE_OPT + '"><input type="radio" name="oh-scope" value="transfer" style="accent-color:var(--ink);width:14px;height:14px;cursor:pointer;"> Branch transfers only</label>' +
                '</div></div>' +
                '<div id="oh-vendor-wrap" hidden style="margin-top:8px;">' +
                  '<div class="form-row"><label for="oh-msg-vendor">Supplier</label>' +
                    '<div class="control"><select id="oh-msg-vendor" style="-webkit-appearance:none;appearance:none;"><option value="">Select supplier…</option>' + supOpts + '</select>' + SE.icon('angle-small-down') + '</div></div>' +
                '</div>' +
              '</div>' +

              '<button type="button" data-oh-add class="btn btn-primary" style="width:100%;">Add message</button>' +

            '</div>' +
          '</div>' +

          '<div>' +
            '<div style="padding:12px 20px 6px;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--link);">Active messages (' + msgs.length + ')</div>' +
            listHtml +
          '</div>' +

        '</div>',
        foot: '<button type="button" class="btn btn-secondary" data-dlg-close>Done</button>',
      });

      // Show/hide Applies To section based on placement
      dlg.el.addEventListener('change', function (e) {
        var placEl = dlg.el.querySelector('#oh-msg-placement');
        var appliesWrap = dlg.el.querySelector('#oh-applies-wrap');
        var vendorWrap  = dlg.el.querySelector('#oh-vendor-wrap');
        if (e.target === placEl) {
          var chosen = PLACEMENTS.filter(function (p) { return p.id === placEl.value; })[0];
          appliesWrap.hidden = !(chosen && chosen.forOrder);
          if (appliesWrap.hidden) {
            var r = appliesWrap.querySelector('input[value="all"]');
            if (r) { r.checked = true; }
          }
        }
        if (e.target.name === 'oh-scope') {
          vendorWrap.hidden = e.target.value !== 'supplier';
        }
      });

      dlg.el.addEventListener('click', function (e) {
        var del = e.target.closest('[data-oh-del]');
        if (del) {
          cms.deleteArticle(del.dataset.ohDel);
          dlg.close();
          cms.openMsgManager();
          return;
        }
        if (e.target.closest('[data-oh-add]')) {
          var titleEl = dlg.el.querySelector('#oh-msg-title');
          var bodyEl  = dlg.el.querySelector('#oh-msg-body');
          var placEl  = dlg.el.querySelector('#oh-msg-placement');
          var scopeEl = dlg.el.querySelector('input[name="oh-scope"]:checked');
          var vendorEl = dlg.el.querySelector('#oh-msg-vendor');
          var t  = titleEl ? titleEl.value.trim() : '';
          var b  = bodyEl  ? bodyEl.value.trim()  : '';
          var pl = placEl  ? placEl.value : 'cart-top';
          var scope = scopeEl ? scopeEl.value : 'all';
          var vendor = (vendorEl && !vendorEl.closest('#oh-vendor-wrap[hidden]')) ? vendorEl.value.trim() : '';
          if (!t || !b) { SE.toast('Title and content are required', 'cross-small'); return; }
          if (scope === 'supplier' && !vendor) { SE.toast('Select a supplier', 'cross-small'); return; }
          var article = {
            id: 'oh-msg-' + Date.now(),
            type: 'notice', subtype: 'Administrative', status: 'published', postAs: 'news',
            title: t, body: b, placement: pl,
            poster: SE.data.user.name || '', postedDate: new Date().toISOString().slice(0, 10), expiryDate: '',
            language: 'en', tags: [], attachments: [], locations: ['all'],
            banner: false, bannerDismissible: true, bannerText: '', priority: 'low',
          };
          if (scope === 'supplier') {
            article.orderMsg = false; article.showOnOrders = true; article.vendorName = vendor;
          } else if (scope === 'transfer') {
            article.orderMsg = true; article.showOnOrders = false; article.vendorName = '__transfers__';
          } else {
            article.orderMsg = true; article.showOnOrders = false; article.vendorName = '';
          }
          cms.saveArticle(article);
          dlg.close();
          cms.openMsgManager();
        }
      });
    },

    // Fleet messages scoped to specific suppliers — same style as orderMessages
    supplierMessages: function (vendors) {
      if (!vendors || !vendors.length) return '';
      var msgs = cms.getArticles('published').filter(function (a) {
        return a.showOnOrders && a.vendorName && vendors.indexOf(a.vendorName) >= 0;
      });
      if (!msgs.length) return '';
      return msgs.map(function (a) {
        return '<div style="background:#EFF4FB;border-radius:9px;padding:11px 14px;margin-bottom:10px;border-left:3px solid #111318;">' +
          '<div style="font-size:11px;font-weight:700;color:#111318;text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px;">' +
            esc(a.vendorName) + ' orders' +
            (a.postedDate ? '<span style="font-weight:400;color:#9CA3AF;margin-left:8px;text-transform:none;">' + esc(a.postedDate) + '</span>' : '') +
          '</div>' +
          '<div style="font-size:13px;font-weight:600;color:#111318;margin-bottom:2px;">' + esc(a.title) + '</div>' +
          (a.body ? '<div style="font-size:12px;color:#5A5F6E;line-height:1.55;">' + esc(a.body) + '</div>' : '') +
        '</div>';
      }).join('');
    },
  };
})();
