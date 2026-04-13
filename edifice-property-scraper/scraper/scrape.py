import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup, Tag

BASE_URL = "https://repossessedhousesforsale.com"
START_URL = f"{BASE_URL}/properties/"
OUTPUT_FILE = Path("data/listings.json")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36"
    )
}

TITLE_KEYWORD = "for sale"
PROPERTY_PATH_PATTERN = re.compile(r"^/properties/\d+$", re.I)
UK_POSTCODE_PATTERN = re.compile(r"\b([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})\b", re.I)
FALLBACK_LOCATION_PATTERN = re.compile(
    r"\b([A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}|[A-Z]{1,2}\d{1,2}[A-Z]?)\b",
    re.I,
)
PRICE_PATTERN = re.compile(r"\b\d{2,3}(?:,\d{3})+\b")


def clean_text(value: Optional[str]) -> str:
    """Normalize whitespace and trim text."""
    return re.sub(r"\s+", " ", value or "").strip()


def parse_price(value: Optional[str]) -> Optional[int]:
    """Convert a price-like string such as '310,000' into 310000."""
    if not value:
        return None

    digits = re.sub(r"[^\d]", "", value)
    return int(digits) if digits else None


def is_property_link(title: str, href: str) -> bool:
    """Return True only for real property detail links."""
    if not title or TITLE_KEYWORD not in title.lower():
        return False

    parsed = urlparse(href)
    path_only = (parsed.path or href).split("?")[0].strip()

    if not path_only.startswith("/"):
        path_only = "/" + path_only.lstrip("/")

    return bool(PROPERTY_PATH_PATTERN.match(path_only.rstrip("/")))


def extract_card_text(anchor: Tag, levels: int = 3) -> str:
    """
    Walk up a few parent levels and keep the largest text block.
    This helps us capture nearby title / location / price content.
    """
    card_text = ""
    current = anchor.parent

    for _ in range(levels):
        if current is None:
            break

        text = clean_text(current.get_text(" ", strip=True))
        if len(text) > len(card_text):
            card_text = text

        current = current.parent

    return card_text


def extract_location(title: str, card_text: str) -> Optional[str]:
    """
    Prefer postcode from title first because it is usually more specific.
    Fallback to card text, then fallback to title suffix after 'in'.
    """
    title_matches = UK_POSTCODE_PATTERN.findall(title)
    if title_matches:
        return clean_text(title_matches[-1].upper())

    postcode_match = FALLBACK_LOCATION_PATTERN.search(card_text)
    if postcode_match:
        return clean_text(postcode_match.group(1).upper())

    if " in " in title.lower():
        return clean_text(title.split(" in ", 1)[-1])

    return None


def extract_price(card_text: str) -> Optional[int]:
    """Extract and normalize the first price-like value from nearby card text."""
    match = PRICE_PATTERN.search(card_text)
    return parse_price(match.group(0) if match else None)


def parse_listing_from_anchor(anchor: Tag) -> Optional[Dict[str, Any]]:
    """Build one listing object from an anchor tag if it represents a property card."""
    title = clean_text(anchor.get_text(" ", strip=True))
    href = anchor.get("href", "").split("#")[0].strip()

    if not is_property_link(title, href):
        return None

    link = urljoin(BASE_URL, href)
    card_text = extract_card_text(anchor)

    return {
        "title": title,
        "price": extract_price(card_text),
        "location": extract_location(title, card_text),
        "link": link,
    }


def extract_listing_cards(soup: BeautifulSoup) -> List[Dict[str, Any]]:
    """Extract all property listings from the current page."""
    listings: List[Dict[str, Any]] = []

    for anchor in soup.find_all("a", href=True):
        listing = parse_listing_from_anchor(anchor)
        if listing:
            listings.append(listing)

    return listings


def fetch_page(url: str) -> BeautifulSoup:
    """Download a page and return it as a BeautifulSoup object."""
    response = requests.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def scrape_page(url: str) -> Tuple[List[Dict[str, Any]], BeautifulSoup]:
    """Fetch one page and extract its listings."""
    soup = fetch_page(url)
    listings = extract_listing_cards(soup)
    return listings, soup


def find_next_page_url(soup: BeautifulSoup, current_url: str) -> Optional[str]:
    """Return the absolute URL of the next pagination page, if found."""
    next_link = soup.select_one("a.next.page-numbers[href]")
    if not next_link:
        return None

    return urljoin(current_url, next_link.get("href", "").strip())


def dedupe_listings(listings: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Remove duplicate listings based on title, price, location, and link."""
    unique: List[Dict[str, Any]] = []
    seen = set()

    for item in listings:
        key = (item["title"], item["price"], item["location"], item["link"])
        if key not in seen:
            seen.add(key)
            unique.append(item)

    return unique


def get_max_pages() -> Optional[int]:
    """Read MAX_PAGES from environment, if valid."""
    raw_value = os.getenv("MAX_PAGES", "").strip()
    if raw_value.isdigit() and int(raw_value) > 0:
        return int(raw_value)
    return None


def scrape_all_pages(start_url: str) -> Tuple[List[Dict[str, Any]], int]:
    """Iterate through paginated pages until the end or MAX_PAGES is reached."""
    all_listings: List[Dict[str, Any]] = []
    visited_pages = set()

    current_url = start_url
    page_num = 1
    max_pages = get_max_pages()

    while current_url and current_url not in visited_pages:
        if max_pages is not None and page_num > max_pages:
            print(f"Reached MAX_PAGES={max_pages}. Stopping early by configuration.")
            break

        visited_pages.add(current_url)

        try:
            listings, soup = scrape_page(current_url)
            all_listings.extend(listings)

            print(
                f"Page {page_num}: {current_url} -> "
                f"{len(listings)} listings (running total: {len(all_listings)})"
            )

            next_url = find_next_page_url(soup, current_url)
            if not next_url:
                print("No next page link found. Reached last page.")
                break

            current_url = next_url
            page_num += 1

        except Exception as exc:
            print(f"Failed to scrape {current_url}: {exc}")
            break

    return dedupe_listings(all_listings), len(visited_pages)


def save_listings(listings: List[Dict[str, Any]], output_file: Path) -> None:
    """Write listings to disk as formatted JSON."""
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, "w", encoding="utf-8") as file:
        json.dump(listings, file, indent=2, ensure_ascii=False)


def main() -> None:
	listings, page_count = scrape_all_pages(START_URL)
	save_listings(listings, OUTPUT_FILE)

	print(
		f"Saved {len(listings)} unique listings to {OUTPUT_FILE} "
		f"from {page_count} page(s)"
	)


if __name__ == "__main__":
  main()