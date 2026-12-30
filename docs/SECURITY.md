# OmniQA 2.0 — Security Policies

## 1. SSRF Protection (`backend/security.py`)

- **Allowed Schemes**: Only `http` and `https`. Schemes such as `file://`, `javascript:`, and `data:` are rejected.
- **Blocked IPv4 Ranges**:
  - `127.0.0.0/8` (Loopback)
  - `10.0.0.0/8` (Private Class A)
  - `172.16.0.0/12` (Private Class B)
  - `192.168.0.0/16` (Private Class C)
  - `169.254.0.0/16` (Link-local / Cloud metadata)
  - `224.0.0.0/4` (Multicast), `240.0.0.0/4` (Reserved), `0.0.0.0/8`, `255.255.255.255/32`
- **DNS Resolution Validation**: Hostnames are resolved via `socket.getaddrinfo()`; if the resolved IPv4 address falls in a blocked range, the URL is rejected.

## 2. Destructive Action Detection

`security.is_destructive_action()` and `GuardrailEngine._check_destructive()` flag actions matching high-risk patterns (`delete.*all`, `remove.*user`, `destroy`, `transfer.*fund`, `purchase.*item`, `place.*order`, `cancel.*subscription`, `expunge`) or button labels containing `delete`, `remove`, `destroy`, or `cancel`. Flagged actions require explicit human approval (`REQUIRE_APPROVAL`) bound to a deterministic `ActionProposal.to_hash()` one-time token with a 300-second expiration.

## 3. Secret Redaction

`security.redact_secrets()` masks `password`, `api_key`/`api-key`, `token`, and `secret` values with `***REDACTED***`. `security.sanitize_for_display()` strips non-printable control characters and truncates oversized strings.

## 4. `DEV_MODE` Considerations

- Setting `DEV_MODE=true` in `.env` allows `localhost`, `127.0.0.1`, and `0.0.0.0` in `validate_url()` and `GuardrailEngine` for local test fixtures (e.g., `http://localhost:3000`).
- **Production rule**: Never enable `DEV_MODE=true` in production or internet-facing deployments.
