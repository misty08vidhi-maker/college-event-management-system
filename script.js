// ---------- Data describing the workflow ----------
const API_URL = "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";
const NODES = [
  ["Webhook","Webhook","POST entry point. Responds via a Respond to Webhook node."],
  ["If","If","Checks body.action is not empty."],
  ["Respond to Webhook","Respond to Webhook","JSON {success:false, message:'please fill in all required fields.'}"],
  ["Switch1","Switch","Routes action = registration (output 0) or events (output 1)."],
  ["If1","If","Registration: studentName, studentEmail, collegeName, selectedEvent must be present."],
  ["Respond to Webhook2","Respond to Webhook","Text 'Invalid details'."],
  ["Get many rows","Supabase","Reads all rows of the student registration table."],
  ["If2","If","Checks whether a record with an id exists."],
  ["Respond to Webhook1","Respond to Webhook","Text 'already registered'."],
  ["Create a row","Supabase","Inserts the student (auto-map input data)."],
  ["Respond to Webhook3","Respond to Webhook","Text 'Student Registered'."],
  ["Switch","Switch","Event actions: create, update, get, getAll (getAll is not connected)."],
  ["If5","If","action = create."],
  ["Respond to Webhook6","Respond to Webhook","Text 'invalid'."],
  ["If3","If","Create: event_name, event_data, event_venue, event_description present."],
  ["Create a row1","Supabase","Inserts a row into Events table."],
  ["Respond to Webhook5","Respond to Webhook","Text 'Success'."],
  ["Respond to Webhook4","Respond to Webhook","Text 'Invalid Details'."],
  ["If4","If","action = update."],
  ["Respond to Webhook9","Respond to Webhook","Text 'invalid data'."],
  ["If7","If","Update: id, event_name, event_date, venue present."],
  ["Update a row","Supabase","Updates a row in Events table."],
  ["Respond to Webhook7","Respond to Webhook","Text 'event updated successfully'."],
  ["Respond to Webhook8","Respond to Webhook","Text 'invalid data'."],
  ["If6","If","action = get."],
  ["Respond to Webhook12","Respond to Webhook","Text 'invalid data'."],
  ["If8","If","Get: id, event_name, event_date, venue present."],
  ["Get a row","Supabase","Reads one row from Events table."],
  ["Respond to Webhook10","Respond to Webhook","Responds with the default output (row data)."],
  ["Respond to Webhook11","Respond to Webhook","Text 'invalid data'."]
];

const ISSUES = [
  ["high","Conflicting action field","Switch1 expects body.action = registration/events, but Switch then expects the same body.action = create/update/get. An events request can never reach the second Switch with a matching value. Use a second field (for example body.operation) for the Switch."],
  ["high","Table name mismatch","Get many rows reads 'student registration' but Create a row writes 'student registeration'. One of them is misspelled."],
  ["high","Duplicate check does not compare the student","Get many rows returns every row, and If2 only checks an id exists. Any existing row triggers 'already registered'. Filter by studentEmail and selectedEvent. Also, Create a row can run 0 times when the table is empty because Get many rows returns no items."],
  ["high","If2 expression is not evaluated","If2 uses {{$json.id}} without the leading '=', so it is treated as literal text and is always non-empty."],
  ["warn","getAll branch is unconnected","Switch output 3 (getAll) leads nowhere, so the request gets no response."],
  ["warn","Inconsistent field names","Create uses event_data/event_venue, update/get use event_date/venue. Confirm the Events table columns."],
  ["warn","Get/Update validation is too strict","Fetching an event should only need an id. If8 also requires name, date and venue."],
  ["warn","Create/Update do not map columns","Create a row1 and Update a row have no fields configured, so they may insert or update nothing."],
  ["low","Never tested end-to-end","Only the empty-payload path has been run (it ended at Switch1)."]
];

// ---------- Tabs ----------
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => x.classList.toggle('active', x === t));
  panels.forEach(p => p.classList.toggle('active', p.id === t.dataset.target));
}));

