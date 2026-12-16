// jaszatrener.pl — wyskakujące okna z obecnej strony (prośba Łukasza 13.12.2026):
//  1) „Wybierz pierwszy krok” — wybór kanału kontaktu (Instagram / Messenger / e-mail
//     z gotowym szablonem zapytania). Ankieta Google odłączona (regulamin v9, 16.12.2026). Otwierają je przyciski współpracy prowadzące do /kontakt/
//     (np. „Zacznij współpracę”, „Zaczynam współpracę”, „Umów rozmowę”) oraz każdy
//     element z [data-contact-open]. Menu i stopka dalej prowadzą na stronę Kontakt.
//  2) „Zanim zdecydujesz” — przypomnienie o 5 krokach współpracy po 45 s na stronie,
//     raz na sesję, nigdy nad otwartym oknem, menu ani na stronie „Jak to działa”.
// Treść i zachowanie 1:1 jak w script.js obecnej strony; style: pop-e.css.
(() => {
  const body = document.body;
  const FORM_URL =
    "https://docs.google.com/forms/d/e/1FAIpQLSdCUgYAZgoqLRIZIwnlb-H5y677I4j41W-VKaQDTQQ11y066w/viewform";
  const INQUIRY_MAILTO =
    "mailto:jasza.trener@gmail.com?subject=Zapytanie%20o%20wsp%C3%B3%C5%82prac%C4%99&amp;body=Cze%C5%9B%C4%87%20%C5%81ukasz%2C%0D%0A%0D%0Achc%C4%99%20zapyta%C4%87%20o%20wsp%C3%B3%C5%82prac%C4%99.%0D%0A%0D%0AImi%C4%99%3A%0D%0APreferowany%20kana%C5%82%20kontaktu%20(e-mail%20albo%20WhatsApp)%3A%0D%0ANumer%20do%20WhatsAppa%20(tylko%20je%C5%9Bli%20wybierasz%20WhatsApp)%3A%0D%0AUs%C5%82uga%2C%20kt%C3%B3ra%20mnie%20interesuje%20(pierwszy%20miesi%C4%85c%201%3A1%20%2F%20pierwsze%203%20miesi%C4%85ce%201%3A1%20%2F%20plan%20treningowy%2012%E2%80%9316%20tygodni%20%2F%20komplet%20plan%C3%B3w%20%2F%20sama%20dieta%20%2F%20jeszcze%20nie%20wiem)%3A%0D%0AProsz%C4%99%20o%20telefon%20i%20bezp%C5%82atn%C4%85%20rozmow%C4%99%20(opcjonalnie%3A%20tak%20%2F%20nie)%3A%0D%0A";
  const path = location.pathname.replace(/index\.html$/, "");
  const onPage = (slug) => path.endsWith(`/${slug}/`);
  // Linki budowane przez makietę bywają absolutne (/kontakt/) albo względne (../kontakt/index.html — wersja /p/).
  const isKontakt = (href) => /(^|\/)kontakt\/(index\.html)?$/.test(href || "");
  const processHref =
    document.querySelector('a[href*="jak-to-dziala"]')?.getAttribute("href") || "/jak-to-dziala/";
  const privacyHref =
    document.querySelector('a[href*="polityka-prywatnosci"]')?.getAttribute("href") || "/polityka-prywatnosci.html";

  // --- 1. Okno wyboru kontaktu ---------------------------------------------------
  const chooser = document.createElement("div");
  chooser.className = "contact-chooser";
  chooser.hidden = true;
  chooser.setAttribute("aria-hidden", "true");
  chooser.innerHTML = `
    <div class="contact-chooser__backdrop" data-contact-close></div>
    <div class="contact-chooser__dialog" role="dialog" aria-modal="true" aria-labelledby="contact-chooser-title">
      <div class="contact-chooser__top">
        <div>
          <p class="contact-chooser__eyebrow" id="contact-chooser-title">Wybierz pierwszy krok</p>
          <p class="contact-chooser__subline">Zdecyduj, który kanał kontaktu jest dla Ciebie najwygodniejszy</p>
        </div>
        <button class="contact-chooser__close" type="button" data-contact-close aria-label="Zamknij wybór kontaktu">Zamknij</button>
      </div>
      <div class="contact-chooser__grid">
        <a class="contact-chooser__card" href="https://www.instagram.com/jasza.trener/" target="_blank" rel="noreferrer" data-track="kontakt-okno:instagram">
          <span class="contact-chooser__label">Instagram</span>
          <strong>Otwórz profil</strong>
          <p>Tu najłatwiej złapać pierwszy kontakt i przejść dalej.</p>
        </a>
        <a class="contact-chooser__card" href="https://m.me/jasza.trener" target="_blank" rel="noreferrer" data-track="kontakt-okno:messenger">
          <span class="contact-chooser__label">Messenger</span>
          <strong>Przejdź do rozmowy</strong>
          <p>Wygodna opcja, jeśli wolisz kontakt przez Facebooka.</p>
        </a>
        <a class="contact-chooser__card" href="${INQUIRY_MAILTO}" data-track="kontakt-okno:email">
          <span class="contact-chooser__label">E-mail</span>
          <strong>Zapytaj o współpracę</strong>
          <p>Dobra opcja, jeśli chcesz od razu opisać swój cel.</p>
        </a>
      </div>
      <a class="contact-chooser__form-link" href="${FORM_URL}" target="_blank" rel="noopener noreferrer" data-track="kontakt-okno:ankieta">Wolisz opisać swoją sytuację? Wypełnij ankietę startową &rarr;</a>
      <p class="contact-chooser__note">W wiadomości napisz, jaki masz cel i kiedy możemy porozmawiać. Wspólnie ustalimy termin bezpłatnej konsultacji telefonicznej.</p>
      <p class="contact-chooser__note pb-privacy-note">Łukasz Jaszczur Move Forward użyje podanych danych, żeby odpowiedzieć na Twoje zapytanie i na Twoją prośbę przygotować ofertę. Szczegóły i Twoje prawa znajdziesz w <a href="${privacyHref}" data-track="kontakt-okno:polityka">Polityce prywatności</a>.</p>
    </div>`;
  body.appendChild(chooser);

  let lastFocus = null;
  let closeTimer;
  const isChooserOpen = () => !chooser.hidden;
  const openChooser = () => {
    window.clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    body.classList.remove("nav-open");
    chooser.hidden = false;
    chooser.setAttribute("aria-hidden", "false");
    body.classList.add("contact-chooser-open");
    window.requestAnimationFrame(() => {
      chooser.classList.add("is-open");
      chooser.querySelector("button")?.focus();
    });
  };
  const closeChooser = () => {
    if (!isChooserOpen()) return;
    chooser.classList.remove("is-open");
    chooser.setAttribute("aria-hidden", "true");
    body.classList.remove("contact-chooser-open");
    closeTimer = window.setTimeout(() => {
      if (!chooser.classList.contains("is-open")) chooser.hidden = true;
    }, 220);
    lastFocus?.focus?.();
  };
  chooser.querySelectorAll("[data-contact-close]").forEach((el) => el.addEventListener("click", closeChooser));
  chooser.querySelectorAll(".contact-chooser__card, .contact-chooser__form-link").forEach((el) =>
    el.addEventListener("click", () => window.setTimeout(closeChooser, 0))
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isChooserOpen()) closeChooser();
  });

  // Przyciski współpracy (klasa .button → /kontakt/) i jawne [data-contact-open].
  // Na samej stronie Kontakt zostają zwykłymi linkami — kanały są tam na wierzchu.
  if (!onPage("kontakt")) {
    document
      .querySelectorAll("a.button, [data-contact-open]")
      .forEach((el) => {
        if (el.hasAttribute("data-chron")) return; // przycisk e-mail (kontakt.js)
        if (!el.hasAttribute("data-contact-open") && !isKontakt(el.getAttribute("href"))) return;
        el.setAttribute("aria-haspopup", "dialog");
        el.addEventListener("click", (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1) return;
          event.preventDefault();
          openChooser();
          window.gdTrack?.("contact:open");
        });
      });
  }

  // --- 2. Przypomnienie „Zanim zdecydujesz” --------------------------------------
  if (onPage("jak-to-dziala")) return;
  const storageKey = "jasza-process-notice-seen-v1";
  try {
    if (sessionStorage.getItem(storageKey)) return;
  } catch {
    // Bez pamięci przeglądarki przypomnienie i tak pojawi się najwyżej raz na stronę.
  }
  const notice = document.createElement("aside");
  notice.className = "process-notice";
  notice.hidden = true;
  notice.setAttribute("aria-label", "Przypomnienie o współpracy");
  notice.innerHTML = `
    <button class="process-notice__close" type="button" data-process-notice-close aria-label="Zamknij przypomnienie o współpracy">&times;</button>
    <div aria-live="polite">
      <p class="process-notice__eyebrow">Zanim zdecydujesz</p>
      <h2>Zobacz, jak wygląda współpraca</h2>
      <p>Od ankiety po plan i raporty. Poznaj sposób, w jaki będziemy pracować nad Twoim celem.</p>
    </div>
    <a class="button button--primary" href="${processHref}" data-process-notice-link data-track="przypomnienie:jak-to-dziala">Poznaj 5 kroków współpracy</a>`;
  body.appendChild(notice);

  let ready = false;
  let completed = false;
  const blocked = () =>
    document.hidden ||
    isChooserOpen() ||
    body.classList.contains("nav-open") ||
    body.classList.contains("pa-quiz-open") ||
    Boolean(document.querySelector("dialog[open]"));
  const sync = () => {
    notice.hidden = !ready || completed || blocked();
  };
  const overlayObserver = new MutationObserver(sync);
  const finish = () => {
    completed = true;
    notice.hidden = true;
    window.clearTimeout(timer);
    overlayObserver.disconnect();
    document.removeEventListener("visibilitychange", sync);
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Flaga w pamięci strony wystarczy.
    }
  };
  const timer = window.setTimeout(() => {
    ready = true;
    sync();
  }, 45000);
  overlayObserver.observe(body, { attributes: true, attributeFilter: ["class", "open"], subtree: true });
  overlayObserver.observe(chooser, { attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("visibilitychange", sync);
  notice.querySelector("[data-process-notice-close]").addEventListener("click", finish);
  notice.querySelector("[data-process-notice-link]").addEventListener("click", finish);
})();
