# Security Policy

## Supported Versions
Only the latest release on `main` receives active security patches.

## Core Database & API Protections
- **MongoDB / Mongoose Hardening**: Enforces `strictQuery` and `sanitizeFilter` alongside `express-mongo-sanitize` and explicit field whitelisting on all mutations.
- **Zero Anonymous Data Exposure**: All trip, AI, flight alert, SMS reminder, PDF export, and payment routes enforce JWT authentication (`authMiddleware`) and strict `user` ownership filtering (`_id` + `user`).
- **Cryptographic Verification**: Passwords use 12-round bcrypt hashing, OTP codes are stored as SHA-256 digests with `timingSafeEqual` checks, and Razorpay signatures use constant-time HMAC verification.

## Reporting a Vulnerability
Please report suspected security vulnerabilities privately to `support.packwise@gmail.com` rather than opening a public issue.

