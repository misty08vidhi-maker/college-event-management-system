// ---------- Data describing the workflow ----------
const API_URL =
  "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";

// Select elements
const registerButtons = document.querySelectorAll(
  ".event-card button, [data-open-modal]"
);
const modal = document.getElementById("registrationModal");
const closeModal = document.getElementById("closeModal");
const selectedEvent = document.getElementById("selectedEvent");
const registrationForm = document.getElementById("registrationForm");
const submitButton = registrationForm
  ? registrationForm.querySelector('button[type="submit"]')
  : null;

function openModal(eventName = "") {
  if (!modal) return;

  if (selectedEvent && eventName) {
    selectedEvent.value = eventName;
  }

  modal.hidden = false;
  modal.classList.add("show");

  const firstInput = registrationForm
    ? registrationForm.querySelector("input, select")
    : null;
  if (firstInput) {
    firstInput.focus();
  }
}

function closeModalDialog() {
  if (!modal) return;

  modal.classList.remove("show");
  modal.hidden = true;
}

// Open popup when Register Now is clicked
registerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".event-card");
    const eventName =
      button.dataset.event ||
      (card ? card.querySelector("h3")?.textContent.trim() : "") ||
      "";

    openModal(eventName);
  });
});

// Close popup using close button
if (closeModal) {
  closeModal.addEventListener("click", closeModalDialog);
}

// Close popup when clicking outside the card
if (modal) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModalDialog();
    }
  });
}

// Close popup with Escape key
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal && !modal.hidden) {
    closeModalDialog();
  }
});

// Handle form submission
if (registrationForm) {
  registrationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(registrationForm);
    const payload = {
      studentName: String(formData.get("studentName") || "").trim(),
      studentEmail: String(formData.get("studentEmail") || "").trim(),
      collegeName: String(formData.get("collegeName") || "").trim(),
      selectedEvent: String(formData.get("selectedEvent") || "").trim(),
      submittedAt: new Date().toISOString(),
    };

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
    }

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      alert("Registration submitted successfully!");
      registrationForm.reset();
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
