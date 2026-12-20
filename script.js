"use strict";

/* ===================================================================
   College Event Management – workflow documentation page
   Matches n8n workflow "My workflow" (7SlPKw4hFFNUtAnW)
   Routing:  body.action    -> "registration" | "events"
             body.operation -> "create" | "update" | "get" | "getAll"  (events only)
   =================================================================== */

// ---------- Data ----------
const N8N_WEBHOOK_URL = "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";

async function submitToN8n(payload) {
const NODES = [
  ["Webhook", "Webhook", "POST entry point. Responds via a Respond to Webhook node."],
  ["If", "If", "Checks body.action is not empty."],
  ["Respond to Webhook", "Respond to Webhook", "JSON {success:false, message:'please fill in all required fields.'}"],
  ["Switch1", "Switch", "Routes body.action: registration (output 0) or events (output 1)."],
  ["If1", "If", "Registration: studentName, studentEmail, collegeName, selectedEvent must be present."],
  ["Respond to Webhook2", "Respond to Webhook", "Text 'Invalid details'."],
  ["Get many rows", "Supabase", "Reads all rows of the student registration table."],
  ["If2", "If", "Checks whether a record with an id exists."],
  ["Respond to Webhook1", "Respond to Webhook", "Text 'already registered'."],
  ["Create a row", "Supabase", "Inserts the student (auto-map input data)."],
  ["Respond to Webhook3", "Respond to Webhook", "Text 'Student Registered'."],
  ["Switch", "Switch", "Routes body.operation: create, update, get, getAll (getAll is not connected)."],
  ["If5", "If", "operation = create."],
  ["Respond to Webhook6", "Respond to Webhook", "Text 'invalid'."],
  ["If3", "If", "Create: event_name, event_data, event_venue, event_description present."],
  ["Create a row1", "Supabase", "Inserts a row into Events table."],
  ["Respond to Webhook5", "Respond to Webhook", "Text 'Success'."],
  ["Respond to Webhook4", "Respond to Webhook", "Text 'Invalid Details'."],
  ["If4", "If", "operation = update."],
  ["Respond to Webhook9", "Respond to Webhook", "Text 'invalid data'."],
  ["If7", "If", "Update: id, event_name, event_date, venue present (loose type check)."],
  ["Update a row", "Supabase", "Updates a row in Events table."],
  ["Respond to Webhook7", "Respond to Webhook", "Text 'event updated successfully'."],
  ["Respond to Webhook8", "Respond to Webhook", "Text 'invalid data'."],
  ["If6", "If", "operation = get."],
  ["Respond to Webhook12", "Respond to Webhook", "Text 'invalid data'."],
  ["If8", "If", "Get: id, event_name, event_date, venue present (loose type check)."],
  ["Get a row", "Supabase", "Reads one row from Events table."],
  ["Respond to Webhook10", "Respond to Webhook", "Responds with the default output (row data)."],
  ["Respond to Webhook11", "Respond to Webhook", "Text 'invalid data'."]
];

const ISSUES = [
  ["done", "Fixed: conflicting routing field", "The event Switch and If4/If5/If6 now read body.operation, so body.action can be 'events' while operation is create/update/get. Saved as a draft: publish for it to take effect on the live URL."],
  ["done", "Fixed: numeric ids", "If7 and If8 use loose type validation so a numeric id (for example 1) no longer fails the check."],
  ["high", "Table name mismatch", "Get many rows reads 'student registration' but Create a row writes 'student registeration'. One of them is misspelled."],
  ["high", "Duplicate check does not compare the student", "Get many rows returns every row and If2 only checks that an id exists, so any existing row gives 'already registered'. Filter by studentEmail and selectedEvent. With an empty table, Get many rows returns no items and Create a row never runs."],
  ["high", "If2 expression is not evaluated", "If2 uses {{$json.id}} without the leading '=', so it is treated as literal text and is always non-empty."],
  ["warn", "getAll branch is unconnected", "Switch output 3 (getAll) leads nowhere, so that request gets no response."],
  ["warn", "Inconsistent field names", "Create uses event_data/event_venue, update/get use event_date/venue. Confirm the Events table columns."],
  ["warn", "Get validation is too strict", "Fetching an event should only need an id. If8 also requires name, date and venue."],
  ["warn", "Create/Update do not map columns", "Create a row1 and Update a row have no fields configured, so they may insert or update nothing."],
  ["low", "Only partly tested", "Only the update path was verified, and with simulated Supabase output. Create, get and registration are untested."]
];

const SEVERITY_LABEL = { done: "Fixed", high: "High", warn: "Medium", low: "Info" };

// Fields required per request type (mirrors the If nodes in the workflow)
const FIELDS = {
  registration: ["studentName", "studentEmail", "collegeName", "selectedEvent"],
  create: ["event_name", "event_data", "event_venue", "event_description"],
  update: ["id", "event_name", "event_date", "venue"],
  get: ["id", "event_name", "event_date", "venue"]
};

// ---------- Helpers ----------
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (key === "className") node.className = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else node[key] = value;
  });
  children.forEach((child) => node.append(child));
  return node;
}

