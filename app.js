'use strict';

const API = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const state = { location: { name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 }, unit: 'celsius', weather: null };
const $ = (id) => document.getElementById(id);
const weatherCodes = {
  0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
  45: ['Foggy', '🌫️'], 48: ['Icy fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  56: ['Freezing drizzle', '🌧️'], 57: ['Freezing drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'], 67: ['Heavy freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '❄️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Heavy showers', '⛈️'],
  85: ['Snow showers', '🌨️'], 86: ['Heavy snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm & hail', '⛈️'], 99: ['Thunderstorm & hail', '⛈️']
};

function weatherForCode(code, isDay = true) {
  const result = weatherCodes[code] || ['Variable conditions', '🌤️'];
  if (code === 0 && !isDay) return ['Clear night', '🌙'];
  if (code === 1 && !isDay) return ['Mostly clear', '🌙'];
  return result;
}
function temperature(value) { return `${Math.round(value)}°`; }
function getUnitSettings() {
  return state.unit === 'celsius'
    ? { temperature_unit: 'celsius', wind_speed_unit: 'kmh', precipitation_unit: 'mm', tempSuffix: '°C', windSuffix: 'km/h', rainSuffix: 'mm' }
    : { temperature_unit: 'fahrenheit', wind_speed_unit: 'mph', precipitation_unit: 'inch', tempSuffix: '°F', windSuffix: 'mph', rainSuffix: 'in' };
}
function setStatus(message = '') { $('status-message').textContent = message; }
function safeTime(value, timezone) {
  if (!value) return '--:--';
  try { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: timezone }).format(new Date(value)); }
  catch { return value.slice(-5); }
}
function localDateLabel(value, timezone, options) {
  try { return new Intl.DateTimeFormat(undefined, { ...options, timeZone: timezone }).format(new Date(`${value}T12:00:00`)); }
  catch { return value; }
}
function displayLocation(location) {
  const region = location.admin1 && location.admin1 !== location.name ? `${location.admin1}, ` : '';
  return `${region}${location.country || ''}`;
}

async function loadWeather() {
  setStatus('');
  $('city-name').textContent = state.location.name;
  $('location-subtitle').textContent = `${displayLocation(state.location)} · Loading forecast...`;
  $('current-condition').textContent = 'Fetching conditions';
  const units = getUnitSettings();
  const params = new URLSearchParams({
    latitude: state.location.latitude,
    longitude: state.location.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
    forecast_days: '7', timezone: 'auto', temperature_unit: units.temperature_unit,
    wind_speed_unit: units.wind_speed_unit, precipitation_unit: units.precipitation_unit
  });
  try {
    const response = await fetch(`${API}?${params}`);
    if (!response.ok) throw new Error('Weather service could not return a forecast. Please try again.');
    const data = await response.json();
    state.weather = data;
    renderWeather(data, units);
  } catch (error) {
    setStatus(`${error.message || 'Could not load weather.'} Check your connection and try again.`);
    $('current-condition').textContent = 'Forecast unavailable';
    $('location-subtitle').textContent = displayLocation(state.location);
  }
}

function renderWeather(data, units) {
  const { current, hourly, daily, timezone } = data;
  const [condition, icon] = weatherForCode(current.weather_code, current.is_day === 1);
  const localNow = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: timezone }).format(new Date());
  const localTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: timezone }).format(new Date());
  $('today-label').textContent = localNow.toUpperCase();
  $('city-name').textContent = state.location.name;
  $('location-subtitle').textContent = `${displayLocation(state.location)} · ${localTime}`;
  $('current-icon').textContent = icon;
  $('current-temperature').innerHTML = `${Math.round(current.temperature_2m)}<span>°</span>`;
  $('current-condition').textContent = condition;
  $('feels-like').textContent = temperature(current.apparent_temperature);
  $('today-high').textContent = temperature(daily.temperature_2m_max[0]);
  $('today-low').textContent = temperature(daily.temperature_2m_min[0]);
  $('updated-at').textContent = `Updated ${localTime}`;
  $('humidity').textContent = `${current.relative_humidity_2m}%`;
  $('wind-speed').textContent = `${Math.round(current.wind_speed_10m)} ${units.windSuffix}`;
  $('wind-direction').textContent = `${windDirection(current.wind_direction_10m)} · ${Math.round(current.wind_direction_10m)}°`;
  $('precipitation').textContent = `${Number(current.precipitation).toFixed(1)} ${units.rainSuffix}`;
  $('uv-index').textContent = Number(daily.uv_index_max[0]).toFixed(1);
  $('uv-note').textContent = uvDescription(daily.uv_index_max[0]);
  $('sunrise').textContent = safeTime(daily.sunrise[0], timezone);
  $('sunset').textContent = safeTime(daily.sunset[0], timezone);
  renderHourly(hourly, current.time, units);
  renderDaily(daily, timezone);
}

