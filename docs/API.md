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

## Authentication (Phase 4)

Laravel Sanctum **API tokens**. Send `Authorization: Bearer <token>` on protected routes. Tokens expire after 7 days (`SANCTUM_EXPIRATION_MINUTES`).

| Endpoint | Auth | Body | Success |
|---|---|---|---|
| `POST /register` | – | `name, email, password, password_confirmation` | **201** `{data: {user: {id,name,email}, token}}` |
| `POST /login` | – | `email, password` | **200** same shape |
| `POST /logout` | ✔ | – | **204**; the token used is revoked |
| `GET /user` | ✔ | – | `{data: {id,name,email}}` |

- Passwords need at least 8 characters, including letters and numbers. They're stored hashed (bcrypt).
- Wrong email or password → **422** with the same generic message either way (`errors.email`).
- Login and register are limited to **5 attempts per minute per email + IP** → **429**.
- Missing, invalid, expired or revoked token → **401** `{"message": "Unauthenticated."}`.

## Cart (Phase 4) — all routes need a token

| Endpoint | Body | Notes |
|---|---|---|
| `GET /cart` | – | The user's cart (created on first use) |
| `POST /cart/items` | `offer_id, quantity? (1–10)` | **201**; adding the same offer again increases its quantity. **A `price` field is ignored.** |
| `PATCH /cart/items/{id}` | `quantity (1–10)` | Another user's item id → **404** |
| `DELETE /cart/items/{id}` | – | Another user's item id → **404** |

Every response is the full, recalculated cart:
```json
{"data": {
  "items": [{"id": 1, "quantity": 3,
    "product": {"slug": "...", "title": "Elden Ring", "image_url": "...", "platform": {...}, "region": {...}},
    "offer": {"id": 1, "seller": {"name": "PixelVault", "slug": "pixelvault"}, "unit_price": "34.79", "currency": "EUR"},
    "stock": 4, "max_quantity": 4, "line_total": "104.37", "issue": null}],
  "summary": {"items_count": 3, "subtotal": "104.37", "currency": "EUR", "can_checkout": true}}}
```
- `issue` is `inactive` (offer paused), `sold_out`, `low_stock` (fewer keys than the quantity) or `null`. Lines with an issue aren't counted in the `subtotal`, and they set `can_checkout` to `false`.
- Business-rule errors return **422**: "This offer is no longer available.", "This offer is sold out.", "Only N keys left for this offer.", or the per-order maximum of 10.

## Checkout (Phase 5) — needs a token

`POST /checkout` `{ "simulate": "success" | "decline" }` (**demo payment only**: no card data, no real provider). The separate `/payments/simulate` endpoint from the original plan is part of this call (DECISIONS D3). Limited to 10 attempts per minute.

The server takes the items from the user's cart, re-reads prices from the database, locks the needed keys, creates the order and payment, and delivers the keys, all in **one transaction**.

| Status | Meaning | Body |
|---|---|---|
| **201** | Paid. Keys delivered; cart emptied | `{data: Order}` (keys included) |
| **402** | Simulated decline. A failed order + payment are recorded, no key is sold, and the cart is kept | `{message, data: Order}` (no keys) |
| **409** | A line sold out or was paused meanwhile. **Nothing is saved** | `{message}` |
| **422** | Empty cart or invalid `simulate` | `{message, errors?}` |

## Orders (Phase 5) — needs a token

| Endpoint | Notes |
|---|---|
| `GET /orders?page=` | The user's orders, newest first, 10 per page: `{id, status, total, currency, created_at, items_count, titles[]}`. No keys. |
| `GET /orders/{id}` | Full order. Another user's order → **404**. |

```json
{"data": {"id": 42, "status": "paid", "total": "18.29", "currency": "EUR",
  "created_at": "...", "paid_at": "...",
  "payment": {"provider": "demo", "status": "succeeded", "reference": "DEMO-PAY-…", "failure_reason": null},
  "items": [{"id": 42, "product_title": "Minecraft", "product_slug": "minecraft-xbox-live-global", "image_url": "…",
    "platform_name": "Xbox Live", "region_name": "Global", "seller_name": "LootLane",
    "unit_price": "18.29", "quantity": 1, "line_total": "18.29",
    "keys": [{"id": 123, "code": "DEMO-S65IB-KO5MC-TMJAK-MDERJ"}]}]}}
```
`keys` is only filled for `paid` orders. `unit_price` and the names are a snapshot taken at purchase time.

## Cross-cutting behaviour (Phase 6)
- **Rate limits:** 120 requests/min per user or IP (`X-RateLimit-Limit` / `X-RateLimit-Remaining` headers), login/register 5/min, checkout 10/min. Going over returns **429**.
- **Security headers** on every response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, plus `Cache-Control: no-store, private` for authenticated requests.
- **Errors in production** (`APP_DEBUG=false`) contain only a message, never stack traces or SQL.
