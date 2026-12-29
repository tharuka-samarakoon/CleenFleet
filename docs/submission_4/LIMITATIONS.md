# Prototype limitations

- The local server runs PGlite and emulates only the Supabase APIs used here. Use a trusted private network and fictional records. Keep this server off the public internet.
- Local signup shows the verification code in the app. It does not deliver email.
- Demo GPS simulates movement. Real tracking needs permission and an active route with the driver app on screen. Background tracking requires a separate mobile build and permissions.
- The database starts with sample accounts and routes. The demo adjusts pickup times for the current day. These are not live council operations.
- Hosted authentication, production maps and push delivery require separate configuration. See [setup](../SETUP.md).
