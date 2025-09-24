const cityInput = document.querySelector(".city-input");
const searchBtn = document.querySelector(".search-btn");
const weatherInfo = document.querySelector(".weather-info");
const searchSection = document.querySelector(".search-city");
const notFoundSection = document.querySelector(".not-found");

const countryTxt = document.querySelector(".country-txt");
const currentDateTxt = document.querySelector(".current-date-txt");
const weatherSummaryImg = document.querySelector(".weather-summary-img");
const tempTxt = document.querySelector(".temp-txt");
const conditionTxt = document.querySelector(".condition-txt");
const conditionDescTxt = document.querySelector(".condition-desc-txt");

const forecastItemsContainer = document.querySelector(".forecast-items-container");
const next24HoursContainer = document.querySelector(".next-24-hours-container");

const feelsLikeValue = document.querySelector(".feels-like-value-txt");
const minTempValue = document.querySelector(".min-temp-value-txt");
const maxTempValue = document.querySelector(".max-temp-value-txt");

const pressureValue = document.querySelector(".pressure-value-txt");
const humidityValue = document.querySelector(".humidity-value-txt");
const visibilityValue = document.querySelector(".visibility-value-txt");

const windValue = document.querySelector(".wind-value-txt");
const sunriseValue = document.querySelector(".sunrise-value-txt");
const sunsetValue = document.querySelector(".sunset-value-txt");


const APIKey = '2c5710f1901cb9c6b142d156ba11dbb8';

// Search by click button
searchBtn.addEventListener("click", () => {
    if (cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value.trim().toLowerCase());
        cityInput.value = '';
        cityInput.blur();
    }
});
// Search by "Enter" key
cityInput.addEventListener("keydown", (e) => {
    if (e.key === 'Enter' && cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value.trim().toLowerCase());
        cityInput.value = '';
        cityInput.blur();
    }
});


// Fetching Data
async function fetchData(endpoint, city) {
    const apiURL = `https://api.openweathermap.org/data/2.5/${endpoint}?q=${city}&appid=${APIKey}&units=metric`;
    const res = await fetch(apiURL);
    return res.json();
}
async function fetchDataByCoords(endpoint, lat, lon) {
    const apiURL = `https://api.openweathermap.org/data/2.5/${endpoint}?lat=${lat}&lon=${lon}&appid=${APIKey}&units=metric`;
    const res = await fetch(apiURL);
    return res.json();
}


// ID icon for imgs
function getWeatherIcon(id) {
    if (id <= 232) return 'thunderstorm.svg';
    if (id <= 321) return 'drizzle.svg';
    if (id <= 531) return 'rain.svg';
    if (id <= 622) return 'snow.svg';
    if (id <= 781) return 'atmosphere.svg';
    if (id <= 800) return 'clear.svg';
    if (id <= 804) return 'clouds.svg';
}
// Getting date as short form
function getCurrentDate() {
    const currentDate = new Date();
    const options = {
        weekday: "short",
        day: "2-digit",
        month: "short"
    }
    return currentDate.toLocaleDateString('en-GB', options);
}

// Get sunrise & sunset time (with timezone)
function getSunriseSunsetTime(sun, timezone) {
    let sunTime = new Date((sun + timezone) * 1000).toISOString();
    let sunTimeHour = new Date(sunTime).getUTCHours().toString().padStart(2, "0");
    let sunTimeMinute = new Date(sunTime).getUTCMinutes().toString().padStart(2, "0");
    return sunTimeHour + ':' + sunTimeMinute;
}

// Get user location
function getLocation() {
    return new Promise((resolve, reject) => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => resolve({
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude
                }),
                () => reject("Location blocked")
            );
        } else {
            reject("Geolocation not supported");
        }
    });
}

// Show the current weather user's position
(async () => {
    try {
        const coords = await getLocation();
        await updateWeatherInfo(null, coords);
    } catch (err) {
        console.warn(err);
        showSection(searchSection);
    }
})();

