let currentUnit = "C";
let lastWeather = null;
let suggestTimer = null;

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
const forecast = document.querySelector("#forecast");
const forecastSection = document.querySelector("#forecast-section");
const suggestion = document.querySelector("#city-suggestions");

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
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,weather_code,apparent_temperature,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,wind_speed_10m_max&timezone=auto&forecast_days=4`;
  const weatherResponse = await fetch(weatherUrl);

  if (!weatherResponse.ok) {
    throw new Error("Weather service error");
  }

  const weatherData = await weatherResponse.json();

    const forecastDays = weatherData.daily.time.map(function (date, i) {
      return {
        date: date,
        tempMin: weatherData.daily.temperature_2m_min[i],
        tempMax: weatherData.daily.temperature_2m_max[i],
        conditions: describeWeather(weatherData.daily.weather_code[i])
      };
    });

  return {
    place: `${name}, ${country}`,
    temperature: weatherData.current.temperature_2m,
    wind: weatherData.current.wind_speed_10m,
    conditions: describeWeather(weatherData.current.weather_code),
    feelsLike: weatherData.current.apparent_temperature,
    humidity: weatherData.current.relative_humidity_2m,

    forecast: forecastDays
  };

}

async function fetchSuggestions(text) {
    const suggestUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text)}&count=6`;
    const suggestRespone = await fetch(suggestUrl);
    const suggestData = await suggestRespone.json();
    return suggestData.results || [];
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
    
    forecast.innerHTML="";
    lastWeather.forecast.forEach(function (day, i)  {
      const card = document.createElement("div");
      card.classList.add("forecast-card")

      const dayName = i === 0 ? "Today" : new Date(day.date + "T00:00").toLocaleDateString("en-US", {weekday : "short"});

      card.innerHTML = `
      <h3 class="forecast-day">${dayName}</h3>
      <p>${day.conditions}</p>
      <p>Temp (Low/High): ${formatTemp(day.tempMin)} / ${formatTemp(day.tempMax)}</p>`;

      console.log(day);

      forecast.appendChild(card);
    });


}

function showSuggestions(cities) {
  suggestion.innerHTML="";
  const seen = new Set();


  cities.forEach (function (city) {
    label = [city.name, city.admin1, city.country].filter(Boolean).join(", ");

    if (seen.has(label)) {
      return;
    }
    seen.add(label);

    const option = document.createElement("option");
    option.value = city.name;
    option.label = label;
    suggestion.appendChild(option);
  });
}

async function searchCity(city) {
   statusText.textContent = "Loading...";
   result.classList.add("hidden");
   forecastSection.classList.add("hidden");
   try {
     lastWeather = await getWeather(city);
     showWeather();

     statusText.textContent = "";
     result.classList.remove("hidden");
     forecastSection.classList.remove("hidden");
     localStorage.setItem("lastCity", city);
   } catch (error) {
    console.log(error);
     if (error instanceof TypeError) {
       statusText.textContent = "Network Error";
     } else {
       statusText.textContent = error.message;
     }
   }
}

cityInput.addEventListener("input", function () {
  const text = cityInput.value.trim();

  clearTimeout(suggestTimer);

  if (text.length < 3) {
    suggestion.innerHTML="";
    return;
  }

  suggestTimer = setTimeout(async function () {
    try {
      const cities = await fetchSuggestions(text);

      if (cityInput.value.trim() === text){
        showSuggestions(cities);
      } 
    } catch (error) {
      suggestion.innerHTML = "";
    }
  }, 300);
})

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