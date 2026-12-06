/* Renders a form + table for a store. All text goes through textContent (no innerHTML). */
(function () {
  function h(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u) ? u : ''; }

  window.mountCrud = function (cfg) {
    var store = cfg.store, schema = cfg.schema, cols = cfg.columns, root = cfg.root;
    var editing = null, q = '', sortKey = cols[0].key, sortDir = 1, page = 0, per = cfg.pageSize || 8;
    root.textContent = '';

    var status = h('p', { 'class': 'crud-status', role: 'status', 'aria-live': 'polite' });
    var form = h('form', { 'class': 'crud-form', novalidate: '' });
    var title = h('h3', null, 'Add ' + cfg.noun);
    form.appendChild(title);
    var inputs = {};
    Object.keys(schema).forEach(function (f) {
      var s = schema[f], wrap = h('label', { 'class': 'field' });
      wrap.appendChild(h('span', null, s.label + (s.required ? ' *' : '')));
      var inp;
      if (s.type === 'select') { inp = h('select', { name: f }); s.options.forEach(function (o) { inp.appendChild(h('option', { value: o }, o)); }); }
      else if (s.type === 'textarea') inp = h('textarea', { name: f, rows: '3', maxlength: String(s.max || 500) });
      else {
        inp = h('input', { name: f, type: s.type === 'number' ? 'number' : s.type === 'email' ? 'email' : s.type === 'url' ? 'url' : 'text', autocomplete: 'off' });
        if (s.type === 'number') { if (s.min != null) inp.setAttribute('min', s.min); if (s.max != null) inp.setAttribute('max', s.max); inp.setAttribute('step', s.integer ? '1' : 'any'); inp.setAttribute('inputmode', 'decimal'); }
        else inp.setAttribute('maxlength', String(s.max || 100));
      }
      inp.setAttribute('aria-describedby', 'err-' + f);
      var err = h('small', { 'class': 'err', id: 'err-' + f });
      wrap.appendChild(inp); wrap.appendChild(err); form.appendChild(wrap); inputs[f] = { inp: inp, err: err };
    });
    var actions = h('div', { 'class': 'actions' });
    var submit = h('button', { type: 'submit', 'class': 'btn primary' }, 'Add ' + cfg.noun);
    var cancel = h('button', { type: 'button', 'class': 'btn', hidden: '' }, 'Cancel');
    actions.appendChild(submit); actions.appendChild(cancel); form.appendChild(actions);

    var search = h('input', { type: 'search', placeholder: 'Search…', 'aria-label': 'Search', 'class': 'crud-search', maxlength: '60' });
    var tableWrap = h('div', { 'class': 'table-wrap' });
    var pager = h('div', { 'class': 'pager' });
    var list = h('div', { 'class': 'crud-list' });
    list.appendChild(search); list.appendChild(tableWrap); list.appendChild(pager);
    root.appendChild(status); root.appendChild(form); root.appendChild(list);

    function say(msg, bad) { status.textContent = msg; status.className = 'crud-status' + (bad ? ' bad' : ''); }
    function clearErrors() { Object.keys(inputs).forEach(function (f) { inputs[f].err.textContent = ''; inputs[f].inp.removeAttribute('aria-invalid'); }); }
    function resetForm() { editing = null; form.reset(); clearErrors(); title.textContent = 'Add ' + cfg.noun; submit.textContent = 'Add ' + cfg.noun; cancel.hidden = true; }

    form.addEventListener('submit', function (e) {
      e.preventDefault(); clearErrors();
      var data = {}; Object.keys(inputs).forEach(function (f) { data[f] = inputs[f].inp.value; });
      var r = editing ? store.update(editing, data) : store.add(data);
      if (!r.ok) {
        Object.keys(r.errors).forEach(function (f) {
          if (inputs[f]) { inputs[f].err.textContent = schema[f].label + ' ' + r.errors[f]; inputs[f].inp.setAttribute('aria-invalid', 'true'); }
        });
        var first = Object.keys(r.errors).filter(function (f) { return inputs[f]; })[0];
        say(r.errors._ || 'Please fix the highlighted fields.', true); if (first) inputs[first].inp.focus(); return;
      }
      say((editing ? 'Updated ' : 'Added ') + cfg.noun + '.' + (r.saved === false ? ' (Could not save to browser storage: changes last until reload.)' : ''));
      resetForm(); render(); if (cfg.onChange) cfg.onChange();
    });
    cancel.addEventListener('click', function () { resetForm(); say('Edit cancelled.'); });
    search.addEventListener('input', function () { q = search.value.toLowerCase(); page = 0; render(); });

    function render() {
      var rows = store.list().filter(function (r) { return !q || cols.some(function (c) { return String(r[c.key]).toLowerCase().indexOf(q) >= 0; }); });
      rows.sort(function (a, b) { var x = a[sortKey], y = b[sortKey]; return (x > y ? 1 : x < y ? -1 : 0) * sortDir; });
      var pages = Math.max(1, Math.ceil(rows.length / per)); if (page >= pages) page = pages - 1;
      var slice = rows.slice(page * per, page * per + per);
      tableWrap.textContent = '';
      var t = h('table'); t.appendChild(h('caption', { 'class': 'sr' }, cfg.noun + ' list'));
      var thead = h('thead'), trh = h('tr');
      cols.forEach(function (c) {
        var th = h('th', { scope: 'col', 'aria-sort': c.key === sortKey ? (sortDir > 0 ? 'ascending' : 'descending') : 'none' });
        var b = h('button', { type: 'button', 'class': 'sort' }, c.label + (c.key === sortKey ? (sortDir > 0 ? ' ▲' : ' ▼') : ''));
        b.addEventListener('click', function () { if (sortKey === c.key) sortDir = -sortDir; else { sortKey = c.key; sortDir = 1; } render(); });
        th.appendChild(b); trh.appendChild(th);
      });
      trh.appendChild(h('th', { scope: 'col' }, 'Actions')); thead.appendChild(trh); t.appendChild(thead);
      var tb = h('tbody');
      if (!slice.length) { var er = h('tr'), td = h('td', { colspan: String(cols.length + 1), 'class': 'empty' }, rows.length ? 'Nothing on this page.' : 'No ' + cfg.noun + 's yet. Add one above.'); er.appendChild(td); tb.appendChild(er); }
      slice.forEach(function (r) {
        var tr = h('tr');
        cols.forEach(function (c) {
          var td = h('td', { 'data-label': c.label }); var v = r[c.key];
          if (c.render === 'badge') td.appendChild(h('span', { 'class': 'badge b-' + String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-') }, v));
          else if (c.render === 'money') td.textContent = (cfg.currency || '$') + Number(v).toFixed(2);
          else if (c.render === 'link') { var u = safeUrl(String(v)); if (u) { var a = h('a', { href: u, rel: 'noopener noreferrer', target: '_blank' }, v); td.appendChild(a); } else td.textContent = v; }
          else td.textContent = v;
          tr.appendChild(td);
        });
        var act = h('td', { 'data-label': 'Actions', 'class': 'row-actions' });
        var eb = h('button', { type: 'button', 'class': 'btn small' }, 'Edit'); eb.setAttribute('aria-label', 'Edit ' + (r[cols[0].key]));
        var db = h('button', { type: 'button', 'class': 'btn small danger' }, 'Delete'); db.setAttribute('aria-label', 'Delete ' + (r[cols[0].key]));
        eb.addEventListener('click', function () {
          editing = r.id; Object.keys(inputs).forEach(function (f) { inputs[f].inp.value = r[f] == null ? '' : r[f]; });
          clearErrors(); title.textContent = 'Edit ' + cfg.noun; submit.textContent = 'Save changes'; cancel.hidden = false; inputs[Object.keys(inputs)[0]].inp.focus(); form.scrollIntoView({ block: 'nearest' });
        });
        db.addEventListener('click', function () {
          if (db.dataset.sure !== '1') { db.dataset.sure = '1'; db.textContent = 'Sure?'; setTimeout(function () { db.dataset.sure = ''; db.textContent = 'Delete'; }, 3000); return; }
          store.remove(r.id); if (editing === r.id) resetForm(); say('Deleted ' + cfg.noun + '.'); render(); if (cfg.onChange) cfg.onChange();
        });
        act.appendChild(eb); act.appendChild(db); tr.appendChild(act); tb.appendChild(tr);
      });
      t.appendChild(tb); tableWrap.appendChild(t);
      pager.textContent = '';
      var prev = h('button', { type: 'button', 'class': 'btn small' }, 'Prev'), next = h('button', { type: 'button', 'class': 'btn small' }, 'Next');
      prev.disabled = page === 0; next.disabled = page >= pages - 1;
      prev.addEventListener('click', function () { page--; render(); }); next.addEventListener('click', function () { page++; render(); });
      pager.appendChild(prev); pager.appendChild(h('span', null, 'Page ' + (page + 1) + ' of ' + pages + ' · ' + rows.length + ' total')); pager.appendChild(next);
    }
    render();
    return { render: render, say: say };
  };
})();
