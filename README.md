# Edifice Trial Task

This repository contains my submission for the Full-Stack Web Developer trial task.

The goal of this project is to demonstrate a simple end-to-end data pipeline that:

- extracts property listings from a public website
- structures the data into a usable format
- exposes it through an API
- and visualizes it inside a WordPress admin dashboard using React

This project focuses on clarity, modularity, and demonstrating how different layers of a full-stack system interact.

---

## High-Level Architecture

```text
Source Website
   ↓
Python Scraper
   ↓
listings.json
   ↓
Node.js API (Express)
   ↓
React Admin Dashboard
   ↓
WordPress Plugin (Admin Integration)
```

---

## Project Components

### 1. Scraper (`/scraper`)
- Python-based scraper using `requests` and `BeautifulSoup`
- Extracts:
  - title
  - price
  - location
  - link
- Outputs structured data into `data/listings.json`

---

### 2. API (`/api`)
- Node.js + Express microservice
- Reads data from `listings.json`
- Exposes:

```http
GET /api/listings
```

- Supports filtering via query parameters (price range, location)

---

### 3. React Admin Dashboard (`/react-admin-app`)
- Displays property listings in a table
- Includes:
  - sorting
  - basic filtering
- Fetches data from the API
- Includes mock-data fallback for demo stability

---

### 4. WordPress Plugin (`/wordpress-plugin`)
- Adds a custom admin menu item: **Hidden Deals**
- Embeds the React dashboard inside the WordPress admin area
- Uses:
  - `add_menu_page()`
  - `wp_enqueue_script()`
  - `wp_localize_script()`

---

## Key Idea

This project simulates how modern frontend tools (React) can be integrated into traditional platforms like WordPress, while consuming data from an external service.

---

## Notes

- Each component includes its own README with setup instructions
- The implementation is intentionally lightweight and file-based for the purpose of this task
- The system is designed to be modular and easily extensible

---

## Summary

This solution demonstrates:

- Web scraping and data extraction
- API design and filtering
- Frontend dashboard development with React
- Integration of modern frontend tools into WordPress

---

Thanks for reviewing!