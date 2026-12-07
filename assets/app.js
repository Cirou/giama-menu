// Legge i dati da content/*.json e costruisce le pagine (home, menu, storia, ingredienti).
// Le chiavi di ALLERGENI ed ETICHETTE e i nomi delle icone (assets/img/icone.svg)
// devono coincidere con le opzioni in admin/config.yml.

const ALLERGENI = {
  glutine: "Glutine",
  crostacei: "Crostacei",
  uova: "Uova",
  pesce: "Pesce",
  arachidi: "Arachidi",
  soia: "Soia",
  latte: "Latte",
  frutta_a_guscio: "Frutta a guscio",
  sedano: "Sedano",
  senape: "Senape",
  sesamo: "Sesamo",
  solfiti: "Solfiti",
  lupini: "Lupini",
  molluschi: "Molluschi",
};

const ETICHETTE = {
  consigliata: "Consigliata",
  novita: "Novità",
  vegetariana: "Vegetariana",
  vegana: "Vegana",
  piccante: "Piccante",
};

const { pagina: PAGINA, root: ROOT = "" } = document.body.dataset;

const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

/* ---------- Utilità ---------- */

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") node.className = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === "") continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function icona(nome) {
  if (!/^[a-z]+$/.test(nome || "") || nome === "nessuna") return null;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "icona");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", `${ROOT}assets/img/icone.svg#${nome}`);
  svg.append(use);
  return svg;
}

function paragrafi(testo) {
  return String(testo || "")
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => el("p", {}, p.trim()));
}

function slug(text, index) {
  const base = String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `cat-${base || index}`;
}

function prezzo(valore) {
  const n = Number(valore);
  return Number.isFinite(n) && valore !== "" && valore !== null ? euro.format(n) : "";
}

