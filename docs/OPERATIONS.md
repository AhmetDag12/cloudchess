# Accounts and operations

## Accounts

CloudChess supports email and password accounts, legacy username migration, leftover account-code migration, and Google sign-in on the web. The Android build offers email/password sign-in and reset. WebView cannot complete Google's browser sign-in flow. The browser and app keep separate sessions.

New accounts register with email, password, and an optional display name. A verification message is sent after registration. Play is allowed before verification. Password-reset mail is sent only to a verified address. Forgot-password always returns the same generic message. Reset links use a URL hash, expire after one hour, work once, and revoke sessions.

Existing username/password accounts are not deleted. On the next sign-in they add and verify an email. Google-only accounts keep Google. To preserve a leftover account-code profile, choose **Add sign-in method** when signed in or **Migrate my old account** with the old code, then attach email or Google. Linking a method retires the code and preserves identity, rating, games and friends. Creating a new account leaves the old profile separate. The Google identity is matched by stable subject ID. New email accounts do not receive a recovery code. Admin sign-in still uses the `ADMIN_ACCOUNT_CODES` secret. Titles are assigned by administrators.

### Email sending

Public verification and reset mail is sent with [Resend](https://resend.com). Add `cloudchess.online` in the Resend dashboard and copy the exact DNS records from the domain’s Records tab into Cloudflare DNS. Typical records are an SPF MX/TXT or CNAME set on `send`, a DKIM TXT at `resend._domainkey`, and a DMARC TXT at `_dmarc` after verification. Keep those records DNS-only in Cloudflare. See [Resend on Cloudflare](https://resend.com/docs/dashboard/domains/cloudflare) and [add a domain](https://resend.com/docs/add-a-domain). Store the API key with `npx wrangler secret put RESEND_API_KEY`; never commit it. Keep `EMAIL_FROM` on the verified domain. Local development logs mail when the key is absent or `EMAIL_DEV_LOG=1`. Do not set `EMAIL_DEV_LOG` in production.

### Web authentication

1. Register a web client in [Google Cloud Console](https://console.cloud.google.com/auth/clients). Add the exact JavaScript origins of the sites you operate. Add test users if the project is in testing.
2. For Google Identity Services, save the public client ID under **Admin → Site settings**. Removing it can prevent existing users from signing in.
3. Redirect OAuth requires both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the API Worker. Use the provider's secret manager. The server ID takes precedence over the dashboard setting. Keep local values in `worker/.dev.vars`. The browser must never receive a secret.
4. Register each redirect URI including its trailing slash, for example `https://cloudchess.online/`. Match `ALLOWED_ORIGINS` without trailing slashes. Use a separate development client. Sign out and back in with a test account to check identity and rating continuity.

## Device data

IndexedDB stores games, repertoires and study notebooks. When migration is waiting on older tabs, close them and refresh. Clearing storage deletes local work. Backups from earlier versions may contain only 500 games. Use merge when importing those into a larger archive. Sign in to the intended account before restoring a practice queue. The app's Android document picker writes backups to a location chosen by the user.

## Health and recovery

The admin system view refreshes every 30 seconds while visible, or every 5 seconds during a backup. Request counts, rate limits, error percentages and response times are local to a Worker instance. Check Cloudflare usage for account totals. A sleeping hub loses in-memory counters. When enabling Turnstile, pair the web build's public site key with the Worker's secret.

At 03:00 UTC the scheduled job copies player progress and site settings into RecoveryVault. Players are read in groups, so records can represent different times. Seven daily and two completed manual copies are retained in the same Cloudflare account.

Before restoring, check the latest completed copy's timestamp and player count. Take a manual backup if possible. For an individual restore, verify the player ID and wait until the current game ends. Restoring site settings can change Google configuration and maintenance mode. Confirm with your own admin credentials and verify the audit log and resulting profile or settings. This operation preserves sessions, credentials, permissions, game records and moderation decisions. Deleted accounts stay deleted.

For a wider incident, pause writes, identify affected objects and UTC timestamps and save the current bookmark before [point-in-time recovery](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/). A full rollback may restore revoked sessions or privileges. Revoke them again and verify hub and room consistency before resuming traffic.

[Turkish account guide](../HESAPLAR.md) · [Turkish operations notes](../ISLETIM.md)
