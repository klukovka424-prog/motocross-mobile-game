# Skyscape weather dashboard

A responsive, mobile-friendly weather dashboard built with vanilla HTML, CSS, and JavaScript. Live conditions and forecasts are fetched from the public [Open-Meteo](https://open-meteo.com/) Forecast and Geocoding APIs; no API key or build step is required.

## Features

- Current conditions, apparent temperature, humidity, wind, precipitation, UV index, sunrise, and sunset
- Search by city and use your device location
- 24-hour outlook and seven-day forecast
- Celsius/Fahrenheit toggle (including matching wind and precipitation units)
- Responsive layout, accessible labels, and loading/error messaging

## Run locally

Open `index.html` in a browser, or serve the folder over HTTP:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>. Location access requires a secure context (HTTPS or localhost). Weather data is provided by Open-Meteo; see its website for attribution and usage terms.

## Files

- `index.html` — dashboard layout
- `styles.css` — responsive visual design
- `app.js` — API requests, city search, units, and forecast rendering
