# Miracl OIDC + Custom User Verification Setup

This project uses Miracl Trust as the OIDC identity provider with custom user verification. The app sends its own verification emails instead of using Miracl's built-in email verification.

## Required Environment Variables

Copy `.env.dist` to `.env` and fill in at least:

```bash
# Application
APP_DOMAIN=https://your-domain.com  # or http://localhost:8030 for local dev
APP_PORT=8030
SESSION_SECRET=...

# Miracl OIDC
MIRACL_ISSUER_BASE_URL=https://<your-project>.miracl.io
MIRACL_CLIENT_ID=...
MIRACL_SECRET=...
MIRACL_PROJECT_ID=...
MIRACL_SERVICE_ACCOUNT_TOKEN=...

# Email / SMTP (without this, emails are logged to the console)
SMTP_HOST=...
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
EMAIL_FROM=...
```

## Miracl Trust Portal Configuration

1. Create an OIDC client in the Miracl Trust Portal.
2. Register the redirect URI: `https://your-domain.com/auth/callback`.
3. Go to **Configuration → User Verification**.
4. Set **Verification Method** to `Custom`.
5. Set **Custom Verification URL** to `https://your-domain.com/verify`.
6. Save the configuration and wait for propagation (usually under a minute).

## How the Flow Works

1. User clicks **Login** → app redirects to Miracl `/authorize`.
2. Miracl shows the login page. User enters an email address.
3. If the device is not registered for that user, Miracl shows a "Register this device" interstitial with a **Start Verification** button.
4. Clicking **Start Verification** redirects to the **Custom Verification URL** (`/verify`). Miracl usually appends `?user_id=<email>`, but in some flows (e.g. "sign in as a different user") the parameter may be missing.
5. The `/verify` page sends a verification email containing a confirmation link.
6. User clicks the link → lands on `/verify/confirm`, which submits the confirmation via JavaScript POST to avoid email-client pre-fetchers (Gmail, Outlook Safe Links) consuming the single-use code.
7. The app calls Miracl's `/verification` API with `delivery: "no"` to obtain the Miracl enrollment URL.
8. User is redirected to the Miracl enrollment URL to set up a PIN.
9. After PIN setup, Miracl redirects to `/auth/callback` with an authorization code.
10. The app exchanges the code for ID/access tokens and creates a local session.

## Key Files

- `oidc.js` — OIDC discovery, `/auth/login`, `/auth/callback`, and custom `client_secret_basic` auth that sends the client secret without URL-encoding (required by Miracl).
- `controllers/verify.js` — `/verify` page, email sending, confirmation landing page, and Miracl verification API call.
- `helpers/miracl.js` — authenticated backend call to `POST /verification`.
- `helpers/email.js` — SMTP transport with console fallback when SMTP is not configured.
- `routes/verify.js` — `/verify` route definitions.
- `views/users/verify*.ejs` — verification UI pages.

## Important Notes

- Miracl's token endpoint requires `client_secret_basic` **without** URL-encoding the client ID or secret. The default `openid-client` behavior URL-encodes characters like `-` and `_`, which causes Miracl to return `invalid_token`. `oidc.js` overrides this with a custom `miraclClientSecretBasic` function.
- The OIDC `state` stored in the session is passed to the Miracl `/verification` API so the final `/auth/callback` can be validated.
- If the user reaches `/verify` without a `user_id` query parameter, the page renders an email input so the user can enter it manually.
- When testing locally, use the same `APP_DOMAIN` (e.g. `http://localhost:8030`) in both the app and the Miracl portal redirect URI / Custom Verification URL settings.
