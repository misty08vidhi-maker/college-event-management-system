const STORAGE_KEY = "campusEventsRegistrations";

const registerButtons = document.querySelectorAll(".event-card button");
const modal = document.getElementById("registrationModal");
const closeModal = document.getElementById("closeModal");
const selectedEvent = document.getElementById("selectedEvent");
const registrationForm = document.getElementById("registrationForm");
const studentNameInput = document.getElementById("studentName");

let lastFocusedButton = null;

function getSavedRegistrations() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveRegistration(entry) {
    const existing = getSavedRegistrations();
    existing.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

function getOrCreateConfirmationBanner() {
    let banner = document.getElementById("registrationConfirmation");
    if (banner) return banner;

    banner = document.createElement("div");
    banner.id = "registrationConfirmation";
    banner.className = "confirmation-banner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");

    const eventsSection = document.getElementById("events");
    const container = eventsSection?.querySelector(".event-container");

    if (eventsSection && container) {
        eventsSection.insertBefore(banner, container);
    } else if (eventsSection) {
        eventsSection.prepend(banner);
    } else {
        document.body.prepend(banner);
    }

    return banner;
}

function showConfirmationMessage(entry) {
    const banner = getOrCreateConfirmationBanner();
    banner.innerHTML = "";

    const text = document.createElement("span");
    text.textContent = `Registration confirmed for ${entry.studentName} (${entry.selectedEvent}).`;

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "confirmation-dismiss";
    dismissBtn.setAttribute("aria-label", "Dismiss confirmation");
    dismissBtn.textContent = "×";
    dismissBtn.addEventListener("click", () => {
        banner.hidden = true;
    });

    banner.append(text, dismissBtn);
    banner.hidden = false;
}

function openModal(eventName, triggerButton) {
    if (!modal) return;

    lastFocusedButton = triggerButton || null;
    if (selectedEvent && eventName) {
        selectedEvent.value = eventName;
    }

    modal.hidden = false;
    modal.style.display = "flex";

    if (studentNameInput) {
        studentNameInput.focus();
    }
}

function closeRegistrationModal() {
    if (!modal) return;

    modal.style.display = "none";
    modal.hidden = true;

    if (lastFocusedButton) {
        lastFocusedButton.focus();
        lastFocusedButton = null;
    }
}

registerButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const card = button.closest(".event-card");
        const eventName =
            button.dataset.event ||
            card?.querySelector("h3")?.textContent?.trim() ||
            "";

        openModal(eventName, button);
    });
});

closeModal?.addEventListener("click", closeRegistrationModal);

modal?.addEventListener("click", (event) => {
    if (event.target === modal) {
        closeRegistrationModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal && !modal.hidden) {
        closeRegistrationModal();
    }
});

registrationForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(registrationForm);
    const registration = {
        studentName: String(formData.get("studentName") || "").trim(),
        studentEmail: String(formData.get("studentEmail") || "").trim(),
        collegeName: String(formData.get("collegeName") || "").trim(),
        selectedEvent: String(formData.get("selectedEvent") || "").trim(),
        submittedAt: new Date().toISOString(),
    };

    if (
        !registration.studentName ||
        !registration.studentEmail ||
        !registration.collegeName ||
        !registration.selectedEvent
    ) {
        return;
    }

    saveRegistration(registration);
    registrationForm.reset();
    closeRegistrationModal();
    showConfirmationMessage(registration);
});
