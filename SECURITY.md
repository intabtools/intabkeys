# Security policy

InTab Keys processes typing practice locally in the browser with no backend processing, accounts, or telemetry. If you discover a security or privacy issue, please report it privately before disclosing it publicly.

## How to report

Do not open a public GitHub issue for security vulnerabilities.

### GitHub private reporting (preferred)

1. Open the **Security** tab of `intabtools/intabkeys`.
2. Select **Report a vulnerability**.
3. Include reproduction steps, affected browser/version, and impact.

### Email

Email **intabtools@gmail.com** with `Security` in the subject line.

## What is in scope

- Any code or dependency that transmits typed text, custom code, preferences, or history externally
- Analytics, tracking, or unapproved third-party runtime requests
- Weakening the `Content-Security-Policy` or security headers in `public/_headers`
- Cross-site scripting (XSS) via custom text, custom code, syntax highlighting, or imported backups
- Known vulnerabilities in bundled or development dependencies

## Response expectations

We aim to acknowledge reports within 7 days and address confirmed issues promptly.

## Official distribution

- **Web app:** [https://keys.intabtools.in](https://keys.intabtools.in)
- **Repository:** [https://github.com/intabtools/intabkeys](https://github.com/intabtools/intabkeys)

Only the latest released version is supported.
