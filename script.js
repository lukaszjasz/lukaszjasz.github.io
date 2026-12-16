const body = document.body;
const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll(".site-nav a")];
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const sections = [...document.querySelectorAll("main section[id]")];
const currentYear = document.getElementById("currentYear");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

const setNavOpen = (isOpen) => {
  body.classList.toggle("nav-open", isOpen);
  navToggle?.setAttribute("aria-expanded", String(isOpen));
  navToggle?.setAttribute("aria-label", isOpen ? "Zamknij menu" : "Otwórz menu");
};

const closeNav = () => setNavOpen(false);

navToggle?.addEventListener("click", () => {
  setNavOpen(!body.classList.contains("nav-open"));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    if (body.classList.contains("nav-open")) {
      closeNav();
    }
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && body.classList.contains("nav-open")) {
    closeNav();
    navToggle?.focus();
  }
});

window.addEventListener(
  "scroll",
  () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
  },
  { passive: true }
);

// FAQ to natywne <details name="faq"> — bez skryptu (otwarte jedno pytanie naraz, Ctrl+F otwiera odpowiedź).

const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

if (!("IntersectionObserver" in window) || reduceMotion) {
  // Bez IntersectionObserver albo przy ograniczeniu ruchu: treść od razu widoczna.
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const revealObserver = !("IntersectionObserver" in window) || reduceMotion ? null : new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16, rootMargin: "0px 0px -40px 0px" }
);

if (revealObserver) {
  revealItems.forEach((item) => revealObserver.observe(item));
}
window.revealReady = true;

// Metamorfozy: widać 3 pierwsze, przycisk odsłania resztę (bez JS — wszystkie, bo ukrywa je tylko .js w CSS).
const resultsGrid = document.getElementById("metamorfozy-lista");
const resultsMore = document.querySelector(".results-more__button");
if (resultsGrid && resultsMore && resultsGrid.querySelector(".result-card--more")) {
  resultsMore.hidden = false;
  resultsMore.addEventListener("click", () => {
    const expanded = resultsGrid.classList.toggle("is-expanded");
    resultsMore.setAttribute("aria-expanded", String(expanded));
    resultsMore.textContent = expanded ? "Pokaż mniej" : "Pokaż więcej metamorfoz (3)";
    if (!expanded) resultsGrid.scrollIntoView({ block: "start" });
  });
}

// Stały pasek CTA na telefonie: widoczny dopiero, gdy przyciski hero zniknęły nad ekranem,
// i schowany, gdy na ekranie jest sekcja kontaktu albo stopka (nie zasłania kanałów kontaktu).
// Podstrony: zamiast przycisków hero liczy się nagłówek podstrony (.page-hero); sekcje .section--cta też chowają pasek.
const heroButtons = document.querySelector(".hero .button-row, .page-hero");
const ctaHideZones = [...document.querySelectorAll("#kontakt, .section--cta, .site-footer")];
if (heroButtons && "IntersectionObserver" in window) {
  let pastHero = false;
  const inZone = new Set();
  const updateMobileCta = () => body.classList.toggle("mobile-cta-visible", pastHero && inZone.size === 0);
  new IntersectionObserver(([entry]) => {
    pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    updateMobileCta();
  }).observe(heroButtons);
  const zoneObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? inZone.add(entry.target) : inZone.delete(entry.target)));
    updateMobileCta();
  });
  ctaHideZones.forEach((zone) => zoneObserver.observe(zone));
} else {
  body.classList.add("mobile-cta-visible");
}

const sectionObserver = !("IntersectionObserver" in window) ? null : new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const id = entry.target.getAttribute("id");
      const targetLink = siteNav?.querySelector(`a[href="#${id}"]`);

      if (!targetLink) {
        return;
      }

      if (entry.isIntersecting) {
        navLinks.forEach((link) => link.classList.remove("is-active"));
        targetLink.classList.add("is-active");
      }
    });
  },
  {
    threshold: 0.35,
    rootMargin: "-25% 0px -50% 0px",
  }
);

sections.forEach((section) => sectionObserver?.observe(section));

// Linki do dawnej, jednostronicowej jaszatrener.pl (np. /#historia z bio albo posta): sekcje, których nie ma
// już na stronie głównej, otwierają się na swojej podstronie. Nieznana kotwica zostaje bez zmian.
const OLD_ANCHORS = {
  "co-dostajesz": "/oferta/#co-dostajesz",
  "dla-kogo": "/o-mnie/#dla-kogo",
  "dodatkowe-efekty": "/metamorfozy/#dodatkowe-efekty",
  "faq": "/faq/",
  "historia": "/o-mnie/#historia",
  "jak-to-dziala": "/jak-to-dziala/",
  "kontakt": "/kontakt/",
  "kontakt-kanaly": "/kontakt/#kontakt-kanaly",
  "kwalifikacje": "/o-mnie/#kwalifikacje",
  "pierwsze-efekty": "/metamorfozy/",
  "review-gallery": "/opinie/",
  "zaufanie": "/o-mnie/#zaufanie",
};
const oldAnchor = location.hash.slice(1);
if (
  (location.pathname === "/" || location.pathname === "/index.html") &&
  Object.hasOwn(OLD_ANCHORS, oldAnchor) &&
  !document.getElementById(oldAnchor)
) {
  location.replace(OLD_ANCHORS[oldAnchor]);
}
