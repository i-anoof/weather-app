let currentUnit = "C";
let lastWeather = null;

function toFahrenheit(celsius) {
  return celsius * 9 / 5 + 32
}

function formatTemp(celsius) {
  if (currentUnit === "F") {
    return `${Math.round(toFahrenheit(celsius))} °F`;
  }
  return `${Math.round(celsius)} °C`
}

const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city-input");
const statusText = document.querySelector("#status");
const result = document.querySelector("#result");
const unitToggle = document.querySelector("#unit-toggle");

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
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,weather_code,apparent_temperature,relative_humidity_2m#settings`;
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

function showWeather() {
  if (lastWeather === null) {
    return;
  }
    placeEl.textContent = lastWeather.place;
    tempEl.textContent = formatTemp(lastWeather.temperature);
    conditionsEl.textContent = lastWeather.conditions;
    windEl.textContent = lastWeather.wind;
    feelsLikeEl.textContent = formatTemp(lastWeather.feelsLike);
    humidityEl.textContent = lastWeather.humidity;

}

async function searchCity(city) {
   statusText.textContent = "Loading...";
   result.classList.add("hidden");

   try {
     lastWeather = await getWeather(city);
     showWeather();

     statusText.textContent = "";
     result.classList.remove("hidden");
     localStorage.setItem("lastCity", city);
   } catch (error) {
     if (error instanceof TypeError) {
       statusText.textContent = "Network Error";
     } else {
       statusText.textContent = error.message;
     }
   }
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (city === "") {
    return;
  }

  searchCity(city); 
});

unitToggle.addEventListener("click", function () {
  if (currentUnit === "C") {
    currentUnit = "F";
    unitToggle.textContent = "Switch to °C"
  }else{
    currentUnit = "C";
    unitToggle.textContent = "Switch to °F";
  };
  showWeather();
  
})

const lastSearchcity = localStorage.getItem("lastCity");

if (lastSearchcity !== null){
  cityInput.value = lastSearchcity;
  searchCity(lastSearchcity);
}