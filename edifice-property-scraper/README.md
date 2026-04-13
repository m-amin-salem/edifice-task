# Edifice property listings — scraper and API

Lightweight tooling for a trial brief: scrape public property listings from [Repossessed Houses For Sale — Properties](https://repossessedhousesforsale.com/properties/), persist them as JSON, and serve them through a small Express API with optional filters.

## What’s included

| Part | Role |
|------|------|
| **Python scraper** (`scraper/scrape.py`) | Fetches listing pages, extracts **title**, **price**, **location**, and **link**, deduplicates, writes **`data/listings.json`**. |
| **Express API** (`api/server.js`) | Reads `data/listings.json` and exposes **`GET /api/listings`** with query filters. |

The brief asks for `listings.json`; this repo keeps it under **`data/listings.json`** so generated data stays in one folder. The API is already pointed at that path.

### Scraper behaviour

- Follows a few pagination URLs (lightweight cap) and merges results.
- Keeps only links that match a real listing path: `/properties/<numeric-id>/`.
- Prefers **UK postcodes parsed from the title** for `location`, so values stay aligned with each property.

### API

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Simple `{ "status": "ok" }` check. |
| `GET /api/listings` | Returns `{ total, filters, data }` where `data` is the listing array. |

**Query parameters for `/api/listings`**

| Parameter | Effect |
|-----------|--------|
| `minPrice` | Include listings whose `price` is a number and `>= minPrice`. |
| `maxPrice` | Include listings whose `price` is a number and `<= maxPrice`. |
| `location` | Case-insensitive substring match on `location` **or** `title`. |

Invalid `minPrice` / `maxPrice` values return **400** with a short JSON error.

## Requirements

- **Python** 3.10+
- **Node.js** 18+

## Project layout

```
.
├── scraper/
│   ├── scrape.py
│   └── requirements.txt
├── api/
│   ├── package.json
│   └── server.js
├── data/
│   └── listings.json    # created when you run the scraper
├── README.md
└── .gitignore
```

## Setup and run

### 1. Scrape and generate JSON

From the repository root:

```bash
pip install -r scraper/requirements.txt
python scraper/scrape.py
```

This creates (or overwrites) `data/listings.json`.

### 2. Start the API

```bash
cd api
npm install
npm start
```

Default base URL: `http://localhost:3000` (override with `PORT` if needed).

### 3. Example requests

```bash
curl "http://localhost:3000/api/listings"
curl "http://localhost:3000/api/listings?minPrice=100000&maxPrice=250000"
curl "http://localhost:3000/api/listings?location=Hull"
```

If `data/listings.json` is missing or invalid, the API responds with an empty `data` array and logs an error to the console.

## Notes

- **Robots and terms:** use only for permitted, ethical scraping; the target site may change markup, which can require selector updates.
- **Fresh data:** re-run the scraper when you need up-to-date listings; the API reads the file on each request (no in-memory cache).
