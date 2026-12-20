// ---------- Data describing the workflow ----------
const n8n_webhookURL =
  "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";
const EVENT_CATALOG = [
  {
    id: "tech-fest",
    title: "Tech Fest",
    description: "Explore technology, innovation and coding competitions.",
    date: "Coming Soon",
    subEvents: [
      { name: "Hackathon 24h", schedule: "Day 1 · Lab 204", seats: "40 teams" },
      { name: "UI/UX Sprint", schedule: "Day 1 · Design Studio", seats: "60 seats" },
      { name: "Robo Race", schedule: "Day 2 · Main Quad", seats: "30 bots" }
    ]
  },
  {
    id: "cultural-fest",
    title: "Cultural Fest",
    description: "Celebrate music, dance, art and creativity.",
    date: "Coming Soon",
    subEvents: [
      { name: "Battle of Bands", schedule: "Day 1 · Auditorium", seats: "12 bands" },
      { name: "Solo & Group Dance", schedule: "Day 2 · Amphitheatre", seats: "50 entries" },
      { name: "Live Sketching", schedule: "Day 2 · Art Gallery", seats: "35 seats" }
    ]
  },
  {
    id: "sports-meet",
    title: "Sports Meet",
    description: "Show your talent and participate in exciting sports.",
    date: "Coming Soon",
    subEvents: [
      { name: "5v5 Basketball", schedule: "Day 1 · Court A", seats: "16 teams" },
      { name: "100m & Relay Track", schedule: "Day 2 · Stadium", seats: "80 runners" },
      { name: "Badminton Singles", schedule: "Day 3 · Indoor Hall", seats: "32 players" }
    ]
  }
];

const modal = document.getElementById("registrationModal");
const closeModalBtn = document.getElementById("closeModal");
const selectedEventSelect = document.getElementById("selectedEvent");
const registrationForm = document.getElementById("registrationForm");
const submitButton = registrationForm
  ? registrationForm.querySelector('button[type="submit"]')
  : null;
const heroRegisterBtn = document.querySelector("[data-open-modal]");

const eventContainer = document.getElementById("eventContainer");
const subEventsPanel = document.getElementById("subEventsPanel");
const subEventsTitle = document.getElementById("subEventsTitle");
const subEventsDesc = document.getElementById("subEventsDesc");
const subEventsContainer = document.getElementById("subEventsContainer");
const backToEventsBtn = document.getElementById("backToEventsBtn");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeContext = {
  eventBranch: "",
  subEvent: ""
};

function syncModalEventOptions(parentTitle, subEventName = "") {
  if (!selectedEventSelect) return;

  const value = subEventName ? `${parentTitle} - ${subEventName}` : parentTitle;
  let option = Array.from(selectedEventSelect.options).find((opt) => opt.value === value);

  if (!option && value) {
    option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    selectedEventSelect.appendChild(option);
  }

  selectedEventSelect.value = value || "";
}

function openModal(parentTitle = "", subEventName = "") {
  if (!modal) return;

  activeContext = {
    eventBranch: parentTitle,
    subEvent: subEventName
  };

  syncModalEventOptions(parentTitle, subEventName);
  modal.hidden = false;
  modal.classList.add("show");

  const firstInput = registrationForm
    ? registrationForm.querySelector("input, select")
    : null;
  if (firstInput) firstInput.focus();
}

function closeModalDialog() {
  if (!modal) return;
  modal.classList.remove("show");
  modal.hidden = true;
}

function setActiveFilter(filterId) {
  filterButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === filterId);
  });
}

function renderSubEvents(eventId) {
  const parent = EVENT_CATALOG.find((item) => item.id === eventId);
  if (!parent || !subEventsPanel || !subEventsContainer) return;

  subEventsTitle.textContent = `${parent.title} — Sub-Events`;
  subEventsDesc.textContent = parent.description;
  subEventsContainer.innerHTML = "";

  parent.subEvents.forEach((sub) => {
    const card = document.createElement("article");
    card.className = "sub-event-card";
    card.innerHTML = `
      <div>
        <h4>${sub.name}</h4>
        <p class="sub-event-meta">${sub.schedule} · ${sub.seats}</p>
      </div>
      <button type="button" class="sub-register-btn">Register</button>
    `;

    card.querySelector(".sub-register-btn").addEventListener("click", () => {
      openModal(parent.title, sub.name);
    });

    subEventsContainer.appendChild(card);
  });

  subEventsPanel.hidden = false;
  subEventsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderEventListings(filterId = "all") {
  if (!eventContainer) return;

  const items =
    filterId === "all"
      ? EVENT_CATALOG
      : EVENT_CATALOG.filter((item) => item.id === filterId);

  eventContainer.innerHTML = "";

  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "event-card";
    card.innerHTML = `
      <h3>${item.title}</h3>
      <p>${item.description}</p>
      <p><strong>Date:</strong> ${item.date}</p>
      <div class="event-card-actions">
        <button type="button" class="branch-btn">Sub-Events (${item.subEvents.length})</button>
        <button type="button" class="parent-register-btn">Register Now</button>
      </div>
    `;

    card.querySelector(".branch-btn").addEventListener("click", () => {
      setActiveFilter(item.id);
      renderSubEvents(item.id);
    });

    card.querySelector(".parent-register-btn").addEventListener("click", () => {
      openModal(item.title, "");
    });

    eventContainer.appendChild(card);
  });
}

if (heroRegisterBtn) {
  heroRegisterBtn.addEventListener("click", () => openModal("", ""));
}

if (closeModalBtn) {
  closeModalBtn.addEventListener("click", closeModalDialog);
}

if (modal) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModalDialog();
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal && !modal.hidden) {
    closeModalDialog();
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filterId = btn.dataset.filter || "all";
    setActiveFilter(filterId);
    renderEventListings(filterId);
    if (filterId === "all" && subEventsPanel) {
      subEventsPanel.hidden = true;
    } else if (filterId !== "all") {
      renderSubEvents(filterId);
    }
  });
});

if (backToEventsBtn) {
  backToEventsBtn.addEventListener("click", () => {
    setActiveFilter("all");
    renderEventListings("all");
    if (subEventsPanel) subEventsPanel.hidden = true;
  });
}

if (registrationForm) {
  registrationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(registrationForm);
    const selectedValue = String(formData.get("selectedEvent") || "").trim();
    const [parsedBranch, parsedSub] = selectedValue.split(" - ");

    const payload = {
      studentName: String(formData.get("studentName") || "").trim(),
      studentEmail: String(formData.get("studentEmail") || "").trim(),
      collegeName: String(formData.get("collegeName") || "").trim(),
      selectedEvent: selectedValue,
      eventBranch: activeContext.eventBranch || parsedBranch || selectedValue,
      subEvent: activeContext.subEvent || parsedSub || "",
      submittedAt: new Date().toISOString()
    };

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
    }

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      alert("Registration submitted successfully!");
      registrationForm.reset();
      activeContext = { eventBranch: "", subEvent: "" };
      closeModalDialog();
    } catch (error) {
      console.error("Registration error:", error);
      alert("Could not submit registration. Please try again.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Registration";
      }
    }
  });
}

renderEventListings("all");
