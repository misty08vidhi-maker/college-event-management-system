const DEFAULT_WEBHOOK_URL = "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";
const STORAGE_KEYS = {
  events: "cem_events_v1",
  students: "cem_students_v1",
  webhookUrl: "cem_webhook_url_v1"
};

let state = {
  events: loadJson(STORAGE_KEYS.events, []),
  students: loadJson(STORAGE_KEYS.students, []),
  webhookUrl: localStorage.getItem(STORAGE_KEYS.webhookUrl) || DEFAULT_WEBHOOK_URL
};

const els = {
  tabs: document.querySelectorAll(".tab"),
  views: document.querySelectorAll(".view"),
  toast: document.getElementById("toast"),
  eventSearch: document.getElementById("eventSearch"),
  newEventBtn: document.getElementById("newEventBtn"),
  eventGrid: document.getElementById("eventGrid"),
  eventEmpty: document.getElementById("eventEmpty"),
  regForm: document.getElementById("regForm"),
  regEvent: document.getElementById("regEvent"),
  regHint: document.getElementById("regHint"),
  studentSearch: document.getElementById("studentSearch"),
  studentFilter: document.getElementById("studentFilter"),
  exportBtn: document.getElementById("exportBtn"),
  studentBody: document.getElementById("studentBody"),
  studentEmpty: document.getElementById("studentEmpty"),
  eventDialog: document.getElementById("eventDialog"),
  eventForm: document.getElementById("eventForm"),
  eventDialogTitle: document.getElementById("eventDialogTitle"),
  cancelEvent: document.getElementById("cancelEvent"),
  saveEvent: document.getElementById("saveEvent"),
  settingsBtn: document.getElementById("settingsBtn"),
  settingsDialog: document.getElementById("settingsDialog"),
  settingsForm: document.getElementById("settingsForm"),
  webhookUrl: document.getElementById("webhookUrl"),
  clearData: document.getElementById("clearData"),
  closeSettings: document.getElementById("closeSettings")
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(state.events));
  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(state.students));
  localStorage.setItem(STORAGE_KEYS.webhookUrl, state.webhookUrl);
}

let toastTimer;
function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.toggle("error", isError);
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3200);
}

function isPastEvent(dateStr) {
  if (!dateStr) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr < today;
}

function switchView(viewName) {
  els.tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === viewName));
  els.views.forEach((view) => view.classList.toggle("active", view.id === viewName));
  if (viewName === "register") syncEventSelects();
  if (viewName === "students") renderStudents();
}

function syncEventSelects() {
  const names = [...new Set(state.events.map((e) => e.name).filter(Boolean))];
  const currentReg = els.regEvent.value;
  const currentFilter = els.studentFilter.value;

  els.regEvent.innerHTML = "";
  if (names.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Add an event first";
    els.regEvent.appendChild(opt);
    els.regHint.textContent = "No events available yet. Create one in the Events tab.";
  } else {
    names.forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      els.regEvent.appendChild(opt);
    });
    if (names.includes(currentReg)) els.regEvent.value = currentReg;
    els.regHint.textContent = "";
  }

  els.studentFilter.innerHTML = '<option value="">All events</option>';
  names.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    els.studentFilter.appendChild(opt);
  });
  if (names.includes(currentFilter)) els.studentFilter.value = currentFilter;
}

