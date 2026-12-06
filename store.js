/* Generic validated CRUD store backed by localStorage (or any {getItem,setItem}).
   Client-side only: data lives in this browser. There is no authentication. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.createStore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function createStore(opts) {
    var key = opts.key, schema = opts.schema, seed = opts.seed || [], maxItems = opts.maxItems || 500;
    var storage = opts.storage || (function () { try { return window.localStorage; } catch (e) { return null; } })();
    var items = [];

    function clean(field, spec, raw) {
      var v = raw == null ? '' : raw;
      if (spec.type === 'number') {
        if (v === '' || v === null) return { value: null };
        var n = Number(v);
        if (!isFinite(n)) return { error: 'must be a number' };
        if (spec.integer && Math.floor(n) !== n) return { error: 'must be a whole number' };
        if (spec.min != null && n < spec.min) return { error: 'must be at least ' + spec.min };
        if (spec.max != null && n > spec.max) return { error: 'must be at most ' + spec.max };
        return { value: n };
      }
      v = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
      if (spec.type === 'select') { if (v !== '' && spec.options.indexOf(v) < 0) return { error: 'is not an allowed choice' }; }
      if (spec.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { error: 'must be a valid email' };
      if (spec.type === 'url' && v && !/^https?:\/\/[^\s<>"']+$/i.test(v)) return { error: 'must be an http(s) link' };
      if (spec.max != null && v.length > spec.max) return { error: 'is too long (max ' + spec.max + ')' };
      return { value: v };
    }

    function validate(input) {
      var out = {}, errors = {};
      Object.keys(schema).forEach(function (f) {
        var spec = schema[f], r = clean(f, spec, input ? input[f] : '');
        if (r.error) { errors[f] = r.error; return; }
        if (spec.required && (r.value === '' || r.value === null)) { errors[f] = 'is required'; return; }
        out[f] = r.value === null && spec.type !== 'number' ? '' : r.value;
      });
      return { ok: Object.keys(errors).length === 0, value: out, errors: errors };
    }

    function save() {
      if (!storage) return false;
      try { storage.setItem(key, JSON.stringify(items)); return true; } catch (e) { return false; }
    }
    function load() {
      var raw = null;
      try { raw = storage && storage.getItem(key); } catch (e) { raw = null; }
      var data = null;
      if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
      if (!Array.isArray(data)) { items = seed.map(function (s, i) { return Object.assign({ id: 's' + (i + 1) }, validate(s).value); }); save(); return; }
      items = [];
      data.slice(0, maxItems).forEach(function (d) {
        if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !/^[\w-]{1,40}$/.test(d.id)) return;
        var v = validate(d);
        if (v.ok) items.push(Object.assign({ id: d.id }, v.value));
      });
    }
    function newId() { return 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

    load();
    return {
      validate: validate,
      list: function () { return items.map(function (x) { return Object.assign({}, x); }); },
      get: function (id) { var f = items.filter(function (x) { return x.id === id; })[0]; return f ? Object.assign({}, f) : null; },
      add: function (input) {
        var v = validate(input); if (!v.ok) return v;
        if (items.length >= maxItems) return { ok: false, errors: { _: 'limit of ' + maxItems + ' items reached' } };
        var item = Object.assign({ id: newId() }, v.value); items.push(item); v.saved = save(); v.item = item; return v;
      },
      update: function (id, input) {
        var idx = items.findIndex(function (x) { return x.id === id; });
        if (idx < 0) return { ok: false, errors: { _: 'item not found' } };
        var v = validate(input); if (!v.ok) return v;
        items[idx] = Object.assign({ id: id }, v.value); v.saved = save(); v.item = items[idx]; return v;
      },
      remove: function (id) {
        var n = items.length; items = items.filter(function (x) { return x.id !== id; });
        if (items.length !== n) save(); return items.length !== n;
      },
      reset: function () { items = seed.map(function (s, i) { return Object.assign({ id: 's' + (i + 1) }, validate(s).value); }); save(); },
      persistent: function () { return !!storage; }
    };
  }
  return createStore;
});