function windDirection(degrees) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round(degrees / 45) % 8];
}
function uvDescription(value) {
  if (value < 3) return 'Low · minimal protection';
  if (value < 6) return 'Moderate · seek shade';
  if (value < 8) return 'High · wear protection';
  if (value < 11) return 'Very high · extra care';
  return 'Extreme · avoid midday sun';
}
function hourLabel(value, currentTime) {
  if (value === currentTime) return 'Now';
  const hour = Number(value.slice(11, 13));
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(new Date(Date.UTC(2020, 0, 1, hour)));
}
function renderHourly(hourly, currentTime, units) {
  const start = Math.max(0, hourly.time.findIndex((time) => time >= currentTime));
  const end = Math.min(start + 24, hourly.time.length);
  $('hourly-list').innerHTML = hourly.time.slice(start, end).map((time, offset) => {
    const index = start + offset;
    const [label, icon] = weatherForCode(hourly.weather_code[index]);
    const rain = hourly.precipitation_probability[index] ?? 0;
    return `<div class="hour-card" aria-label="${hourLabel(time, currentTime)}: ${Math.round(hourly.temperature_2m[index])} degrees, ${label}, ${rain}% chance of rain"><span class="hour-time">${hourLabel(time, currentTime)}</span><span class="hour-icon" aria-hidden="true">${icon}</span><strong class="hour-temp">${temperature(hourly.temperature_2m[index])}</strong><span class="hour-rain">${rain}% rain</span></div>`;
  }).join('');
}
function renderDaily(daily, timezone) {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  $('forecast-list').innerHTML = daily.time.map((date, index) => {
    const dateLabel = index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : names[new Date(`${date}T12:00:00`).getUTCDay()];
    const [condition, icon] = weatherForCode(daily.weather_code[index]);
    const rain = daily.precipitation_probability_max[index] ?? 0;
    return `<div class="forecast-row" aria-label="${dateLabel}: ${condition}, high ${temperature(daily.temperature_2m_max[index])}, low ${temperature(daily.temperature_2m_min[index])}, ${rain}% chance of rain"><span class="forecast-day">${dateLabel}</span><span class="forecast-condition"><span aria-hidden="true">${icon}</span><span>${condition}</span></span><span class="forecast-temps"><span>${temperature(daily.temperature_2m_max[index])}</span><span class="low">${temperature(daily.temperature_2m_min[index])}</span></span><span class="rain-chance">${rain}% rain</span></div>`;
  }).join('');
}

async function searchCity(query) {
  setStatus('Searching for city...');
  try {
    const params = new URLSearchParams({ name: query, count: '1', language: 'en', format: 'json' });
    const response = await fetch(`${GEOCODING_API}?${params}`);
    if (!response.ok) throw new Error('City search is temporarily unavailable.');
    const result = await response.json();
    if (!result.results?.length) throw new Error(`We couldn't find “${query}”. Try another city name.`);
    const place = result.results[0];
    state.location = { name: place.name, admin1: place.admin1, country: place.country, latitude: place.latitude, longitude: place.longitude };
    await loadWeather();
  } catch (error) { setStatus(error.message || 'City search failed. Please try again.'); }
}

$('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const query = $('city-search').value.trim();
  if (query) searchCity(query);
});
document.querySelectorAll('.unit-button').forEach((button) => {
  button.addEventListener('click', () => {
    if (state.unit === button.dataset.unit) return;
    state.unit = button.dataset.unit;
    document.querySelectorAll('.unit-button').forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    loadWeather();
  });
});
$('locate-button').addEventListener('click', () => {
  if (!navigator.geolocation) { setStatus('Location is not supported by this browser.'); return; }
  setStatus('Finding your location...');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const params = new URLSearchParams({ latitude: coords.latitude, longitude: coords.longitude, count: '1', language: 'en', format: 'json' });
      const response = await fetch(`${GEOCODING_API}?${params}`);
      const result = response.ok ? await response.json() : {};
      const place = result.results?.[0];
      state.location = { name: place?.name || 'Your location', admin1: place?.admin1 || '', country: place?.country || '', latitude: coords.latitude, longitude: coords.longitude };
      await loadWeather();
    } catch { state.location = { name: 'Your location', latitude: coords.latitude, longitude: coords.longitude }; await loadWeather(); }
  }, (error) => {
    const message = error.code === 1 ? 'Location permission was denied. You can search for a city instead.' : 'Could not determine your location. Please try searching for a city.';
    setStatus(message);
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
});

loadWeather();
