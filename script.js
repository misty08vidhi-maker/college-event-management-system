// ---------- Data describing the workflow ----------
const N8N_WEBHOOK_URL =
  "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";
// Optional alias if any older code/diagram expects API_URL
const API_URL = N8N_WEBHOOK_URL;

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

function formDataToPayload(formData) {
  const payload = {};
  for (const [key, value] of formData.entries()) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      payload[key] = Array.isArray(payload[key])
        ? [...payload[key], value]
        : [payload[key], value];
    } else {
      payload[key] = value;
    }
  }
  payload.submittedAt = new Date().toISOString();
  return payload;
}

// ---------- Registration submit handler ----------
if (registrationForm) {
  registrationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const targetUrl = (API_URL || N8N_WEBHOOK_URL || "").trim();
    if (!targetUrl) {
      console.error("Missing webhook/API URL.");
      alert("Configuration error: webhook URL is missing.");
      return;
    }

    const formData = new FormData(registrationForm);
    const payload = formDataToPayload(formData);

    if (submitButton) {
      submitButton.disabled = true;
    }

    try {
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const responseText = await response.text();
      if (!response.ok) {
        throw new Error(
          `Registration failed with status ${response.status}: ${responseText}`
        );
      }

      registrationForm.reset();
      if (modal) {
        modal.classList.remove("open");
      }
      alert("Registration submitted successfully.");
    } catch (error) {
      console.error("Registration error:", error);
      alert("Could not submit registration. Please try again.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
      }
    }
  });
}
