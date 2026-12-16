/* Podgląd dokumentów (certyfikaty) w oknie – przeniesione z obecnej jaszatrener.pl.
   Natywny <dialog> otwierany przez showModal(): fokus zostaje w oknie, Esc zamyka,
   po zamknięciu fokus wraca na kliknięty dokument. Bez JS linki otwierają plik w nowej karcie. */
(function () {
  "use strict";

  var viewer = document.querySelector(".pop-d-viewer");
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-certificate-open]"));
  if (!viewer || typeof viewer.showModal !== "function" || !links.length) {
    return;
  }

  var body = document.body;
  var image = viewer.querySelector(".pop-d-viewer__image");
  var title = viewer.querySelector("h2");
  var meta = viewer.querySelector("[data-certificate-meta]");
  var status = viewer.querySelector("[data-certificate-status]");
  var original = viewer.querySelector("[data-certificate-original]");
  var closeButton = viewer.querySelector("[data-certificate-close]");
  var activeIndex = 0;
  var returnFocus = null;

  var show = function (index) {
    activeIndex = (index + links.length) % links.length;
    var link = links[activeIndex];
    var thumb = link.querySelector("img");
    title.textContent = link.getAttribute("data-certificate-title") || "Dokument potwierdzający kwalifikacje";
    meta.textContent = link.getAttribute("data-certificate-meta") || "";
    image.alt = thumb ? thumb.alt : "";
    image.src = link.href;
    original.href = link.href;
    status.textContent = activeIndex + 1 + " / " + links.length;
  };

  links.forEach(function (link, index) {
    link.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      event.preventDefault();
      returnFocus = link;
      show(index);
      viewer.showModal();
      body.classList.add("pop-d-viewer-open");
      closeButton.focus();
    });
  });

  closeButton.addEventListener("click", function () {
    viewer.close();
  });
  viewer.querySelector("[data-certificate-prev]").addEventListener("click", function () {
    show(activeIndex - 1);
  });
  viewer.querySelector("[data-certificate-next]").addEventListener("click", function () {
    show(activeIndex + 1);
  });

  viewer.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      show(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
    }
  });

  // Klik w tło (poza ramką okna) zamyka podgląd.
  viewer.addEventListener("click", function (event) {
    if (event.target !== viewer) {
      return;
    }
    var rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      viewer.close();
    }
  });

  viewer.addEventListener("close", function () {
    body.classList.remove("pop-d-viewer-open");
    if (returnFocus) {
      returnFocus.focus({ preventScroll: true });
    }
  });
})();