// Update Weather Info Section
async function updateWeatherInfo(city = null, coords = null) {
    let weatherData;

    if (coords) {
        weatherData = await fetchDataByCoords("weather", coords.lat, coords.lon);
    } else if (city) {
        weatherData = await fetchData("weather", city);
    } else {
        showSection(searchSection);
        return;
    }

    if (!weatherData || weatherData.cod !== 200) {
        showSection(notFoundSection);
        return;
    }


    // Destructuring data
    const {
        name: country,
        main: { temp, feels_like, temp_min, temp_max, pressure, humidity },
        weather: [{ id, main, description }],
        wind: { speed },
        visibility,
        sys: { sunrise, sunset },
        timezone
    } = weatherData;

    // Appending data from api to elements
    countryTxt.textContent = country;
    currentDateTxt.textContent = getCurrentDate();
    weatherSummaryImg.src = `assets/weather/${getWeatherIcon(id)}`;
    tempTxt.textContent = Math.round(temp) + ' °C';
    conditionTxt.textContent = main;
    conditionDescTxt.textContent = description;

    feelsLikeValue.textContent = Math.round(feels_like) + ' °C';
    minTempValue.textContent = Math.round(temp_min) + ' °C';
    maxTempValue.textContent = Math.round(temp_max) + ' °C';

    pressureValue.textContent = pressure + ' hPa';
    humidityValue.textContent = humidity + ' %';
    visibilityValue.textContent = Math.round(visibility / 1000) + ' km';

    windValue.textContent = speed + ' m/s';
    sunriseValue.textContent = getSunriseSunsetTime(sunrise, timezone);
    sunsetValue.textContent = getSunriseSunsetTime(sunset, timezone);


    await updateForecastInfo(city || country);
    showSection(weatherInfo);
}

// Update forecast & next 24 hours Items
async function updateForecastInfo(city) {
    const forecastsData = await fetchData('forecast', city);
    console.log(forecastsData);

    // Forecast 5 days
    const timeTaken = forecastsData.list[0].dt_txt.split(' ')[1];
    const todayDate = new Date().toISOString().split('T')[1];

    forecastItemsContainer.innerHTML = '';
    forecastsData.list.forEach(forecastWeather => {
        if (forecastWeather.dt_txt.includes(timeTaken)) {
            updateForecastItem(forecastWeather);
        }
    });


    // Next 24 hours item
    next24HoursContainer.innerHTML = '';
    for (let i = 0; i < 8; i++) {
        updateNext24HoursItem(forecastsData.list[i]);
    }
}

// Funcion for forecast item
function updateForecastItem(weatherData) {
    const {
        weather: [{ id, main }],
        dt_txt,
        main: { temp_max, temp_min },
    } = weatherData;

    // Formatting date
    const dateTaken = new Date(dt_txt);
    const dateOptions = {
        weekday: "short",
        day: "2-digit",
        month: "short"
    }
    const dateResult = dateTaken.toLocaleDateString('en-US', dateOptions);

    // Forecast item format
    const forecastItem = `
    <div class="forecast-item">
        <div class="img-desc-container">
            <img class="forecast-item-img" src="assets/weather/${getWeatherIcon(id)}">
            <h4 class="forecast-item-desc-txt reg-txt">${main}</h4>
        </div>
        <h4 class="forecast-item-date">${dateResult}</h4>
        <h5 class="forecast-item-temp-min-max reg-txt">
            <div class="temp-max">${Math.round(temp_max)} °C</div>
            <div class="temp-min">${Math.round(temp_min)} °C</div>
        </h5>
    </div>
    `;

    forecastItemsContainer.innerHTML += forecastItem;
}

// Function for next 24 hours item
function updateNext24HoursItem(weatherData) {
    const {
        main: { temp },
        weather: [{ id }],
        wind: { speed },
        dt_txt
    } = weatherData;

    // Formatting time
    const timeTaken = new Date(dt_txt);
    const timeOptions = {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    }
    const timeResult = timeTaken.toLocaleTimeString('en-US', timeOptions);

    // Next 24 hours item format
    const next24HoursItem = `
    <div class="hour-pred-item">
        <h4 class="hour-pred-item-temp">${Math.round(temp)} °C</h4>
        <img class="hour-pred-item-img" src="assets/weather/${getWeatherIcon(id)}">
        <div class="hour-pred-item-wind-txt">${speed} m/s</div>
        <div class="hour-perd-item-time">${timeResult}</div>
    </div>
    `;

    next24HoursContainer.innerHTML += next24HoursItem;
}


function showSection(section) {
    [weatherInfo, searchSection, notFoundSection]
        .forEach(sec => sec.style.display = 'none');
    section.style.display = 'flex';
}