function shellQuote(text) {
  return `'${String(text).replace(/'/g, `'\\''`)}'`;
}

// ---------- Tabs ----------
function initTabs() {
  const tabs = $$(".tab");
  const panels = $$(".panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.toggle("active", t === tab));
      panels.forEach((p) => p.classList.toggle("active", p.id === tab.dataset.target));
    });
  });
}

// ---------- Flow branch highlight ----------
function initFlow() {
  const chips = $$(".chip");
  const regLane = $('.lane[data-lane="reg"]');
  const eventsLane = $('.lane[data-lane="events"]');
  const subs = $$(".sub");

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.toggle("active", c === chip));
      const branch = chip.dataset.branch;

      [regLane, eventsLane, ...subs].forEach((node) => node && node.classList.remove("dim"));
      if (branch === "all") return;

      if (branch === "reg") {
        eventsLane?.classList.add("dim");
        return;
      }
      regLane?.classList.add("dim");
      subs.forEach((sub) => {
        if (sub.dataset.lane !== branch) sub.classList.add("dim");
      });
    });
  });
}

// ---------- Node table ----------
function initNodeTable() {
  const tbody = $("#nodeTable tbody");
  const search = $("#nodeSearch");

  function render(filter = "") {
    const query = filter.trim().toLowerCase();
    tbody.replaceChildren();
    NODES.filter((row) => row.join(" ").toLowerCase().includes(query)).forEach((row) => {
      const tr = el("tr");
      row.forEach((cell) => tr.append(el("td", { textContent: cell })));
      tbody.append(tr);
    });
    if (!tbody.children.length) {
      const td = el("td", { colSpan: 3, textContent: "No nodes match your search." });
      tbody.append(el("tr", {}, td));
    }
  }

  render();
  search.addEventListener("input", (event) => render(event.target.value));
}

// ---------- Issues ----------
function initIssues() {
  const list = $("#issueList");
  ISSUES.forEach(([severity, title, text]) => {
    const li = el("li", { className: severity });
    li.append(
      el("span", { className: "sev", textContent: SEVERITY_LABEL[severity] }),
      el("strong", { textContent: `${title}: ` }),
      document.createTextNode(text)
    );
    list.append(li);
  });
}

// ---------- Request builder ----------
function initRequestBuilder() {
  const select = $("#rbAction");
  const fieldsBox = $("#rbFields");
  const output = $("#rbOutput code");
  const urlInput = $("#rbUrl");

  function renderFields() {
    fieldsBox.replaceChildren();
    FIELDS[select.value].forEach((field) => {
      const id = `rb_${field}`;
      const input = el("input", { type: "text", id, name: field });
      input.dataset.field = field;
      fieldsBox.append(el("label", { htmlFor: id, textContent: field }), input);
    });
  }

  function collectValues() {
    const values = {};
    $$("input[data-field]", fieldsBox).forEach((input) => {
      values[input.dataset.field] = input.value.trim();
    });
    return values;
  }

  // Same shape the workflow reads: body.action, body.operation, body.data.*
  function buildPayload() {
    const type = select.value;
    const values = collectValues();
    if (type === "registration") return { action: "registration", ...values };
    return { action: "events", operation: type, data: values };
  }

  function missingFields() {
    return Object.entries(collectValues())
      .filter(([, value]) => value === "")
      .map(([key]) => key);
  }

  function showPayload() {
    const missing = missingFields();
    const note = missing.length
      ? `// Missing: ${missing.join(", ")} (the workflow would answer "Invalid ...")\n`
      : "";
    output.textContent = note + JSON.stringify(buildPayload(), null, 2);
  }

  select.addEventListener("change", () => {
    renderFields();
    showPayload();
  });

  $("#rbBuild").addEventListener("click", showPayload);

  $("#rbCopy").addEventListener("click", async () => {
    const url = urlInput.value.trim();
    const command =
      `curl -X POST ${shellQuote(url)} ` +
      `-H 'Content-Type: application/json' ` +
      `-d ${shellQuote(JSON.stringify(buildPayload()))}`;
    try {
      await navigator.clipboard.writeText(command);
      output.textContent = `cURL copied:\n${command}`;
    } catch {
      output.textContent = command;
    }
  });

  $("#rbSend").addEventListener("click", async () => {
    const url = urlInput.value.trim();
    if (!url) {
      output.textContent = "Please enter the webhook URL.";
      return;
    }
    output.textContent = "Sending...";
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload())
      });
      output.textContent = `HTTP ${response.status}\n\n${await response.text()}`;
    } catch (error) {
      output.textContent = `Request failed (network or CORS): ${error.message}`;
    }
  });

  renderFields();
  showPayload();
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initFlow();
  initNodeTable();
  initIssues();
  initRequestBuilder();
});
