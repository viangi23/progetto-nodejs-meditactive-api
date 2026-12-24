# Riferimento delle API

Base URL: `http://localhost:3000` · Formato: **JSON** (`Content-Type: application/json`) · Date: **ISO 8601** (`2026-10-07` oppure `2026-10-07T08:30:00Z`).

## Risorse e relazioni

```
User  1 ───< Interval >───< Goal
(utente)    (intervallo)    (obiettivo predefinito)
```

- **User**: `email`, `name`, `surname`.
- **Goal** (obiettivo): predefinito, sola lettura. `title`, `description`, `category` (`mindfulness`, `salute`, `crescita`, `ambiente`, `sociale`), `coins` (monete virtuali guadagnate).
- **Interval** (intervallo di obiettivi): `startDate`, `endDate`, `user` (id del proprietario), `goals` (obiettivi associati).

## Endpoint

| Metodo | URL | Descrizione | Successo | Errori |
|---|---|---|---|---|
| `GET` | `/health` | Stato del servizio | 200 | — |
| **Utenti** | | | | |
| `GET` | `/api/users` | Elenco (`?page=&limit=`) | 200 | 400 |
| `POST` | `/api/users` | Crea un utente | **201** + `Location` | 400, **409** (email già usata) |
| `GET` | `/api/users/:id` | Dettaglio | 200 | 400, 404 |
| `PUT` | `/api/users/:id` | Sostituisce `email`, `name`, `surname` | 200 | 400, 404, 409 |
| `PATCH` | `/api/users/:id` | Modifica solo i campi indicati | 200 | 400, 404, 409 |
| `DELETE` | `/api/users/:id` | Elimina l'utente **e i suoi intervalli** | **204** | 400, 404 |
| `GET` | `/api/users/:id/intervals` | Intervalli dell'utente (stessi filtri di `/api/intervals`) | 200 | 400, 404 |
| **Obiettivi** (sola lettura) | | | | |
| `GET` | `/api/goals` | Elenco (`?category=&page=&limit=`) | 200 | 400 |
| `GET` | `/api/goals/:id` | Dettaglio | 200 | 400, 404 |
| **Intervalli** | | | | |
| `GET` | `/api/intervals` | Elenco con **filtri** (sotto) | 200 | 400 |
| `POST` | `/api/intervals` | Crea un intervallo | **201** + `Location` | 400 |
| `GET` | `/api/intervals/:id` | Dettaglio (con gli obiettivi) | 200 | 400, 404 |
| `PUT` | `/api/intervals/:id` | Sostituisce l'intervallo | 200 | 400, 404 |
| `PATCH` | `/api/intervals/:id` | Modifica solo i campi indicati | 200 | 400, 404 |
| `DELETE` | `/api/intervals/:id` | Elimina l'intervallo | **204** | 400, 404 |
| **Associazione obiettivi ↔ intervallo** | | | | |
| `GET` | `/api/intervals/:id/goals` | Obiettivi dell'intervallo | 200 | 400, 404 |
| `PUT` | `/api/intervals/:id/goals/:goalId` | **Associa** un obiettivo (idempotente) | 200 | 400, 404 |
| `DELETE` | `/api/intervals/:id/goals/:goalId` | **Rimuove** l'associazione | **204** | 400, 404 |

### Status code usati

| Codice | Quando |
|---|---|
| `200 OK` | lettura o modifica riuscita |
| `201 Created` | risorsa creata (header `Location` con il suo URL) |
| `204 No Content` | eliminazione riuscita (nessun corpo) |
| `400 Bad Request` | dati non validi, id malformato, filtro sconosciuto, JSON non valido, indirizzo codificato male (es. `/api/users/%`), utente/obiettivo indicato nel corpo che non esiste |
| `404 Not Found` | risorsa o rotta inesistente |
| `409 Conflict` | email già registrata |
| `413 Payload Too Large` | corpo oltre i 10 KB |
| `500 Internal Server Error` | errore imprevisto (nessun dettaglio interno nella risposta) |

## Filtri sugli intervalli — `GET /api/intervals`

