# Heritage Quest V6 — Google Sheets event receiver

The original sheet is preserved. The new tabs are `VR Events` and `VR Setup`. The website records anonymous events in the browser and offers a JSON download even before deployment. It does **not** currently send events to Google Sheets.

1. Open the supplied Google Sheet. Choose Extensions > Apps Script. Paste the complete [Code.gs](Code.gs) contents into the bound project's Code.gs.
2. Save. Select `setupHeritageReceiver` and Run. Approve the Google permission request in your account. This validates the headers and saves the spreadsheet ID privately in Script Properties.
3. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone, **only if CEVAZ Google Workspace policy permits it**. Copy the /exec deployment URL. Do not change the spreadsheet's sharing settings. If anonymous web apps are prohibited, use a hosted authenticated backend instead.
4. Edit `telemetry/config.js` in the GitHub repository, inserting the /exec URL in endpoint. The URL is public and is not a password. The receiver accepts only the configured room (default `cevaz-ll-heritage`), whitelisted anonymous events and bounded batches. The endpoint exposes no read function. The client keeps a local session history.
5. Open the museum with room=cevaz-ll-heritage, enter as an explorer, and confirm a real join row in VR Events. Do not mark the receiver active until the row is confirmed. Verify a second connection and escape/challenge rows. The transport is best-effort (no-cors, no delivery acknowledgement); these logs are not certified attendance data.

No names, email addresses, voice recordings, gaze data, hand poses or IP fields are logged. The spreadsheet is private; a public anonymous write endpoint is inherently susceptible to fabricated events, so use it only as pilot telemetry. The server bounds batch sizes, applies rate limits and deduplicates recent event IDs. Stop collection at any time by running disableHeritageReceiver, removing the endpoint or deleting the web-app deployment. Review retention in accordance with institutional policy.
