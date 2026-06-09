# World Cup 2026 Command Centre

A polished, shareable World Cup tracker for fixtures, results, UK TV schedules, betting odds, match statistics, group tables and the knockout bracket.

## Easiest way to use it on your computer

1. Download the ZIP.
2. Extract it.
3. Open the folder.
4. Double-click `index.html`.

The app opens in your browser. It saves edits on that same computer.

## What is included

- Fixture and results tracker
- Group tables that update when scores are entered
- Knockout bracket view
- UK TV schedule view
- Odds tracking
- Match statistics view
- Live stats settings for API-Football or Sportmonks
- Export and import JSON files
- Mobile-friendly layout
- Netlify serverless proxy for hiding API keys

## Real-time match stats

Real-time stats require a sports data API key. The app supports two routes:

### Simple route

Use the Settings tab in the app.

1. Choose API-Football or Sportmonks.
2. Paste your API key.
3. Click Save settings.
4. Click Refresh live stats.

This is fine for private use, but the key is visible in the browser.

### Better route for sharing with colleagues

Deploy the app to Netlify and use the included proxy function.

1. Create a free Netlify account.
2. Create a new site and upload this whole folder.
3. In Netlify, go to Site configuration, then Environment variables.
4. Add one of these:
   - `API_FOOTBALL_KEY`
   - `SPORTMONKS_KEY`
5. Deploy the site.
6. Open the app.
7. Go to Settings.
8. Set the proxy URL to:

`/.netlify/functions/live-stats`

9. Save settings.
10. Click Refresh live stats.

This keeps the API key hidden from colleagues.

## Notes about live data

Different providers use different team names and match IDs. If a live stat does not update, check the API provider dashboard and confirm the match is supported in your subscription.

Odds and statistics may be delayed depending on your provider plan. Always verify important information with official sources.

## Shareable link options

### Netlify

Best for non-technical sharing. Upload the folder and Netlify gives you a public link.

### GitHub Pages

Good for a public static version. Live API keys should not be placed directly in GitHub Pages unless you are comfortable exposing them.

### SharePoint or OneDrive

Good for internal use. Colleagues can download the folder and open `index.html`.
