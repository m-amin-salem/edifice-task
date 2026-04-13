# Hidden Deals WordPress Admin Dashboard

This project is a trial-task submission that demonstrates how a React-based admin dashboard can be embedded inside the WordPress admin area via a custom plugin.

## Features

- Custom WordPress admin menu item: **Hidden Deals**
- React admin dashboard rendered inside WordPress admin
- Fetches property listings from:
  - `GET /api/listings`, or
  - fallback mock data if the API is unavailable
- Sortable table
- Basic filters:
  - location/title search
  - minimum price
  - maximum price

---

## Tech Stack

- **WordPress / PHP**
- **React**
- **Vite**
- **Express API** from Question 1

---

## How It Works
1. The WordPress plugin adds a custom admin page using add_menu_page().
2. The plugin enqueues the built React bundle using wp_enqueue_script() and wp_enqueue_style().
3. The React app mounts into a root div on the admin page.
4. The React app fetches property listings from the Node.js API endpoint.

## Project Structure

```bash
.
├── wordpress-plugin/
│   └── hidden-deals-dashboard/
│       ├── hidden-deals-dashboard.php
│       └── build/
│           ├── index.js
│           └── index.css
├── react-admin-app/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Setup

1. Run the API. Make sure the listings API is running locally: http://localhost:3000/api/listings

2. Build the React app
- From react-admin-app/:
```bash
npm install
npm run build
```

- Copy the generated files from:
```bash
react-admin-app/dist/
```
to:
```bash
wordpress-plugin/hidden-deals-dashboard/build/
```

3. Install the WordPress plugin
Copy the folder:
```bash
wordpress-plugin/hidden-deals-dashboard/
```
into your WordPress plugins directory:
```bash
wp-content/plugins/
```

4. Activate the plugin

In WordPress Admin:
- Go to Plugins
- Activate Hidden Deals Dashboard

5. Open the dashboard

In WordPress Admin:
- Click Hidden Deals


## Notes
- If the API is unavailable, the dashboard falls back to mock data so the interface still works for demo purposes.
- The API base URL is currently set to http://localhost:3000.