# Security Policy

## Supported Versions

Only the latest release on `main` receives security updates.

## Reporting a Vulnerability

If you discover a security vulnerability in NoticeDecoder (for example XSS, file-validation bypass, SSRF, CSP bypass, or secret exposure), **do not open a public GitHub Issue**.

Instead, please report it privately to the repository maintainer via GitHub Security Advisories (`Security` tab -> `Report a vulnerability`) or direct private contact with:

1. A clear description of the vulnerability and potential impact.
2. Minimal reproduction steps or proof-of-concept payload.
3. Affected endpoint(s) or file path(s).

We aim to acknowledge reports within 48 hours and release a verified fix promptly.

## Security Guarantees in This Codebase

- **Zero Persistent Document Storage**: Uploaded PDFs and photos are processed strictly in RAM via `multer.memoryStorage()` and never written to disk.
- **Strict File Verification**: Both MIME/extension allowlists and binary magic-number signatures (`fileValidator.js`) are enforced up to 8 MB.
- **CSP & Security Headers**: Configured via `helmet` with explicit directives in `server/src/middleware/security.js`.
- **Sanitized Errors**: Central `errorHandler` strips stack traces and API keys from HTTP responses.
