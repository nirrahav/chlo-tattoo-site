// Select an HTML element
const $ = (selector) => document.querySelector(selector);

function setCover(cover, photo) {
    cover.style.setProperty("--cover-photo", `url("images/${encodeURIComponent(photo.file)}")`);
    cover.style.setProperty("--cover-position", photo.position);
    cover.classList.toggle("mirrored", photo.mirror);
    cover.classList.toggle("blend-backdrop", photo.blendBackdrop);
    cover.setAttribute("aria-label", photo.alt);
    const coverTag = cover.querySelector(".tag");
    coverTag.textContent = photo.tag;
    coverTag.hidden = !photo.tag;
}

setCover($(".cover-left"), coverImage);
setCover($(".cover-right"), rightCoverImage);

// Modal elements
const modal = $("#zoom");
const previewImage = $("#preview-image");
const imageTitle = $("#image-title");

// Keep section headings visible when the navigation wraps or fonts load.
const header = $("header");
function updateHeaderHeight() {
    document.body.style.setProperty("--header-height", header.offsetHeight + "px");
}
updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(header);

// Keep direct section links working without waiting for all images to load.
function navigateHome(hash) {
    const section = hash && document.getElementById(hash.slice(1));
    if (hash && !section) return;

    if (location.protocol !== "file:" && (location.hash || location.pathname.endsWith("/index.html"))) {
        history.replaceState(history.state, "", location.pathname.replace(/index\.html$/, "") + location.search);
    }
    if (section) {
        section.setAttribute("tabindex", "-1");
        section.focus({ preventScroll: true });
        section.scrollIntoView();
    }
}

window.addEventListener("hashchange", () => navigateHome(location.hash));

// Mobile navigation
const menuButton = $("#menu");
const navigation = $("#nav");

const forms = $("#forms");

function setMenu(open) {
    navigation.classList.toggle("show", open);
    menuButton.setAttribute("aria-expanded", String(open));
    if (!open) forms.open = false;
}

menuButton.addEventListener("click", () => setMenu(!navigation.classList.contains("show")));

document.addEventListener("click", event => {
    if (!forms.contains(event.target)) forms.open = false;
    const link = event.target.closest("a");
    if (link || !event.target.closest("header")) setMenu(false);
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const href = link.getAttribute("href");
    if (!href?.startsWith("#")) return;
    if (href !== "#" && !document.getElementById(href.slice(1))) return;
    event.preventDefault();
    if (href === "#") window.scrollTo(0, 0);
    else navigateHome(href);
});

forms.addEventListener("focusout", event => {
    if (event.relatedTarget && !forms.contains(event.relatedTarget)) forms.open = false;
});

document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (forms.open) {
        forms.open = false;
        forms.querySelector("summary").focus();
    } else if (navigation.classList.contains("show")) {
        setMenu(false);
        menuButton.focus();
    }
});

// Configure Instagram links
document.querySelectorAll(".instagram-link").forEach(link => {
    link.href = instagramURL;
});

// Only load the decoder when native HEIC display fails. Share results with the zoom view.
let decoder;
const convertedPhotos = new Map();

async function decodePhoto(src) {
    decoder ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.onload = resolve;
        script.onerror = reject;
        script.src = "vendor/heic-to/heic-to.js";
        document.head.append(script);
    });
    await decoder;
    const response = await fetch(src);
    if (!response.ok) throw new Error(response.statusText);
    const jpeg = await HeicTo({ blob: await response.blob(), type: "image/jpeg", quality: 0.9 });
    return URL.createObjectURL(jpeg);
}

function setPhoto(image, file) {
    const src = "images/" + file;
    image.onerror = null;
    if (/\.hei[cf]$/i.test(file)) {
        image.onerror = async () => {
            image.onerror = null;
            if (!convertedPhotos.has(src)) convertedPhotos.set(src, decodePhoto(src));
            try {
                const jpeg = await convertedPhotos.get(src);
                if (image.getAttribute("src") === src) image.src = jpeg;
            } catch (error) {
                convertedPhotos.delete(src);
                console.error("Cannot display HEIC", file, error);
            }
        };
    }
    image.src = src;
}

function createGallery(container, items) {
    const track = container.querySelector(".work-track");
    const controls = container.querySelector(".gallery-controls");
    container.querySelector(".gallery-empty").hidden = items.length > 0;
    if (!items.length) return;

    let current = 0;
    items.forEach(({ name, file, position }, index) => {
        const button = document.createElement("button");
        button.className = "gallery-item";
        const image = new Image();
        setPhoto(image, file);
        image.alt = name;
        if (position) image.style.objectPosition = position;
        image.loading = "lazy";
        button.append(image);
        button.onclick = () => {
            modal.addEventListener("close", () => centerWork(track, previewIndex), { once: true });
            openImage(items, index);
        };
        track.append(button);
    });

    updateControls(controls, items, current);
    bindControls(container, controls, step => {
        centerWork(track, (current + step + items.length) % items.length);
    });
    track.addEventListener("scroll", () => {
        const stride = track.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
        const index = Math.min(items.length - 1, Math.round(Math.abs(track.scrollLeft) / stride));
        if (current === index) return;
        current = index;
        updateControls(controls, items, current);
    });
}

const zoomControls = $("#zoom-controls");
let previewItems = [];
let previewIndex = 0;

