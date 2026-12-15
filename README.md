# MeditActive API

API REST in **Node.js** per **MeditActive**, la community di meditazione e benessere che premia con monete virtuali chi porta a termine obiettivi (meditare ogni giorno, camminare, riciclare…).

Le API gestiscono **utenti**, **obiettivi predefiniti** e **intervalli di obiettivi** (un periodo di tempo in cui un utente si pone uno o più obiettivi), con filtri per obiettivi e per date.

- **Stack**: Node.js · Express 5 · MongoDB (Mongoose 9) · Zod 4 · Helmet
- **Test**: Vitest + supertest + mongodb-memory-server (111 test, nessuna installazione di MongoDB necessaria)
- **Repository**: https://github.com/viangi23/progetto-nodejs-meditactive-api

## Requisiti del progetto → dove sono soddisfatti

| Requisito | Soluzione |
|---|---|
| Utenti: email, nome, cognome | `src/models/User.js`, rotte `/api/users` (CRUD completo, email univoca → 409) |
| Obiettivi predefiniti con monete | `src/models/Goal.js`, `src/seed/goals.js` (10 obiettivi in 5 categorie), rotte `/api/goals` in sola lettura |
| Intervalli con data di inizio e fine, utente e obiettivi | `src/models/Interval.js`, rotte `/api/intervals` (CRUD completo) |
| Associare / rimuovere obiettivi da un intervallo | `PUT` e `DELETE /api/intervals/:id/goals/:goalId` |
| Filtrare gli intervalli per obiettivi e per data | `GET /api/intervals?goals=…&match=all\|any&startDate=…&endDate=…` |
| Database relazionale o non relazionale | **MongoDB** (con riferimenti tra documenti) |
| Validazione dei dati | schemi Zod in `src/validators`, più vincoli Mongoose |
| Status code HTTP corretti | 200, 201 + `Location`, 204, 400, 404, 409, 413, 500 (vedi [docs/API.md](docs/API.md)) |
| Sicurezza | validazione rigorosa, protezione NoSQL injection, Helmet, limite del corpo, errori senza dettagli interni |
| Test | `npm test` |

## Avvio rapido

Servono **Node.js 20.19+** per avviare le API (lo richiede Mongoose 9) e **Node.js 22.12+** per i test (lo richiede Vitest). Provato con Node 22 e 24.

```bash
npm install
npm run start:demo     # avvia le API con un MongoDB temporaneo in memoria, a http://localhost:3000
```

`start:demo` carica anche i 10 obiettivi predefiniti. I dati si perdono quando si ferma il processo.
Per provare le API in un colpo solo, con le API avviate: `node scripts/demo-requests.mjs`
(l'output di un'esecuzione reale è in [docs/esempio-esecuzione.txt](docs/esempio-esecuzione.txt)).

### Con un MongoDB vero

```bash
cp .env.example .env       # imposta PORT e MONGODB_URI (default mongodb://127.0.0.1:27017/meditactive)
npm run seed               # carica gli obiettivi predefiniti (idempotente)
npm start                  # oppure: npm run dev  (riavvio automatico)
```

### Con Docker

```bash
docker compose up --build  # API su http://localhost:3000 + MongoDB
docker compose exec api node scripts/seed.js
```

## Test

```bash
npm test
```

I test usano un MongoDB in memoria (`mongodb-memory-server`, scarica un binario di MongoDB la prima volta e lo conserva in cache): non serve nulla di installato. Coprono tutte le rotte, i filtri, la validazione, i casi di errore, i tentativi di NoSQL injection e gli schemi di validazione.

## Esempi

Tutte le richieste sono in [docs/requests.http](docs/requests.http) (estensione *REST Client* di VS Code, o copiabili in Postman). Il riferimento completo è in [docs/API.md](docs/API.md).

```bash
# crea un utente
curl -X POST localhost:3000/api/users -H "Content-Type: application/json" \
  -d '{"email":"andrea@example.com","name":"Andrea","surname":"Viani"}'

# elenca gli obiettivi di mindfulness
curl "localhost:3000/api/goals?category=mindfulness"

# intervalli che includono un obiettivo e iniziano da ottobre 2026
curl "localhost:3000/api/intervals?goals=<ID_OBIETTIVO>&startDate=2026-10-01"
```

## Struttura

```
src/
  app.js              configura Express (middleware, rotte, errori)
  server.js           connessione al database e avvio
  config.js, db.js    configurazione e connessione Mongoose
  models/             User, Goal, Interval
  validators/         schemi Zod di body, query e parametri
  controllers/        logica delle rotte
  routes/             definizione degli endpoint
  middleware/         validate (Zod), errorHandler centrale
  seed/goals.js       obiettivi predefiniti
scripts/              seed, start-demo, demo-requests
tests/                111 test automatici
docs/                 API.md, requests.http, esempio-esecuzione.txt
```

## Scelte progettuali

- **MongoDB**: gli intervalli contengono l'elenco degli obiettivi come riferimenti; i filtri per obiettivo si risolvono con `$all`/`$in` su un array indicizzato, senza tabelle di join.
- **Obiettivi in sola lettura**: sono predefiniti, quindi le API espongono solo `GET`; si caricano con lo script di seed.
- **Validazione a due livelli**: Zod all'ingresso (messaggi chiari, tipi controllati, campi sconosciuti respinti) e Mongoose come ultima difesa. La regola «fine ≥ inizio» sta nello schema, così vale anche per un `PATCH` che cambia una sola data.
- **Eliminare un utente elimina i suoi intervalli**, per non lasciare dati orfani.
- **Associazione idempotente**: `PUT /intervals/:id/goals/:goalId` ripetuta non crea duplicati.
- **Errori uniformi**: ogni errore ha la forma `{ "error": { "status", "message", "details" } }`.

## Sicurezza

- Input validato con Zod (`strictObject`): un oggetto come `{"$ne": null}` al posto di una stringa viene rifiutato con 400.
- `sanitizeFilter: true` in Mongoose: gli operatori che arrivassero ai filtri vengono neutralizzati; gli operatori scritti dal codice sono marcati con `mongoose.trusted`.
- Helmet, `x-powered-by` disattivato, corpo limitato a 10 KB, container Docker con utente non privilegiato.
- Le configurazioni sensibili stanno in `.env` (escluso da git; esempio in `.env.example`).
