// Public studio number, international digits only. Empty opens the contact picker.
const whatsappNumber = "972523991039";

// Instagram profile
const instagramURL = "https://www.instagram.com/chlo.tattoo/";

// תמונת הפתיחה — שם קובץ מתיקיית images ומיקום אופקי ואנכי
const coverImage = {
    file: "floral-shoulder-tattoo.jpg",
    position: "50% 69%",
    mirror: true,
    blendBackdrop: true,
    alt: "קעקוע פרחים ועלים על הכתף והגב העליון",
    tag: "" // השאירו מחרוזת ריקה להסתרת התווית
};

const rightCoverImage = {
    file: "floral-arm-tattoo.jpg",
    position: "36% 50%",
    mirror: false,
    blendBackdrop: true,
    alt: "קעקוע פרח ועלי כותרת על הזרוע",
    tag: ""
};

async function loadGalleryFiles(category) {
    const saved = galleryFiles[category];
    if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return saved;
    // Local static servers can expose a directory listing even when the saved index is stale.
    try {
        const folder = new URL("images/" + category + "/", location.href);
        const response = await fetch(folder, { cache: "no-store" });
        if (!response.ok) return saved;
        const listing = new DOMParser().parseFromString(await response.text(), "text/html");
        const files = new Set();
        for (const link of listing.querySelectorAll("a[href]")) {
            const url = new URL(link.getAttribute("href"), folder);
            if (!url.href.startsWith(folder.href)) continue;
            const filename = decodeURIComponent(url.pathname.slice(folder.pathname.length));
            if (/^[^.\/][^/]*\.(jpe?g|png|webp|avif|gif|heic|heif)$/i.test(filename)) files.add(filename);
        }
        if (files.size || listing.title.startsWith("Directory listing for ")) return [...files].sort();
    } catch {
        // Fall back to the generated list when directory browsing is disabled.
    }
    return saved;
}

// Vertical crop for square previews, independent of gallery order.
const tattooCrop = {
    "פרחים וכוכבים לאורך הירך": 38,
    "קונכייה בין פרחים על האמה": 50,
    "פריחה משולבת על הירך והשוק": 47,
    "סחלבים לאורך האמה": 56,
    "פרחי פעמון ועלים עדינים": 34,
    "ענפי עלים סביב המרפק": 54,
    "פרח גדול ועלים מתחת לברך": 42,
    "עלים בתנועה מהכתף עד המרפק": 39,
    "פרחים בשכבות על צד הירך": 51,
    "פנס נייר בין פרחים ורודים": 43,
    "פרחי בר וחרקים זעירים לאורך האמה": 25,
    "ענף זית עם זיתים שחורים על החזה": 59,
    "פירות יער אדומים לאורך האמה": 57,
    "ציפור אוריגמי במשיכת מכחול ורודה על העורף": 65,
    "ציפור אוריגמי במשיכת מכחול כחולה": 52,
    "ציפור אוריגמי בגוני כחול וסגול": 65,
    "פלפל צ׳ילי אדום על האמה": 56,
    "ענף דובדבן בפריחה ורודה": 40,
};

async function loadTattoos(category) {
    const files = await loadGalleryFiles(category);
    return files.map(filename => {
        const name = filename.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]+/, "").replace(/[-_]+/g, " ");
        return {
            name,
            file: category + "/" + encodeURIComponent(filename),
            position: `50% ${tattooCrop[name] ?? 50}%`
        };
    });
}

const colorTattoos = loadTattoos("color");
const blackWhiteTattoos = loadTattoos("black-white");

const galleries = [
    // זוגות להשוואה, מימין לשמאל
    [
        { fresh: "fresh1.jpg", file: "healed1.jpg" },
        { fresh: "fresh2.jpg", file: "healed2.jpg" },
        { fresh: "fresh3.jpg", file: "healed3.jpg" },
        { fresh: "fresh4.jpg", file: "healed4.jpg" }
    ],

    // Only partial artwork belongs in the public folder.
    [
        { name: "פנס ופרחים", file: "peek-lantern.png" },
        { name: "כד בכחול וזהב", file: "peek-vase.png" },
        { name: "קשת גותית", file: "peek-arch.png" },
        { name: "פריחה וסדקי זהב", file: "peek-gold.png" },
        { name: "עששית יפנית", file: "peek-pagoda.png" }
    ]
];
