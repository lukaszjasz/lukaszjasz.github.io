// jaszatrener.pl — ochrona danych kontaktowych przed robotami.
// E-maila i adresu nie ma w HTML ani jawnie w kodzie. Pojawiają się dopiero po kliknięciu człowieka.
//   data-chron="mail|adres"   element z ukrytą daną
//   data-pokaz                        pierwsze kliknięcie pokazuje e-mail (bez atrybutu: od razu otwiera pocztę)
//   data-temat, data-tresc            temat i treść wiadomości
// Nowa wartość: node audyt/koduj-kontakt.mjs "tekst" → wkleić do DANE. Pusta = element się nie pokazuje.
(() => {
  "use strict";
  const DANE = {
    mail: [48,58,47,39,63,113,20,40,62,50,56,44,31,7,55,58,53,49,112,60,15,55],
    adres: [47,55,114,125,21,62,18,53,55,61,125,13,37,1,55,52,40,36,126,110,33,118,123,108,106,115,110,80,106,123,11,153,199,56,18,153,232,43],
  };
  const odczytaj = (klucz) =>
    new TextDecoder().decode(Uint8Array.from(DANE[klucz] || [], (b, i) => b ^ (90 + (i % 7))));

  document.querySelectorAll("[data-chron]").forEach((el) => {
    if (!DANE[el.dataset.chron]?.length) el.hidden = true;
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const el = event.target.closest("[data-chron]");
    if (!el) return;
    event.preventDefault();
    if (!event.isTrusted) return; // kliknięcie wywołane skryptem niczego nie odsłania
    const klucz = el.dataset.chron;
    const wartosc = odczytaj(klucz);
    if (!wartosc) return;
    if (klucz === "mail") {
      const pola = [["subject", el.dataset.temat], ["body", el.dataset.tresc]]
        .filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
      const adres = `mailto:${wartosc}${pola ? `?${pola}` : ""}`;
      if (!("pokaz" in el.dataset)) {
        location.href = adres;
        return;
      }
      el.href = adres;
      el.textContent = wartosc;
      el.dataset.odsloniety = "mail";
      delete el.dataset.chron;
      return;
    }
    const nowy = document.createElement("span");
    nowy.tabIndex = -1;
    nowy.textContent = wartosc;
    el.replaceWith(nowy);
    nowy.focus();
  });
})();