// ---------- Flow branch highlight ----------
document.querySelectorAll('.chip').forEach(chip => chip.addEventListener('click', () => {
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === chip));
  const b = chip.dataset.branch;
  const regLane = document.querySelector('.lane[data-lane="reg"]');
  const evLane = document.querySelector('.lane[data-lane="events"]');
  const subs = document.querySelectorAll('.sub');
  [regLane, evLane, ...subs].forEach(e => e.classList.remove('dim'));
  if (b === 'all') return;
  if (b === 'reg') { evLane.classList.add('dim'); return; }
  regLane.classList.add('dim');
  subs.forEach(s => { if (s.dataset.lane !== b) s.classList.add('dim'); });
}));

// ---------- Node table ----------
const tbody = document.querySelector('#nodeTable tbody');
function renderNodes(filter = '') {
  const q = filter.toLowerCase();
  tbody.innerHTML = '';
  NODES.filter(n => n.join(' ').toLowerCase().includes(q)).forEach(n => {
    const tr = document.createElement('tr');
    n.forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
    tbody.appendChild(tr);
  });
}
renderNodes();
document.getElementById('nodeSearch').addEventListener('input', e => renderNodes(e.target.value));

// ---------- Issues ----------
const issueList = document.getElementById('issueList');
ISSUES.forEach(([sev, title, text]) => {
  const li = document.createElement('li');
  li.className = sev;
  const s = document.createElement('span'); s.className = 'sev'; s.textContent = sev === 'high' ? 'High' : sev === 'warn' ? 'Medium' : 'Info';
  const b = document.createElement('strong'); b.textContent = title + ': ';
  li.append(s, b, document.createTextNode(text));
  issueList.appendChild(li);
});

// ---------- Request builder ----------
const FIELDS = {
  registration: ['studentName','studentEmail','collegeName','selectedEvent'],
  create: ['event_name','event_data','event_venue','event_description'],
  update: ['id','event_name','event_date','venue'],
  get: ['id','event_name','event_date','venue']
};
const rbAction = document.getElementById('rbAction');
const rbFields = document.getElementById('rbFields');
const rbOutput = document.getElementById('rbOutput').querySelector('code');
const rbUrl = document.getElementById('rbUrl');

function renderFields() {
  rbFields.innerHTML = '';
  FIELDS[rbAction.value].forEach(f => {
    const l = document.createElement('label'); l.textContent = f;
    const i = document.createElement('input'); i.type = 'text'; i.dataset.field = f;
    l.appendChild(i); rbFields.appendChild(l);
  });
}
function buildPayload() {
  const a = rbAction.value;
  const vals = {};
  rbFields.querySelectorAll('input').forEach(i => vals[i.dataset.field] = i.value);
  if (a === 'registration') return { action: 'registration', ...vals };
  return { action: a, data: vals };   // matches the field the workflow reads
}
function show() { rbOutput.textContent = JSON.stringify(buildPayload(), null, 2); }
rbAction.addEventListener('change', () => { renderFields(); show(); });
document.getElementById('rbBuild').addEventListener('click', show);
document.getElementById('rbCopy').addEventListener('click', async () => {
  const cmd = `curl -X POST '${rbUrl.value}' -H 'Content-Type: application/json' -d '${JSON.stringify(buildPayload())}'`;
  try { await navigator.clipboard.writeText(cmd); rbOutput.textContent = 'cURL copied:\n' + cmd; }
  catch { rbOutput.textContent = cmd; }
});
document.getElementById('rbSend').addEventListener('click', async () => {
  rbOutput.textContent = 'Sending...';
  try {
    const r = await fetch(rbUrl.value, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildPayload()) });
    rbOutput.textContent = `HTTP ${r.status}\n\n` + await r.text();
  } catch (e) { rbOutput.textContent = 'Request failed (network or CORS): ' + e.message; }
});
renderFields();
