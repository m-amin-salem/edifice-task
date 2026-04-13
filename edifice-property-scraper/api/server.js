const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Allow WordPress local site to call this API
app.use(cors({
  origin: true
}));

const DATA_FILE = path.join(__dirname, "..", "data", "listings.json");

function loadListings() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Failed to read listings.json:", error.message);
    return [];
  }
}

app.get("/api/listings", (req, res) => {
  const { minPrice, maxPrice, location } = req.query;
  let listings = loadListings();

  if (minPrice !== undefined) {
    const min = Number(minPrice);
    if (!Number.isFinite(min)) {
      return res.status(400).json({ error: "minPrice must be a valid number" });
    }
    listings = listings.filter(item => typeof item.price === "number" && item.price >= min);
  }

  if (maxPrice !== undefined) {
    const max = Number(maxPrice);
    if (!Number.isFinite(max)) {
      return res.status(400).json({ error: "maxPrice must be a valid number" });
    }
    listings = listings.filter(item => typeof item.price === "number" && item.price <= max);
  }

  if (location) {
    const q = String(location).trim().toLowerCase();
    listings = listings.filter(item =>
      String(item.location || "").toLowerCase().includes(q) ||
      String(item.title || "").toLowerCase().includes(q)
    );
  }

  res.json({
    total: listings.length,
    data: listings
  });
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});