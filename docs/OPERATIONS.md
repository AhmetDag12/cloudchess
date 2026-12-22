# Accounts and operations

## Accounts

CloudChess supports username and password accounts, legacy account migration and Google sign-in on the web. The Android build offers password sign-in and recovery. WebView cannot complete Google's browser sign-in flow. The browser and app keep separate sessions.

To preserve a legacy profile, choose **Add sign-in method** when signed in or **Migrate my old account** with the old code. Linking a method retires the code and preserves identity, rating, games and friends. Creating a new account leaves the old profile separate. The Google identity is matched by stable subject ID. Save the private recovery code shown when creating a password account. Resetting a password rotates recovery credentials and invalidates sessions. Titles are assigned by administrators.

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
