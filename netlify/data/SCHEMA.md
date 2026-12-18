# Netlify Blobs data model

Store name: `qwerosy-v4`

## `admin/account`

```json
{
  "password_hash": "$2b$12$...",
  "created_at": "ISO-8601 timestamp",
  "migrated_from_env": false
}
```

The `migrated_from_env` field is optional. The password itself is never stored.

## `site/cards`

JSON array compatible with the legacy `storage/cards.json` records:

```json
[
  {
    "slug": "pulse",
    "name": "Pulse",
    "description": "Project description",
    "logo": "",
    "category": "dev",
    "created_at": "ISO-8601 timestamp"
  }
]
```

The Netlify panel can add/delete card metadata and links. It cannot extract uploaded ZIPs into the deployed static site. Add new project source files through Git and deploy them first.

## `audit/events/<timestamp>-<uuid>`

One JSON blob per event; the timestamp prefix makes listing orderable. Retain the newest 500.

```json
{
  "created_at": "ISO-8601 timestamp",
  "ip_hash": "HMAC-SHA256 digest",
  "event_type": "page_view",
  "page_path": "/",
  "target": null,
  "query_value": null,
  "user_agent": "truncated user-agent"
}
```

`ip_hash` is keyed using a key derived from `QWEROSY_SESSION_SECRET`; raw client IP is not stored. Event creation requires signed consent.

## `ratelimit/<bucket>/<ip-hmac>`

Array of request timestamps in milliseconds. Keys are bucketed by endpoint and a keyed IP digest; no raw IP is used in the key.

## `cache/cve/<key>`

One-hour NVD/EPSS cache entry:

```json
{
  "expires": 1790000000000,
  "data": {
    "ok": true,
    "mode": "detail",
    "nvd": {},
    "epss": null,
    "cached": false
  }
}
```

## Legacy SQL mapping

`site_audit_events` columns map as follows:

| SQL column | Blob field |
|---|---|
| `created_at` | `created_at` |
| `ip_hash` | `ip_hash` |
| `event_type` | `event_type` |
| `page_path` | `page_path` |
| `target` | `target` |
| `query_value` | `query_value` |
| `user_agent` | `user_agent` |
| auto-increment `id` | timestamp + UUID Blob key |
| SQL indexes | Blob key prefix + timestamp sorting |
