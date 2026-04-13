import React, { useEffect, useMemo, useState } from "react";

const mockListings = [
  {
    title: "4 bedroom detached house for sale in Chapel Fields, Coniston, HU11",
    price: 310000,
    location: "HU11",
    link: "https://example.com/property-1"
  },
  {
    title: "2 bedroom semi-detached bungalow for sale in Inmans Road, Hedon, HU12",
    price: 175000,
    location: "HU12",
    link: "https://example.com/property-2"
  },
  {
    title: "3 bedroom terraced house for sale in Liverpool",
    price: 220000,
    location: "Liverpool",
    link: "https://example.com/property-3"
  }
];

function formatPrice(value) {
  if (typeof value !== "number") return "N/A";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0
  }).format(value);
}

export default function App() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [locationFilter, setLocationFilter] = useState("");
  const [minPriceFilter, setMinPriceFilter] = useState("");
  const [maxPriceFilter, setMaxPriceFilter] = useState("");

  const [sortKey, setSortKey] = useState("price");
  const [sortDirection, setSortDirection] = useState("asc");

  useEffect(() => {
    async function fetchListings() {
      try {
        const endpoint =
          window.HiddenDealsConfig?.listingsEndpoint ||
          "http://localhost:3000/api/listings";

        const response = await fetch(endpoint);

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const result = await response.json();
        const records = Array.isArray(result) ? result : result.data;

        if (!Array.isArray(records)) {
          throw new Error("Unexpected API response format");
        }

        setListings(records);
      } catch (err) {
        console.warn("Falling back to mock data:", err.message);
        setError("API unavailable. Showing mock data instead.");
        setListings(mockListings);
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, []);

  function handleSort(column) {
    if (sortKey === column) {
      setSortDirection(prev => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(column);
    setSortDirection("asc");
  }

  const filteredAndSortedListings = useMemo(() => {
    let results = [...listings];

    if (locationFilter.trim()) {
      const q = locationFilter.trim().toLowerCase();
      results = results.filter(item =>
        String(item.location || "").toLowerCase().includes(q) ||
        String(item.title || "").toLowerCase().includes(q)
      );
    }

    if (minPriceFilter !== "") {
      const min = Number(minPriceFilter);
      if (Number.isFinite(min)) {
        results = results.filter(item => typeof item.price === "number" && item.price >= min);
      }
    }

    if (maxPriceFilter !== "") {
      const max = Number(maxPriceFilter);
      if (Number.isFinite(max)) {
        results = results.filter(item => typeof item.price === "number" && item.price <= max);
      }
    }

    results.sort((a, b) => {
      let aValue = a[sortKey];
      let bValue = b[sortKey];

      if (sortKey === "title" || sortKey === "location") {
        aValue = String(aValue || "").toLowerCase();
        bValue = String(bValue || "").toLowerCase();
      }

      if (aValue == null) return 1;
      if (bValue == null) return -1;

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return results;
  }, [listings, locationFilter, minPriceFilter, maxPriceFilter, sortKey, sortDirection]);

  if (loading) {
    return <div className="hd-card">Loading listings...</div>;
  }

  return (
    <div className="hd-dashboard">
      <div className="hd-card">
        <div className="hd-toolbar">
          <input
            type="text"
            placeholder="Filter by location or title"
            value={locationFilter}
            onChange={e => setLocationFilter(e.target.value)}
          />

          <input
            type="number"
            placeholder="Min price"
            value={minPriceFilter}
            onChange={e => setMinPriceFilter(e.target.value)}
          />

          <input
            type="number"
            placeholder="Max price"
            value={maxPriceFilter}
            onChange={e => setMaxPriceFilter(e.target.value)}
          />
        </div>

        {error && <div className="hd-alert">{error}</div>}

        <div className="hd-summary">
          Showing <strong>{filteredAndSortedListings.length}</strong> listing(s)
        </div>

        <div className="hd-table-wrapper">
          <table className="hd-table">
            <thead>
              <tr>
                <th onClick={() => handleSort("title")}>
                  Title {sortKey === "title" ? (sortDirection === "asc" ? "↑" : "↓") : ""}
                </th>
                <th onClick={() => handleSort("price")}>
                  Price {sortKey === "price" ? (sortDirection === "asc" ? "↑" : "↓") : ""}
                </th>
                <th onClick={() => handleSort("location")}>
                  Location {sortKey === "location" ? (sortDirection === "asc" ? "↑" : "↓") : ""}
                </th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedListings.length === 0 ? (
                <tr>
                  <td colSpan="4" className="hd-empty">
                    No listings found.
                  </td>
                </tr>
              ) : (
                filteredAndSortedListings.map((item, index) => (
                  <tr key={`${item.link}-${index}`}>
                    <td>{item.title || "N/A"}</td>
                    <td>{formatPrice(item.price)}</td>
                    <td>{item.location || "N/A"}</td>
                    <td>
                      {item.link ? (
                        <a href={item.link} target="_blank" rel="noreferrer">
                          View Details
                        </a>
                      ) : (
                        "N/A"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}