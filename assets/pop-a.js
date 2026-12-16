// jaszatrener.pl — strona główna (agent A): okno quizu „Od czego zaczniemy Twoją zmianę?”.
// Logika przeniesiona z obecnej jaszatrener.pl (script.js, coaching-picker). Bez bibliotek, bez skryptów inline.
// Okno to natywny <dialog> otwierany przez showModal(): fokus zostaje w oknie, Esc zamyka,
// po zamknięciu fokus wraca na element, z którego otwarto. Jak na live: przycisk w hero + jednorazowe
// automatyczne otwarcie po 8 s (nie częściej niż raz na 7 dni, nigdy przy otwartym menu albo pisaniu).
(() => {
  const picker = document.querySelector(".pa-quiz");
  if (!picker || typeof picker.showModal !== "function") {
    return; // bez wsparcia <dialog> przycisk zostaje ukryty (atrybut hidden), strona działa normalnie
  }

  const body = document.body;
  const form = picker.querySelector("form");
  const steps = [...picker.querySelectorAll("[data-coaching-step]")];
  const result = picker.querySelector("[data-coaching-result]");
  const intro = picker.querySelector("[data-coaching-intro]");
  const back = picker.querySelector("[data-coaching-back]");
  const next = picker.querySelector("[data-coaching-next]");
  const storageKey = "jasza-coaching-picker-seen-v1";
  const cooldown = 7 * 24 * 60 * 60 * 1000;
  let step = 0;
  let autoTimer;
  let seenThisVisit = false;
  let returnFocus;

  const rememberVisit = () => {
    seenThisVisit = true;
    try {
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // bez localStorage okno i tak pojawi się najwyżej raz na wizytę
    }
  };

  const showStep = (index, focus = true) => {
    step = index;
    form.hidden = false;
    intro.hidden = false;
    result.hidden = true;
    steps.forEach((fieldset, i) => {
      fieldset.hidden = i !== index;
      fieldset.disabled = i !== index;
    });
    picker.querySelector("[data-coaching-step-number]").textContent = String(index + 1);
    back.hidden = index === 0;
    next.textContent = index === steps.length - 1 ? "Zobacz mój kolejny krok" : "Dalej →";
    if (focus) {
      const legend = steps[index].querySelector("legend");
      legend.tabIndex = -1;
      legend.focus();
    }
  };

  const open = () => {
    if (picker.open) {
      return;
    }
    window.clearTimeout(autoTimer);
    if (body.classList.contains("nav-open")) {
      body.classList.remove("nav-open");
      const toggle = document.querySelector(".nav-toggle");
      toggle?.setAttribute("aria-expanded", "false");
      toggle?.setAttribute("aria-label", "Otwórz menu");
    }
    returnFocus = document.activeElement;
    rememberVisit();
    showStep(0, false);
    picker.showModal();
    body.classList.add("pa-quiz-open");
  };

  const showResult = () => {
    const selected = ["goal", "experience", "support"].map((name) => {
      const input = form.querySelector(`input[name="${name}"]:checked`);
      return { value: input.value, label: input.closest("label").querySelector("span").textContent };
    });
    const [goal, , support] = selected;
    const goalText = {
      redukcja: "Skupmy się na redukcji i lepszej sylwetce.",
      masa: "Zbudujmy plan na rozwój Twojej sylwetki.",
      rekompozycja: "Sprawdźmy, jak podejść do rekompozycji Twojej sylwetki.",
      powrot: "Zacznijmy od planu, który wpisze się w Twoją codzienność.",
    };
    const supportText = {
      prowadzenie:
        "Prowadzenie online 1:1 pozwoli nam regularnie analizować Twoje postępy i dostosowywać plan. Omówmy szczegóły przed rozpoczęciem współpracy.",
      plan: "Możemy zacząć od indywidualnego planu do samodzielnej realizacji. Wspólnie ustalimy jego zakres i dopasujemy go do Twoich możliwości.",
      rozmowa:
        "Porozmawiajmy o Twoim celu i ustalmy, jakiego wsparcia potrzebujesz. Termin bezpłatnej konsultacji telefonicznej uzgodnimy w wiadomości.",
    };
    const summary = selected.map((answer) => answer.label).join("\n");
    const title = picker.querySelector("[data-coaching-result-title]");
    title.textContent = goalText[goal.value];
    picker.querySelector("[data-coaching-result-text]").textContent = supportText[support.value];
    picker.querySelector("[data-coaching-summary]").textContent = summary;
    const message = `Cześć Łukasz! Chcę porozmawiać o współpracy.\n\n${summary}\n\nProszę o ustalenie kolejnego kroku i terminu rozmowy.`;
    // Adres dokłada assets/kontakt.js dopiero przy kliknięciu.
    Object.assign(picker.querySelector("[data-coaching-email]").dataset, { temat: "Mój cel - współpraca online", tresc: message });
    form.hidden = true;
    intro.hidden = true;
    result.hidden = false;
    title.tabIndex = -1;
    title.focus();
  };

  const scheduleAuto = () => {
    window.clearTimeout(autoTimer);
    if (document.hidden || seenThisVisit) {
      return;
    }
    try {
      const lastSeen = Number(localStorage.getItem(storageKey));
      if (lastSeen && Date.now() - lastSeen < cooldown) {
        return;
      }
    } catch {
      // ograniczenia pamięci przeglądarki nie mogą psuć strony
    }
    autoTimer = window.setTimeout(() => {
      if (
        document.hidden ||
        body.classList.contains("nav-open") ||
        document.querySelector("dialog[open]") ||
        document.activeElement?.matches("input, textarea, select")
      ) {
        return;
      }
      open();
    }, 8000);
  };

  document.querySelectorAll("[data-coaching-open]").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", open);
  });

  picker.querySelectorAll("[data-coaching-close]").forEach((button) => {
    button.addEventListener("click", () => picker.close());
  });

  // Kliknięcie w tło (poza ramką okna) zamyka okno.
  picker.addEventListener("click", (event) => {
    if (event.target !== picker) {
      return;
    }
    const rect = picker.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      picker.close();
    }
  });

  picker.addEventListener("close", () => {
    body.classList.remove("pa-quiz-open");
    returnFocus?.focus?.();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) {
      return;
    }
    if (step === 0) {
      window.gdTrack?.("quiz:start"); // statystyki: pierwsza odpowiedź, nie samo otwarcie okna
    }
    if (step < steps.length - 1) {
      showStep(step + 1);
    } else {
      showResult();
      window.gdTrack?.("quiz:finish");
    }
  });

  back.addEventListener("click", () => showStep(step - 1));
  picker.querySelector("[data-coaching-restart]").addEventListener("click", () => showStep(0));
  picker.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => picker.close());
  });

  document.addEventListener("visibilitychange", scheduleAuto);
  scheduleAuto();
})();
