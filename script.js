const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city-input");
const statusText = document.querySelector("#status");
const result = document.querySelector("#result");

const placeEl = document.querySelector("#place");
const tempEl = document.querySelector("#temperature");
const conditionsEl = document.querySelector("#conditions");
const windEl = document.querySelector("#wind");
const feelsLikeEl = document.querySelector("#feels-like")
const humidityEl = document.querySelector("#humidity");

function describeWeather(code) {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95) return "Thunderstorm";
  return "Unknown";
}


async function getWeather(city) {
  // 1. Turn the city name into coordinates
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geoResponse = await fetch(geoUrl);
  const geoData = await geoResponse.json();

  if (!geoData.results) {
    throw new Error("City not found");
  }

  const { latitude, longitude, name, country } = geoData.results[0];

  // 2. Get the weather for those coordinates
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,weather_code,apparent_temperature,relative_humidity_2m`;
  const weatherResponse = await fetch(weatherUrl);

  if (!weatherResponse.ok) {
    throw new Error("Weather service error");
  }

  const weatherData = await weatherResponse.json();

  return {
    place: `${name}, ${country}`,
    temperature: weatherData.current.temperature_2m,
    wind: weatherData.current.wind_speed_10m,
    conditions: describeWeather(weatherData.current.weather_code),
    feelsLike: weatherData.current.apparent_temperature,
    humidity: weatherData.current.relative_humidity_2m
  };
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (city === "") {
    return;
  }

  statusText.textContent = "Loading...";
  result.classList.add("hidden");

  try {
    const weather = await getWeather(city);

    placeEl.textContent = weather.place;
    tempEl.textContent = weather.temperature;
    conditionsEl.textContent = weather.conditions;
    windEl.textContent = weather.wind;
    feelsLikeEl.textContent = weather.feelsLike;
    humidityEl.textContent = weather.humidity;

    statusText.textContent = "";
    result.classList.remove("hidden");
  } catch (error) {
    statusText.textContent = error.message;
  }
});
