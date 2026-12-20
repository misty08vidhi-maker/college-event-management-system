const STORAGE_KEY = "campusEventsRegistrations";
const N8N_WEBHOOK_URL = "https://misty0804.app.n8n.cloud/webhook/479d8d04-fd96-4492-9f96-4f499847a2da";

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

function showBannerMessage(message) {
    const banner = getOrCreateConfirmationBanner();
    banner.innerHTML = "";

    const text = document.createElement("span");
    text.textContent = message;

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "confirmation-dismiss";
    dismissBtn.setAttribute("aria-label", "Dismiss message");
    dismissBtn.textContent = "×";
    dismissBtn.addEventListener("click", () => {
        banner.hidden = true;
    });

    banner.append(text, dismissBtn);
    banner.hidden = false;
}

function showConfirmationMessage(entry, serverMessage) {
    const baseText = `Registration confirmed for ${entry.studentName} (${entry.selectedEvent}).`;
    showBannerMessage(serverMessage ? `${baseText} ${serverMessage}` : baseText);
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

async function submitToN8n(payload) {
    const response = await fetch(N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(`Webhook responded with ${response.status}`);
    }

    return response.json().catch(() => ({}));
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

registrationForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(registrationForm);
    const registration = {
        action: "create",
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

    const submitButton = registrationForm.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
        const data = await submitToN8n(registration);
        registrationForm.reset();
        closeRegistrationModal();
        showConfirmationMessage(registration, data?.message || "");
    } catch (error) {
        registrationForm.reset();
        closeRegistrationModal();
        showBannerMessage(
            `Saved locally for ${registration.studentName}, but n8n sync failed: ${error.message}`
        );
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
});