| Parametro | Significato | Esempio |
|---|---|---|
| `goals` | intervalli che **includono** gli obiettivi indicati (id separati da virgola, oppure parametro ripetuto) | `?goals=ID1,ID2` |
| `match` | `all` (default): devono esserci **tutti** gli obiettivi · `any`: **almeno uno** | `?goals=ID1,ID2&match=any` |
| `startDate` | intervalli che **iniziano da quel giorno in poi** (`startDate >= valore`) | `?startDate=2026-10-01` |
| `endDate` | intervalli che **finiscono entro quel giorno**, compreso tutto il giorno indicato (`endDate <= 23:59:59.999` di quel giorno; se si indica anche l'ora, vale l'ora esatta) | `?endDate=2026-12-31` |
| `user` | solo gli intervalli di un utente | `?user=ID` |
| `page`, `limit` | paginazione (default 1 e 50, massimo 100) | `?page=2&limit=10` |

I filtri si combinano. Con `startDate` **e** `endDate` si ottengono gli intervalli compresi nel periodo.
Le date senza fuso orario sono in **UTC** (`2026-10-31` = 31 ottobre, ora di Greenwich).
La risposta contiene l'header **`X-Total-Count`** con il numero totale di risultati (prima della paginazione).
I parametri sconosciuti o non validi restituiscono `400`.

## Esempi

### Creare un utente
```http
POST /api/users
Content-Type: application/json

{ "email": "andrea@example.com", "name": "Andrea", "surname": "Viani" }
```
```http
HTTP/1.1 201 Created
Location: /api/users/6ac65df0d4948553d3547b03

{ "id": "6ac65df0d4948553d3547b03", "email": "andrea@example.com", "name": "Andrea", "surname": "Viani",
  "createdAt": "2026-10-07T14:57:52.966Z", "updatedAt": "2026-10-07T14:57:52.966Z" }
```

### Creare un intervallo con un obiettivo
```http
POST /api/intervals
Content-Type: application/json

{ "startDate": "2026-10-01", "endDate": "2026-10-31",
  "user": "6ac65df0d4948553d3547b03", "goals": ["6ac65dcde406f23b59f03e59"] }
```
```http
HTTP/1.1 201 Created
Location: /api/intervals/6ac65df1d4948553d3547b05

{ "id": "6ac65df1d4948553d3547b05", "user": "6ac65df0d4948553d3547b03",
  "startDate": "2026-10-01T00:00:00.000Z", "endDate": "2026-10-31T00:00:00.000Z",
  "goals": [ { "id": "6ac65dcde406f23b59f03e59", "title": "Meditare 10 minuti al giorno",
               "category": "mindfulness", "coins": 10, "description": "..." } ] }
```

### Associare un altro obiettivo
```http
PUT /api/intervals/6ac65df1d4948553d3547b05/goals/6ac65dcde406f23b59f03e58
```
→ `200 OK` con l'intervallo aggiornato. Ripeterla non crea duplicati.

### Filtrare
```http
GET /api/intervals?goals=6ac65dcde406f23b59f03e59&startDate=2026-10-01&endDate=2026-12-31
```

### Formato degli errori
Tutti gli errori hanno la stessa forma:
```json
{ "error": { "status": 400, "message": "Dati non validi",
             "details": [ { "field": "endDate", "message": "La data di fine non può precedere la data di inizio" } ] } }
```

## Sicurezza

- **Validazione** di ogni input con schemi **Zod**: i tipi sono controllati (un oggetto al posto di una stringa viene rifiutato), i campi sconosciuti vengono respinti, le date devono esistere (`2026-02-31` è rifiutata).
- **NoSQL injection**: operatori come `{"$ne": null}` nel corpo o `?user[$ne]=x` nell'URL sono rifiutati dalla validazione (400); in più Mongoose gira con `sanitizeFilter: true`, che neutralizza gli operatori nei filtri.
- **Helmet** (header di sicurezza), limite di 10 KB al corpo, `x-powered-by` disattivato.
- Gli errori imprevisti non rivelano dettagli interni.