function renderEvents() {
  const q = els.eventSearch.value.trim().toLowerCase();
  const filtered = state.events.filter((ev) =>
    `${ev.name} ${ev.venue} ${ev.description}`.toLowerCase().includes(q)
  );

  els.eventGrid.innerHTML = "";
  els.eventEmpty.style.display = filtered.length === 0 ? "block" : "none";

  filtered.forEach((ev) => {
    const past = isPastEvent(ev.date);
    const count = state.students.filter((s) => s.selectedEvent === ev.name).length;

    const card = document.createElement("article");
    card.className = "card event";

    const title = document.createElement("h3");
    title.textContent = ev.name;

    const dateP = document.createElement("p");
    dateP.className = "meta";
    dateP.textContent = `Date: ${ev.date || "TBD"}`;

    const venueP = document.createElement("p");
    venueP.className = "meta";
    venueP.textContent = `Venue: ${ev.venue || "TBD"}`;

    const descP = document.createElement("p");
    descP.className = "meta";
    descP.textContent = ev.description || "";

    const badge = document.createElement("span");
    badge.className = past ? "badge past" : "badge";
    badge.textContent = past ? "Completed" : `${count} registered`;

    const actions = document.createElement("div");
    actions.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openEventDialog(ev));

    actions.appendChild(editBtn);
    card.append(title, dateP, venueP, descP, badge, actions);
    els.eventGrid.appendChild(card);
  });

  syncEventSelects();
}

function renderStudents() {
  const q = els.studentSearch.value.trim().toLowerCase();
  const eventFilter = els.studentFilter.value;

  const filtered = state.students.filter((s) => {
    const matchesEvent = !eventFilter || s.selectedEvent === eventFilter;
    const matchesQuery =
      !q ||
      `${s.studentName} ${s.studentEmail} ${s.collegeName} ${s.selectedEvent}`
        .toLowerCase()
        .includes(q);
    return matchesEvent && matchesQuery;
  });

  els.studentBody.innerHTML = "";
  els.studentEmpty.style.display = filtered.length === 0 ? "block" : "none";

  filtered.forEach((s) => {
    const tr = document.createElement("tr");
    [s.studentName, s.studentEmail, s.collegeName, s.selectedEvent, s.registeredAt].forEach((val) => {
      const td = document.createElement("td");
      td.textContent = val || "";
      tr.appendChild(td);
    });
    els.studentBody.appendChild(tr);
  });
}

async function postToWebhook(payload) {
  const url = state.webhookUrl.trim();
  if (!url) throw new Error("Webhook URL is not configured in Settings.");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(text || `Webhook returned HTTP ${res.status}`);
  }
  return text;
}

function openEventDialog(existing = null) {
  els.eventForm.reset();
  els.eventForm.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));

  if (existing) {
    els.eventDialogTitle.textContent = "Edit event";
    els.eventForm.localId.value = existing.localId;
    els.eventForm.name.value = existing.name;
    els.eventForm.date.value = existing.date;
    els.eventForm.venue.value = existing.venue;
    els.eventForm.description.value = existing.description;
    els.eventForm.dbId.value = existing.dbId || "";
  } else {
    els.eventDialogTitle.textContent = "New event";
    els.eventForm.localId.value = "";
  }

  els.eventDialog.showModal();
}

function validateForm(form) {
  let valid = true;
  form.querySelectorAll("[required]").forEach((input) => {
    const ok = Boolean(input.value.trim());
    input.classList.toggle("invalid", !ok);
    if (!ok) valid = false;
  });
  return valid;
}

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchView(tab.dataset.view));
});

els.eventSearch.addEventListener("input", renderEvents);
els.studentSearch.addEventListener("input", renderStudents);
els.studentFilter.addEventListener("change", renderStudents);

els.newEventBtn.addEventListener("click", () => openEventDialog(null));
els.cancelEvent.addEventListener("click", () => els.eventDialog.close());

