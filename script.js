// CityPulse — JavaScript vanilla
(function () {
  "use strict";

  var sansAccent = function (texte) {
    return (texte || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

  // ===== Thème sombre (non effectué pendant le TP) =====
  var boutonTheme = document.getElementById("theme-toggle");
  function lireTheme() {
    try { return localStorage.getItem("citypulse-theme") === "sombre"; }
    catch (e) { return false; }
  }
  function appliquerTheme(sombre) {
    document.body.classList.toggle("dark", sombre);
    if (boutonTheme) {
      boutonTheme.innerHTML = '<span aria-hidden="true">' + (sombre ? "☀️" : "🌙") + "</span>";
      boutonTheme.setAttribute("aria-pressed", sombre ? "true" : "false");
      boutonTheme.setAttribute("aria-label", sombre ? "Désactiver le thème sombre" : "Activer le thème sombre");
    }
  }
  appliquerTheme(lireTheme());
  if (boutonTheme) {
    boutonTheme.addEventListener("click", function () {
      var sombre = !document.body.classList.contains("dark");
      appliquerTheme(sombre);
      try { localStorage.setItem("citypulse-theme", sombre ? "sombre" : "clair"); } catch (e) {}
    });
  }

  // ===== Menu : bouton ARIA, fermeture au clic, à la croix et à Échap =====
  var menuToggle = document.getElementById("menu-toggle");
  var menuPrincipal = document.getElementById("menu-principal");
  if (menuToggle && menuPrincipal) {
    var definirMenu = function (ouvert) {
      menuPrincipal.classList.toggle("ouverte", ouvert);
      menuToggle.setAttribute("aria-expanded", ouvert ? "true" : "false");
    };
    menuToggle.addEventListener("click", function () {
      definirMenu(!menuPrincipal.classList.contains("ouverte"));
    });
    var menuFermer = document.getElementById("menu-fermer");
    if (menuFermer) {
      menuFermer.addEventListener("click", function () {
        definirMenu(false);
        menuToggle.focus();
      });
    }
    menuPrincipal.querySelectorAll("a").forEach(function (lien) {
      lien.addEventListener("click", function () { definirMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuPrincipal.classList.contains("ouverte")) {
        definirMenu(false);
        menuToggle.focus();
      }
    });
  }

  // ===== Retour en haut =====
  var retour = document.createElement("button");
  retour.type = "button";
  retour.className = "retour-haut";
  retour.textContent = "↑";
  retour.setAttribute("aria-label", "Retour en haut de page");
  retour.hidden = true;
  document.body.appendChild(retour);
  window.addEventListener("scroll", function () {
    retour.hidden = window.scrollY < 400;
  });
  retour.addEventListener("click", function () {
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
  });

  // ===== Articles : recherche, filtres thématiques, tri, pagination =====
  var recherche = document.getElementById("search");
  if (recherche) {
    var cartes = Array.prototype.slice.call(document.querySelectorAll(".mainB .carta"));
    var aucun = document.getElementById("aucun-resultat");
    var filtreActif = "";
    var page = 1;
    var parPage = 6;
    var boutonsPage = document.querySelectorAll(".btn-nav .btn-page");

    cartes.forEach(function (carte) {
      var lien = carte.querySelector("a[data-filtre]");
      carte.dataset.theme = lien ? lien.dataset.filtre : "";
      var dateTexte = carte.textContent.match(/(\d{1,2}) (décembre|janvier) (\d{4})/);
      var mois = { "décembre": 11, "janvier": 0 };
      carte.dataset.date = dateTexte
        ? new Date(+dateTexte[3], mois[dateTexte[2]], +dateTexte[1]).getTime()
        : 0;
    });

    function visibles() {
      var mot = sansAccent(recherche.value.trim());
      return cartes.filter(function (carte) {
        var okMot = !mot || sansAccent(carte.textContent).indexOf(mot) !== -1;
        var okTheme = !filtreActif || carte.dataset.theme === filtreActif;
        return okMot && okTheme;
      });
    }

    function afficher() {
      var liste = visibles();
      var pages = Math.max(1, Math.ceil(liste.length / parPage));
      if (page > pages) page = pages;
      cartes.forEach(function (carte) { carte.style.display = "none"; });
      liste.slice((page - 1) * parPage, page * parPage).forEach(function (carte) {
        carte.style.display = "";
      });
      if (aucun) aucun.hidden = liste.length !== 0;
      boutonsPage.forEach(function (bouton, index) {
        bouton.classList.toggle("active", index === page);
        if (index === page) bouton.setAttribute("aria-current", "page");
        else bouton.removeAttribute("aria-current");
        bouton.disabled = (index === 0 && page === 1) || (index === boutonsPage.length - 1 && page === pages);
      });
    }

    recherche.addEventListener("input", function () { page = 1; afficher(); });
    document.querySelectorAll("[data-filtre]").forEach(function (lien) {
      lien.addEventListener("click", function (e) {
        e.preventDefault();
        filtreActif = filtreActif === lien.dataset.filtre ? "" : lien.dataset.filtre;
        document.querySelectorAll("[data-filtre]").forEach(function (l) {
          var actif = l.dataset.filtre === filtreActif && filtreActif !== "";
          l.classList.toggle("filtre-actif", actif);
          l.setAttribute("aria-pressed", actif ? "true" : "false");
        });
        page = 1;
        afficher();
      });
    });
    var tri = document.getElementById("trier");
    if (tri) {
      tri.addEventListener("change", function () {
        var parent = cartes[0].parentNode;
        cartes.sort(function (a, b) {
          if (tri.value === "Les plus lus") return b.textContent.length - a.textContent.length;
          return b.dataset.date - a.dataset.date;
        });
        cartes.forEach(function (carte) { parent.insertBefore(carte, document.querySelector(".btn-nav")); });
        page = 1;
        afficher();
      });
    }
    boutonsPage.forEach(function (bouton, index) {
      bouton.addEventListener("click", function () {
        if (index === 0) page = Math.max(1, page - 1);
        else if (index === boutonsPage.length - 1) page = page + 1;
        else page = index;
        afficher();
      });
    });
    afficher();
  }

  // ===== Agenda : filtres période et type =====
  var periode = document.getElementById("periode");
  var evenement = document.getElementById("evenement");
  if (periode && evenement) {
    var evenements = Array.prototype.slice.call(document.querySelectorAll(".mainA .carta"));
    var aucunEvenement = document.getElementById("aucun-resultat");
    // Dates des événements (décembre 2025 / janvier 2026)
    var dates = ["2025-12-27", "2025-12-28", "2025-12-29", "2025-12-30",
      "2026-01-03", "2026-01-04", "2026-01-05", "2026-01-06"];
    evenements.forEach(function (carte, i) { carte.dataset.date = dates[i] || ""; });

    function filtrerAgenda() {
      var type = evenement.value;
      var nb = 0;
      evenements.forEach(function (carte) {
        var okType = type === "Tous" || sansAccent(carte.textContent).indexOf(sansAccent(type)) !== -1;
        var okPeriode = true;
        if (periode.value === "semaine") okPeriode = carte.dataset.date <= "2025-12-31";
        if (periode.value === "mois") okPeriode = carte.dataset.date >= "2026-01-01";
        var visible = okType && okPeriode;
        carte.style.display = visible ? "" : "none";
        if (visible) nb++;
      });
      if (aucunEvenement) aucunEvenement.hidden = nb !== 0;
    }
    periode.addEventListener("change", filtrerAgenda);
    evenement.addEventListener("change", filtrerAgenda);
    document.querySelectorAll(".time-btn").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        document.querySelectorAll(".time-btn").forEach(function (b) {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        bouton.classList.add("active");
        bouton.setAttribute("aria-pressed", "true");
        periode.value = bouton.dataset.periode || "semaine";
        filtrerAgenda();
      });
    });
  }

  // ===== Article : partage =====
  var retourPartage = document.getElementById("partage-retour");
  function copierLien() {
    function afficherRetour(texte) {
      if (retourPartage) { retourPartage.textContent = texte; retourPartage.hidden = false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).then(function () {
        afficherRetour("Lien copié !");
      }).catch(function () {
        afficherRetour("Copie impossible : copiez l'adresse depuis la barre du navigateur.");
      });
    } else {
      afficherRetour("Copie impossible : copiez l'adresse depuis la barre du navigateur.");
    }
  }
  var btnLien = document.getElementById("partage-lien");
  if (btnLien) btnLien.addEventListener("click", copierLien);
  var btnEmail = document.getElementById("partage-email");
  if (btnEmail) {
    btnEmail.addEventListener("click", function () {
      window.location.href = "mailto:?subject=" + encodeURIComponent(document.title) +
        "&body=" + encodeURIComponent(window.location.href);
    });
  }
  var btnReseau = document.getElementById("partage-reseau");
  if (btnReseau) {
    btnReseau.addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({ title: document.title, url: window.location.href }).catch(function (e) {
          if (!e || e.name !== "AbortError") copierLien();
        });
      } else copierLien();
    });
  }

  // ===== Contact : envoi Netlify Forms =====
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new URLSearchParams(new FormData(form)).toString();
      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: data
      }).then(function (reponse) {
        if (!reponse.ok) throw new Error("HTTP " + reponse.status);
        var succes = document.getElementById("contact-succes");
        succes.textContent = "Votre message a bien été envoyé !";
        succes.classList.remove("erreur");
        succes.hidden = false;
        form.reset();
      }).catch(function () {
        var succes = document.getElementById("contact-succes");
        succes.textContent = "Envoi impossible, réessayez.";
        succes.classList.add("erreur");
        succes.hidden = false;
      });
    });
  }
})();