// Il CMS salva i percorsi delle foto come "/images/x.jpg": li rendiamo relativi
// così funzionano anche quando il sito è servito da una sottocartella (GitHub Pages).
function percorsoFoto(src) {
  if (/^(https?:)?\/\//.test(src)) return src;
  return ROOT + src.replace(/^\/+/, "");
}

async function carica(nome) {
  const risposta = await fetch(`${ROOT}content/${nome}.json`, { cache: "no-cache" });
  if (!risposta.ok) throw new Error(`${nome}.json: HTTP ${risposta.status}`);
  return risposta.json();
}

/* ---------- Menu ---------- */

// Quello che è tra parentesi a fine nome, es. "Acqua (0,75 l)", va in piccolo e non in corsivo.
function nomePiatto(nome) {
  const parti = String(nome).match(/^(.*?)(\([^()]*\))?$/);
  return [parti[1], parti[2] ? el("small", {}, parti[2]) : null];
}

function renderPiatto(piatto) {
  const disponibile = piatto.disponibile !== false;
  const varianti = (piatto.varianti || []).filter((v) => v && v.nome);
  const allergeni = (piatto.allergeni || []).map((a) => ALLERGENI[a] || a);
  const etichette = (piatto.etichette || []).filter((e) => ETICHETTE[e]);
  const costo = varianti.length ? "" : prezzo(piatto.prezzo);

  // Senza descrizione, foto o formati basta una riga "nome ——— prezzo".
  const riga = !piatto.ingredienti && !piatto.foto && !varianti.length;
  const classi = ["piatto", riga ? "piatto-riga" : "piatto-riquadro", disponibile ? "" : "esaurito"];

  return el(
    "article",
    { class: classi.filter(Boolean).join(" ") },
    el(
      "div",
      { class: "piatto-testa" },
      el("h3", {}, nomePiatto(piatto.nome)),
      riga && costo ? el("span", { class: "prezzo" }, costo) : null
    ),
    el(
      "div",
      { class: "piatto-corpo" },
      piatto.foto
        ? el("img", { class: "foto", src: percorsoFoto(piatto.foto), alt: "", loading: "lazy" })
        : null,
      etichette.length
        ? el(
            "ul",
            { class: "etichette" },
            etichette.map((e) => el("li", {}, ETICHETTE[e]))
          )
        : null,
      piatto.ingredienti ? el("p", { class: "ingredienti" }, piatto.ingredienti) : null,
      varianti.length
        ? el(
            "ul",
            { class: "varianti" },
            varianti.map((v) => el("li", {}, el("span", {}, v.nome), el("span", { class: "prezzo" }, prezzo(v.prezzo))))
          )
        : null,
      allergeni.length ? el("p", { class: "allergeni" }, `Allergeni: ${allergeni.join(", ")}`) : null,
      disponibile ? null : el("p", { class: "nota-esaurito" }, "Momentaneamente non disponibile"),
      !riga && costo ? el("p", { class: "prezzo" }, costo) : null
    )
  );
}

function renderMenu(menu) {
  const contenitore = document.getElementById("contenuto");
  const nav = document.getElementById("nav-categorie");

  // Una categoria senza piatti si mostra solo se ha almeno un testo (es. "Dolci: chiedi al personale").
  const categorie = (menu.categorie || []).filter(
    (c) => c && c.nome && ((c.piatti || []).length || c.descrizione || c.note)
  );
  if (!categorie.length) {
    contenitore.replaceChildren(
      el("p", { class: "stato" }, "Il menu è in aggiornamento. Torna a trovarci tra poco!")
    );
    return;
  }

  nav.replaceChildren();
  contenitore.replaceChildren();
  categorie.forEach((categoria, i) => {
    const id = slug(categoria.nome, i);
    const piatti = (categoria.piatti || []).filter((p) => p && p.nome);
    nav.append(el("a", { href: `#${id}` }, categoria.nome));
    contenitore.append(
      el(
        "section",
        { class: "categoria", id, "aria-labelledby": `${id}-titolo` },
        el(
          "div",
          { class: "fascia" },
          el("div", { class: "fascia-interno" }, el("h2", { id: `${id}-titolo` }, categoria.nome), icona(categoria.icona))
        ),
        el(
          "div",
          { class: "categoria-corpo" },
          categoria.descrizione ? el("p", { class: "categoria-descrizione" }, categoria.descrizione) : null,
          piatti.length ? el("div", { class: "piatti" }, piatti.map(renderPiatto)) : null,
          categoria.note ? el("p", { class: "categoria-note" }, categoria.note) : null
        )
      )
    );
  });

  evidenziaCategoriaAttiva(nav);
  // Il contenuto arriva dopo il caricamento: un link diretto a una categoria va seguito a mano.
  // Si aspettano i caratteri, che cambiando le altezze sposterebbero il punto di arrivo.
  if (location.hash) {
    document.fonts.ready.then(() =>
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" })
    );
  }
}

// Evidenzia nella barra la categoria che si sta guardando.
function evidenziaCategoriaAttiva(nav) {
  if (!("IntersectionObserver" in window)) return;
  const link = new Map([...nav.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
  const observer = new IntersectionObserver(
    (voci) => {
      for (const voce of voci) {
        if (!voce.isIntersecting) continue;
        link.forEach((a) => a.classList.remove("attiva"));
        const attivo = link.get(voce.target.id);
        if (attivo) {
          attivo.classList.add("attiva");
          // Scorre solo la barra in orizzontale, senza muovere la pagina.
          nav.scrollTo({
            left: attivo.offsetLeft - (nav.clientWidth - attivo.clientWidth) / 2,
            behavior: "smooth",
          });
        }
      }
    },
    { rootMargin: "-30% 0px -65% 0px" }
  );
  document.querySelectorAll(".categoria").forEach((s) => observer.observe(s));
}

/* ---------- Storia e ingredienti ---------- */

function renderTesti(titolo, voci, classe) {
  document.getElementById("contenuto").replaceChildren(
    el("h1", {}, titolo),
    el(
      "div",
      { class: classe },
      (voci || [])
        .filter((v) => v && v.titolo)
        .map((v) =>
          el(
            "section",
            { class: "testo" },
            icona(v.icona),
            el("div", {}, el("h2", {}, v.titolo), paragrafi(v.testo))
          )
        )
    ),
    el("p", { class: "vai-al-menu" }, el("a", { class: "bottone", href: `${ROOT}menu/` }, "Vai al menu"))
  );
}

/* ---------- Parti comuni ---------- */

function renderInfo(info) {
  const sottotitolo = document.getElementById("sottotitolo");
  if (sottotitolo) sottotitolo.textContent = info.sottotitolo || "";

  const avviso = document.getElementById("avviso");
  avviso.textContent = info.avviso || "";
  avviso.hidden = !info.avviso;

  const orari = (info.orari || []).filter((o) => o && o.giorni);
  const telefono = (info.telefono || "").trim();
  document.getElementById("piede").replaceChildren(
    PAGINA === "home"
      ? ""
      : el("img", { class: "piede-logo", src: `${ROOT}assets/img/logo-scritta.svg`, alt: info.nome || "", width: 109, height: 30 }),
    info.note && PAGINA === "menu" ? el("p", { class: "note" }, info.note) : "",
    orari.length
      ? el(
          "dl",
          { class: "orari" },
          orari.map((o) => [el("dt", {}, o.giorni), el("dd", {}, o.orario || "")])
        )
      : "",
    info.indirizzo ? el("p", {}, info.indirizzo) : "",
    telefono ? el("p", {}, el("a", { href: `tel:${telefono.replace(/[^\d+]/g, "")}` }, telefono)) : ""
  );
}

const PAGINE = {
  menu: renderMenu,
  storia: (dati) => renderTesti(dati.titolo || "La nostra storia", dati.sezioni, "storia"),
  ingredienti: (dati) => renderTesti(dati.titolo || "Gli ingredienti", dati.voci, "ingredienti-elenco"),
};

carica("info").then(renderInfo).catch(console.error);

if (PAGINE[PAGINA]) {
  carica(PAGINA)
    .then(PAGINE[PAGINA])
    .catch((errore) => {
      console.error(errore);
      document
        .getElementById("contenuto")
        .replaceChildren(el("p", { class: "stato" }, "Non è stato possibile caricare la pagina. Riprova tra qualche istante."));
    });
}
