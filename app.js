(function () {
  var ROLES = ['Admin', 'Editor', 'Viewer'], STATUS = ['Active', 'Invited', 'Suspended'];
  var schema = {
    name: { label: 'Name', type: 'text', required: true, max: 60 },
    email: { label: 'Email', type: 'email', required: true, max: 100 },
    role: { label: 'Role', type: 'select', options: ROLES, required: true },
    status: { label: 'Status', type: 'select', options: STATUS, required: true },
    seats: { label: 'Seats', type: 'number', min: 0, max: 1000, integer: true }
  };
  var seed = [
    { name: 'Amina Berrada', email: 'amina@example.com', role: 'Admin', status: 'Active', seats: 4 },
    { name: 'Youssef Idrissi', email: 'youssef@example.com', role: 'Editor', status: 'Active', seats: 2 },
    { name: 'Lina Haddad', email: 'lina@example.com', role: 'Viewer', status: 'Invited', seats: 1 },
    { name: 'Omar Tazi', email: 'omar@example.com', role: 'Editor', status: 'Suspended', seats: 0 },
    { name: 'Sara Benali', email: 'sara@example.com', role: 'Viewer', status: 'Active', seats: 1 },
    { name: 'Karim Alaoui', email: 'karim@example.com', role: 'Admin', status: 'Active', seats: 6 },
    { name: 'Nadia Fassi', email: 'nadia@example.com', role: 'Editor', status: 'Invited', seats: 3 },
    { name: 'Hamza Chraibi', email: 'hamza@example.com', role: 'Viewer', status: 'Active', seats: 1 },
    { name: 'Salma Ouazzani', email: 'salma@example.com', role: 'Viewer', status: 'Active', seats: 2 }
  ];
  var store = createStore({ key: 'admin-crud-template-v1', schema: schema, seed: seed });
  function stats() {
    var rows = store.list(), box = document.getElementById('stats'); box.textContent = '';
    [['Members', rows.length], ['Active', rows.filter(function (r) { return r.status === 'Active'; }).length], ['Admins', rows.filter(function (r) { return r.role === 'Admin'; }).length], ['Seats', rows.reduce(function (s, r) { return s + (r.seats || 0); }, 0)]].forEach(function (x) {
      var d = document.createElement('div'); d.className = 'stat'; var b = document.createElement('b'); b.textContent = x[1]; var l = document.createElement('span'); l.textContent = x[0]; d.appendChild(b); d.appendChild(l); box.appendChild(d);
    });
  }
  var ui = mountCrud({ store: store, schema: schema, noun: 'member', root: document.getElementById('crud'), pageSize: 6, onChange: stats,
    columns: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'role', label: 'Role' }, { key: 'status', label: 'Status', render: 'badge' }, { key: 'seats', label: 'Seats' }] });
  stats();
  function cell(v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; } // blocks spreadsheet formula injection
  document.getElementById('csv').addEventListener('click', function () {
    var rows = store.list(), keys = Object.keys(schema);
    var csv = [keys.join(',')].concat(rows.map(function (r) { return keys.map(function (k) { return cell(r[k]); }).join(','); })).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'members.csv'; document.body.appendChild(a); a.click(); a.remove(); ui.say('Exported ' + rows.length + ' rows.');
  });
  document.getElementById('reset').addEventListener('click', function () { store.reset(); ui.render(); stats(); ui.say('Demo data restored.'); });
})();