els.eventForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateForm(els.eventForm)) {
    showToast("Please fill in all required event fields.", true);
    return;
  }

  const localId = els.eventForm.localId.value || crypto.randomUUID();
  const dbIdRaw = els.eventForm.dbId.value.trim();
  const isUpdate = Boolean(els.eventForm.localId.value);

  const eventRecord = {
    localId,
    dbId: dbIdRaw ? Number(dbIdRaw) || dbIdRaw : "",
    name: els.eventForm.name.value.trim(),
    date: els.eventForm.date.value,
    venue: els.eventForm.venue.value.trim(),
    description: els.eventForm.description.value.trim()
  };

  els.saveEvent.disabled = true;
  try {
    const payload = isUpdate
      ? {
          action: "events",
          operation: "update",
          data: {
            id: eventRecord.dbId || eventRecord.localId,
            event_name: eventRecord.name,
            event_date: eventRecord.date,
            venue: eventRecord.venue
          }
        }
      : {
          action: "events",
          operation: "create",
          data: {
            event_name: eventRecord.name,
            event_data: eventRecord.date,
            event_venue: eventRecord.venue,
            event_description: eventRecord.description
          }
        };

    const reply = await postToWebhook(payload);

    if (isUpdate) {
      state.events = state.events.map((ev) => (ev.localId === localId ? eventRecord : ev));
    } else {
      state.events.push(eventRecord);
    }
    saveState();
    renderEvents();
    els.eventDialog.close();
    showToast(reply || (isUpdate ? "Event updated." : "Event created."));
  } catch (err) {
    showToast(`Webhook error: ${err.message}`, true);
  } finally {
    els.saveEvent.disabled = false;
  }
});

els.regForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!validateForm(els.regForm)) {
    showToast("Please complete all registration fields.", true);
    return;
  }

  const studentName = els.regForm.studentName.value.trim();
  const studentEmail = els.regForm.studentEmail.value.trim().toLowerCase();
  const collegeName = els.regForm.collegeName.value.trim();
  const selectedEvent = els.regForm.selectedEvent.value;

  const eventObj = state.events.find((ev) => ev.name === selectedEvent);
  if (eventObj && isPastEvent(eventObj.date)) {
    showToast("Cannot register for a completed event.", true);
    return;
  }

  const duplicate = state.students.some(
    (s) => s.studentEmail.toLowerCase() === studentEmail && s.selectedEvent === selectedEvent
  );
  if (duplicate) {
    showToast("Already registered for this event.", true);
    return;
  }

  const submitBtn = els.regForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const payload = {
      action: "registration",
      studentName,
      studentEmail,
      collegeName,
      selectedEvent
    };

    const reply = await postToWebhook(payload);
    state.students.push({
      studentName,
      studentEmail,
      collegeName,
      selectedEvent,
      registeredAt: new Date().toLocaleString()
    });
    saveState();
    els.regForm.reset();
    syncEventSelects();
    showToast(reply || "Student Registered");
  } catch (err) {
    showToast(`Registration failed: ${err.message}`, true);
  } finally {
    submitBtn.disabled = false;
  }
});

els.exportBtn.addEventListener("click", () => {
  if (state.students.length === 0) {
    showToast("No registrations to export.", true);
    return;
  }
  const headers = ["Name", "Email", "College", "Event", "Registered"];
  const rows = state.students.map((s) =>
    [s.studentName, s.studentEmail, s.collegeName, s.selectedEvent, s.registeredAt]
      .map((v) => `"${String(v || "").replace(/"/g, '""')}"`)
      .join(",")
  );
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "event-registrations.csv";
  a.click();
  URL.revokeObjectURL(url);
});

els.settingsBtn.addEventListener("click", () => {
  els.webhookUrl.value = state.webhookUrl;
  els.settingsDialog.showModal();
});

els.closeSettings.addEventListener("click", () => els.settingsDialog.close());

els.settingsForm.addEventListener("submit", (e) => {
  e.preventDefault();
  state.webhookUrl = els.webhookUrl.value.trim() || DEFAULT_WEBHOOK_URL;
  saveState();
  els.settingsDialog.close();
  showToast("Settings saved.");
});

els.clearData.addEventListener("click", () => {
  state.events = [];
  state.students = [];
  saveState();
  renderEvents();
  renderStudents();
  els.settingsDialog.close();
  showToast("Local data cleared.");
});

renderEvents();
renderStudents();
