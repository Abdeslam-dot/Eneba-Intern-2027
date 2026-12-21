# REST API reference

Base URL (local): `http://localhost:8000/api`. All responses are JSON.

**Money format:** money is always a **string with 2 decimals** (`"34.79"`), never a JSON number. This avoids floating-point rounding in JavaScript. Currency is EUR.

## Errors

| Status | When | Body |
|---|---|---|
| 404 | Unknown URL or product slug | `{"message": "Resource not found."}` |
| 422 | Invalid query/body parameters | `{"message": "...", "errors": {"field": ["..."]}}` |
| 401 | Missing/invalid token on protected routes (Phase 4) | `{"message": "Unauthenticated."}` |

## Product card (used by every list)

```json
{
  "id": 1, "slug": "elden-ring-steam-global", "title": "Elden Ring",
  "image_url": "http://localhost:8000/covers/elden-ring-steam-global.svg",
  "platform": {"name": "Steam", "slug": "steam"},
  "region": {"name": "Global", "code": "GLOBAL"},
  "category": {"name": "RPG", "slug": "rpg"},
  "price": {"amount": "34.79", "original_amount": null, "discount_percent": null, "currency": "EUR"},
  "offers_count": 3, "in_stock": true
}
```

- `price.amount`: the cheapest **active** offer that still has an **available key**. It's `null` when the product is sold out.
- `original_amount` / `discount_percent`: only set when that cheapest offer is discounted.
- `offers_count`: the number of sellers you can currently buy from.

## Catalog

### `GET /products`
Store listing.

| Param | Type | Notes |
|---|---|---|
| `q` | string ≤100 | Search (same engine as `/search`); default sort becomes `relevance` |
| `platform` | slug list | `steam,xbox-live` or `platform[]=steam&platform[]=xbox-live` |
| `region` | code list | `GLOBAL,EUROPE` |
| `category` | slug list | `rpg,gift-cards` |
| `min_price`, `max_price` | number ≥0 | Compared with `price.amount`; `max_price` ≥ `min_price` |
| `in_stock` | boolean | `1` hides sold-out products |
| `sort` | enum | `popular` (default), `price_asc`, `price_desc`, `newest`, `title`, `relevance` |
| `per_page` | 1–48 | default 24 |
| `page` | ≥1 | |

Response: `{ data: ProductCard[], links: {first,last,prev,next}, meta: {current_page,last_page,per_page,total,...} }`

### `GET /products/{slug}`
`{ data: ProductCard + { description } }`. Returns 404 if the slug is unknown.

### `GET /products/{slug}/offers`
Active offers only. In-stock offers come first, then the cheapest.
```json
{"data": [{"id": 1, "seller": {"name": "PixelVault", "slug": "pixelvault", "rating": "4.92"},
  "price": {"amount": "34.79", "original_amount": null, "discount_percent": null, "currency": "EUR"},
  "stock": 4, "in_stock": true}]}
```
Activation key codes are **never** part of this response.

### `GET /search?q=...&limit=8`
Quick results for the header search box (limit 1–20, default 8). The `q` parameter is required.
Response: `{ data: ProductCard[], meta: { query, count } }`.
For the full results page, use `GET /products?q=...` instead, which supports filters and pagination.

### `GET /filters`
Options for the store sidebar:
`{ data: { platforms[{name,slug,products_count}], regions[{name,code,products_count}], categories[...], price: {min,max,currency}, sorts[] } }`

## Homepage

| Endpoint | Content | Service |
|---|---|---|
| `GET /homepage` | Layout: active blocks in order `[{key,title,endpoint}]` | `homepage_sections` table |
| `GET /homepage/hero` | Banners `[{id,title,subtitle,image_url,cta:{label,url}}]` | `HeroBannerService` |
| `GET /homepage/best-sellers` | ProductCards ranked by units sold in **paid** orders | `BestSellersService` |
| `GET /homepage/deals` | Discounted ProductCards, biggest discount first | `DealsService` |
| `GET /homepage/new-arrivals` | Newest buyable ProductCards | `NewArrivalsService` |

Each block returns `{ data: [...], meta: { key, title } }`. The number of items comes from `homepage_sections.item_limit`.

## Search algorithm
See `backend/app/Services/SearchService.php` and DECISIONS.md D14.
