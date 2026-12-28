const $ = (selector) => document.querySelector(selector);

const booking = $("#booking");
const result = $("#result");
const retry = $("#retry");
$("#recipient-hint").hidden = Boolean(whatsappNumber);
const summary = $("#summary");
const statusText = $("#result [role=status]");
const hours = [...booking.querySelectorAll('[name="hours"]')];

function exclusiveChoice(group, exclusive, target) {
    if (!group.includes(target) || !target.checked) return;
    if (target === exclusive) {
        group.forEach(item => item.checked = item === exclusive);
    } else {
        exclusive.checked = false;
    }
}

function clearSummary() {
    retry.removeAttribute("href");
    result.hidden = true;
    summary.value = "";
    statusText.textContent = "";
}

function validateBooking(target) {
    exclusiveChoice(hours, hours.at(-1), target);
    for (const field of booking.querySelectorAll("textarea, input[type=tel], input:not([type])")) {
        field.setCustomValidity(field.required && !field.value.trim() ? "מלאו את השדה" : "");
    }
    const phone = booking.elements.phone;
    if (phone.value && !/^\+?\d{7,15}$/.test(phone.value.replace(/[ ()-]/g, ""))) {
        phone.setCustomValidity("הזינו מספר טלפון תקין כולל קידומת");
    }
}

const sketchFile = new URLSearchParams(location.search).get("sketch");
if (sketchFile) {
    Promise.all([blackWhiteTattoos, colorTattoos]).then(([blackWhite, color]) => {
        const sketch = [...blackWhite, ...color].find(item => item.file === sketchFile);
        if (sketch && !booking.elements.idea.value) {
            booking.elements.idea.value = "השראה מהגלריה: " + sketch.name;
            validateBooking();
        }
    });
}

validateBooking();
booking.addEventListener("input", event => {
    clearSummary();
    validateBooking(event.target);
});
booking.addEventListener("reset", () => {
    clearSummary();
    queueMicrotask(() => validateBooking());
});

// Only these fields can enter the shareable message.
const sharedFields = {
    customer: "שם", age: "גיל", phone: "טלפון", instagram: "אינסטגרם",
    idea: "רעיון לקעקוע", placement: "מיקום", size: "גודל בס״מ",
    color: "צבע", first: "קעקוע ראשון", days: "ימים נוחים",
    hours: "שעות מועדפות", dates: "גמישות ותאריכים", photo: "צילום ופרסום באינסטגרם"
};
booking.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(booking);
    const lines = ["היי קלואי, אשמח לקבוע תור לקעקוע 🌷"];
    for (const [key, label] of Object.entries(sharedFields)) {
        const value = data.getAll(key).join(", ").trim();
        if (value) lines.push(label + ": " + value);
    }
    lines.push("קראתי והבנתי את מדיניות המקדמה.");
    summary.value = lines.join("\n");
    result.hidden = false;
    retry.href = "https://wa.me/" + whatsappNumber + "?text=" + encodeURIComponent(summary.value);
    retry.focus();
    retry.click();
});

$("#copy").addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(summary.value);
        statusText.textContent = "הסיכום הועתק. אפשר להדביק אותו בשיחה עם קלואי.";
    } catch {
        summary.select();
        statusText.textContent = "הטקסט מסומן. בחרו בהעתקה ידנית.";
    }
});
