
// Select elements
const registerButtons = document.querySelectorAll(".event-card button");
const modal = document.getElementById("registrationModal");
const closeModal = document.getElementById("closeModal");
const selectedEvent = document.getElementById("selectedEvent");
const registrationForm = document.getElementById("registrationForm");

// Open popup when Register Now is clicked
registerButtons.forEach(function(button) {
    button.addEventListener("click", function() {

        const eventName = this.parentElement.querySelector("h3").textContent;

        selectedEvent.value = eventName;
        modal.style.display = "flex";

    });
});

// Close popup using ×
closeModal.addEventListener("click", function() {
    modal.style.display = "none";
});

// Close popup when clicking outside the card
modal.addEventListener("click", function(event) {
    if (event.target === modal) {
        modal.style.display = "none";
    }
});

// Handle form submission
registrationForm.addEventListener("submit", function(event) {
    event.preventDefault();

    alert("Registration submitted successfully!");

    registrationForm.reset();
    modal.style.display = "none";
});