function updateControls(controls, items, index) {
    controls.hidden = items.length < 2;
    controls.querySelector("span").textContent = items[index].name + " · " + (index + 1) + " מתוך " + items.length;
}

function bindControls(container, controls, move) {
    controls.firstElementChild.onclick = () => move(-1);
    controls.lastElementChild.onclick = () => move(1);
    container.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? 1 : -1);
    });
}

function centerWork(track, index) {
    const target = track.children[index];
    const offset = target.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollBy({ left: offset + (target.offsetWidth - track.clientWidth) / 2 });
    if (track.contains(document.activeElement)) target.focus({ preventScroll: true });
}

function openImage(items, index) {
    previewItems = items;
    previewIndex = index;
    const { name, file } = items[index];
    setPhoto(previewImage, file);
    previewImage.alt = name;
    imageTitle.textContent = name;
    updateControls(zoomControls, items, index);
    $("#modal-book").href = "booking.html?sketch=" + encodeURIComponent(file);
    if (!modal.open) modal.showModal();
}

bindControls(modal, zoomControls, step => {
    const count = previewItems.length;
    openImage(previewItems, (previewIndex + step + count) % count);
});
$("#modal-book").onclick = () => modal.close();

let touchStart;
previewImage.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
previewImage.addEventListener("touchend", event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        (dx > 0 ? zoomControls.lastElementChild : zoomControls.firstElementChild).click();
    }
    touchStart = null;
});

// Close image modal
$("#close-modal").addEventListener("click", () => {
    modal.close();
});

// Close modal when clicking outside
modal.addEventListener("click", (event) => {

    if (event.target === modal) {
        modal.close();
    }
});

blackWhiteTattoos.then(items => createGallery($("#tattoo-gallery"), items));

colorTattoos.then(items => createGallery($("#color-gallery"), items));


const shareDialog = $("#share-sketch");
shareDialog.querySelector(".row button").onclick = () => shareDialog.close();
const sketchMessage = $("#sketch-message");
const copyStatus = $("#copy-status");

async function copySketchMessage() {
    const message = sketchMessage.value;
    copyStatus.textContent = "";
    try {
        await navigator.clipboard.writeText(message);
        if (sketchMessage.value !== message) return;
        copyStatus.textContent = "ההודעה הועתקה. נשאר רק להדביק אותה בשיחה ולשלוח.";
    } catch {
        if (!shareDialog.open || sketchMessage.value !== message) return;
        sketchMessage.focus();
        sketchMessage.select();
        copyStatus.textContent = "העתיקו את הטקסט המסומן והדביקו אותו בשיחה באינסטגרם.";
    }
}
$("#copy-sketch").onclick = copySketchMessage;

for (const { name, file } of galleries[1]) {
    const card = document.createElement("button");
    card.type = "button";
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.src = "images/" + file;
    const caption = document.createElement("span");
    caption.textContent = name + " · לפרטים ↗";
    card.onclick = () => {
        $("#sketch-name").textContent = name;
        shareDialog.querySelector("img").src = image.src;
        const link = localPreview ? "" : "\n" + image.src;
        sketchMessage.value = `היי קלואי, אהבתי את הסקיצה ״${name}״ באתר שלך. אפשר לראות את הסקיצה המלאה ולדעת אם היא עדיין פנויה?${link}`;
        shareDialog.showModal();
        copySketchMessage();
    };
    card.append(image, caption);
    $("#flash-gallery").append(card);
}

// Keep each comparison independent. Partial pairs never appear on the public site.
const localPreview = location.protocol === "file:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

async function createComparison(item, index) {
    const card = $("#comparison").content.firstElementChild.cloneNode(true);
    $("#healed-gallery").append(card);
    const frame = card.querySelector(".compare-frame");
    const slider = card.querySelector(".reveal");
    const fresh = card.querySelector(".fresh-photo");
    const healed = card.querySelector(".healed-photo");
    const name = item.name || "קעקוע " + (index + 1);
    slider.setAttribute("aria-label", name + " · השוואה בין ביצוע להחלמה");

    function reveal(value) {
        slider.value = value;
        frame.style.setProperty("--reveal", slider.value + "%");
        slider.setAttribute("aria-valuetext", slider.value + "% אחרי ההחלמה");
    }
    slider.oninput = () => reveal(slider.value);
    card.querySelector(".show-healed").onclick = () => reveal(100);
    card.querySelector(".show-fresh").onclick = () => reveal(0);
    reveal(50);

    fresh.alt = name + " מיד אחרי הביצוע";
    healed.alt = name + " אחרי ההחלמה";
    fresh.src = "images/" + encodeURIComponent(item.fresh);
    healed.src = "images/" + encodeURIComponent(item.file);
    try {
        await Promise.all([fresh.decode(), healed.decode()]);
    } catch {
        const fallback = (await blackWhiteTattoos)[index];
        if (!localPreview || !fallback) return;
        setPhoto(fresh, fallback.file);
        setPhoto(healed, fallback.file);
        fresh.alt = healed.alt = fallback.name + " בתצוגה מקומית";
        frame.classList.add("preview-only");
    }
    card.hidden = false;
    $("#healed").hidden = false;
    $('#nav a[href="#healed"]').hidden = false;
}

const showHealingComparisons = false;
if (showHealingComparisons) galleries[0].forEach(createComparison);

// Scroll after the galleries have been built.
navigateHome(location.hash);
