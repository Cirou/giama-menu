# Giamà – sito e menu online

Sito statico della pizzeria Giamà: una home con il menu, la storia e gli ingredienti, più un pannello `/admin` da cui il gestore lo modifica senza toccare codice.

- **Nessun backend**: il sito è HTML/CSS/JS servito da GitHub Pages, i dati sono file JSON nel repository.
- **Pannello di gestione**: [Sveltia CMS](https://sveltiacms.app/), che salva le modifiche come commit su GitHub. Pages ripubblica il sito in circa un minuto.
- **Login**: [Sveltia CMS Additions](https://sveltiacms.app/en/docs/additions), un worker Cloudflare gratuito. Il gestore entra con nome utente e password, senza account GitHub.

## Struttura

```
index.html              home
menu/ storia/ ingredienti/  pagine interne
assets/app.js           legge i JSON e costruisce le pagine
assets/style.css        stile (mobile-first)
assets/img/             logo (SVG) e disegni (icone.svg)
assets/font/            caratteri Sacramento, Courgette e Montserrat (licenza OFL)
content/menu.json       categorie e piatti
content/info.json       nome, orari, contatti, avvisi
content/storia.json     testi della pagina Storia
content/ingredienti.json  testi della pagina Ingredienti
images/             foto caricate dal pannello
admin/index.html    pannello di gestione (Sveltia CMS)
admin/config.yml    campi modificabili dal pannello
docs/GUIDA-GESTORE.md  istruzioni per il gestore
```

Allergeni ed etichette sono definiti in due punti che vanno tenuti allineati: le opzioni in `admin/config.yml` e le mappe `ALLERGENI` / `ETICHETTE` in `assets/app.js`.

## Sviluppo in locale

La pagina carica i JSON con `fetch`, quindi va servita da un server (aprire `index.html` con doppio clic non funziona):

```bash
npx serve -l 8080 .
```

- Sito: http://localhost:8080/
- Pannello: http://localhost:8080/admin/ → **Work with Local Repository** → scegli la cartella del progetto. Funziona solo con Chrome/Edge e modifica direttamente i file locali: poi si fa commit a mano.

## Messa online (da fare una volta sola)

### 1. GitHub Pages

1. Il repository deve essere **pubblico**: su quelli privati GitHub Pages richiede GitHub Pro.
2. Settings → Pages → *Build and deployment* → Source: **Deploy from a branch**, branch `main`, cartella `/ (root)`.
3. Il sito sarà su `https://cirou.github.io/giama-menu/`. Se usi un dominio personalizzato, aggiorna `site_url` e `display_url` in `admin/config.yml`.

### 2. Login del gestore (worker Cloudflare)

Segue la [guida ufficiale](https://github.com/sveltia/sveltia-cms-additions/blob/main/docs/setup.md). In breve:

1. **Worker**: pubblicalo su Cloudflare con il pulsante *Deploy to Cloudflare* della guida. Chiede solo `ADMIN_SECRET`, da tenere nel gestore di password e mai nel repository.
2. **Collegamento**: in `admin/config.yml` metti `auth_type: additions` e l'URL del worker in `base_url`.
3. **Procedura guidata**: apri `/admin/`, scegli l'accesso con il segreto di amministrazione (*Use Admin Secret*) e segui i passi. Crea il primo amministratore e l'app GitHub, da installare **solo** sul repository `giama-menu`.

Se dimentichi la password di amministratore, la stessa procedura permette di reimpostarla.

### 3. Accesso del gestore

1. Entra in `/admin/` come amministratore → *Administration* → *Users* → *Add User*, ruolo **Editor**.
2. Lascia vuota l'email: finirebbe nello storico del repository, che è pubblico.
3. Consegna al gestore nome utente e password provvisoria: al primo accesso ne sceglie una sua.

Ogni salvataggio è un commit con il nome di chi l'ha fatto: si vede chi ha cambiato cosa e qualsiasi modifica si può annullare.

### 4. QR code per i tavoli

Genera un QR code che punti a `https://cirou.github.io/giama-menu/menu/` (apre subito il menu, senza passare dalla home). Il link resta lo stesso anche quando il menu cambia, quindi i QR stampati non vanno mai rifatti.
