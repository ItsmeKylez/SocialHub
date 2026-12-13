# Meta app setup for the M2 live test (user steps)

Status: written 2026-12-14. Not yet followed; nothing here is verified against a live Meta app. Menu names in the Meta dashboard change often, so trust what you see on screen over this list.

## You need
- A Facebook account that **administers a test Facebook Page** (create a throwaway Page if needed).
- Your Railway web URL, written below as `https://<WEB>`.

## Steps
1. Go to developers.facebook.com, My Apps, Create App. Choose the use case that allows managing Pages ("Manage everything on your Page" or the closest option shown). Keep the app in **Development** mode.
2. Add **Facebook Login** (or Facebook Login for Business if the dashboard only offers that; tell me which one you got, since it changes the flow, see K-029).
3. In the app's Facebook Login settings add this **Valid OAuth Redirect URI**: `https://<WEB>/api/connections/facebook/callback`
4. In App settings, Basic: set **Privacy Policy URL** to `https://<WEB>/privacy`, and **User data deletion** to a callback URL: `https://<WEB>/api/facebook/data-deletion`
5. Note the **App ID**, the **App Secret**, and the **Graph API version** shown in the dashboard (K-025).
6. In Railway, web service variables set:
   - `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_API_VERSION` (e.g. the version you saw)
   - `TOKEN_ENCRYPTION_KEY` = base64 of 32 random bytes (e.g. `openssl rand -base64 32`)
   - `PRIVACY_CONTACT_EMAIL` = your contact email
7. Redeploy, sign in, open **Connections**, click **Connect Facebook** and approve the Pages.
8. Tell me what happened (screenshot of errors is fine). I record the result with date and Graph version.

## Never
Never paste the App Secret or tokens into chat, git or a ZIP. Set them only in Railway.

## What the live test will and will not prove
It will prove: OAuth, Page listing, token health check, one text post to your test Page. It will not prove carousels, CTA, video or scheduling (M3/M4), and does not cover App Review, which is needed only for Pages you do not own.
