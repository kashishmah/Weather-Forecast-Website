const apiKey = "1689a7a134bcbc908ea1e778f53a495c";

let map, marker, chart;

/* -------------------- ENTER KEY SEARCH -------------------- */
cityInput.addEventListener("keydown", e => {
    if (e.key === "Enter") searchCity();
});

/* -------------------- AUTO LOCATION -------------------- */
if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
        pos => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather("New Delhi")
    );
} else {
    fetchWeather("New Delhi");
}

/* -------------------- SEARCH -------------------- */
function searchCity() {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeather(city);
        cityInput.value = "";   // ✅ clears search bar
    }
}

/* -------------------- FETCH WEATHER BY CITY -------------------- */
function fetchWeather(city) {
    fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${apiKey}`)
        .then(res => res.json())
        .then(data => updateUI(data))
        .catch(() => alert("City not found"));
}

/* -------------------- FETCH WEATHER BY COORDS -------------------- */
function fetchByCoords(lat, lon) {
    fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`)
        .then(res => res.json())
        .then(data => updateUI(data));
}

/* -------------------- UPDATE UI -------------------- */
function updateUI(d) {
    const current = d.list[0];

    city.innerText = d.city.name;
    coords.innerText = `Latitude: ${d.city.coord.lat} | Longitude: ${d.city.coord.lon}`;

    temp.innerText = Math.round(current.main.temp) + "°C";
    desc.innerText = current.weather[0].description;
    minmax.innerText = `Min ${Math.round(current.main.temp_min)}°C | Max ${Math.round(current.main.temp_max)}°C`;
    // 🌡 Feels-like temperature
feels.innerText = `Feels like: ${Math.round(current.main.feels_like)}°C`;


// 💧 Humidity
humidity.innerText = `Humidity: ${current.main.humidity}%`;

// 🌬 Wind speed (m/s → km/h)
const windSpeed = (current.wind.speed * 3.6).toFixed(1);
wind.innerText = `Wind: ${windSpeed} km/h`;



    icon.src = `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`;

    setDayNightUI(d);
    hourlyForecast(d);
    dailyForecast(d);
    drawGraph(d);
    loadMap(d.city.coord.lat, d.city.coord.lon);
    
}


/* -------------------- HOURLY FORECAST -------------------- */
function hourlyForecast(d) {
    hourly.innerHTML = "";
    d.list.slice(0, 8).forEach(h => {
        hourly.innerHTML += `
        <div class="card-small">
            <p>${h.dt_txt.split(" ")[1]}</p>
            <img src="https://openweathermap.org/img/wn/${h.weather[0].icon}.png">
            <p>${Math.round(h.main.temp)}°C</p>
        </div>`;
    });
}

/* -------------------- 5-DAY FORECAST (FIXED) -------------------- */
function dailyForecast(d) {
    daily.innerHTML = "";
    const days = {};

    d.list.forEach(item => {
        const date = item.dt_txt.split(" ")[0];
        if (!days[date]) {
            days[date] = {
                max: item.main.temp,
                min: item.main.temp,
                icon: item.weather[0].icon
            };
        } else {
            days[date].max = Math.max(days[date].max, item.main.temp);
            days[date].min = Math.min(days[date].min, item.main.temp);
        }
    });

    Object.keys(days).slice(0, 5).forEach(date => {
        daily.innerHTML += `
        <div class="card-small">
            <p>${date}</p>
            <img src="https://openweathermap.org/img/wn/${days[date].icon}.png">
            <p>${days[date].max.toFixed(1)}° / ${days[date].min.toFixed(1)}°</p>
        </div>`;
    });
}

/* -------------------- GRAPH (TEMP + HUMIDITY) -------------------- */
function drawGraph(d) {
    const labels = d.list.slice(0, 8).map(i => i.dt_txt.split(" ")[1]);
    const temps = d.list.slice(0, 8).map(i => i.main.temp);
    const humidity = d.list.slice(0, 8).map(i => i.main.humidity);

    if (chart) chart.destroy();

    const ctx = weatherChart.getContext("2d");
    const isNight = document.body.classList.contains("night");

    // 🌈 Gradient for temperature
    const tempGradient = ctx.createLinearGradient(0, 0, 0, 400);
    tempGradient.addColorStop(0, isNight ? "rgba(255,180,0,0.9)" : "rgba(255,99,132,0.9)");
    tempGradient.addColorStop(1, "rgba(255,255,255,0)");

    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "Temperature (°C)",
                    data: temps,
                    fill: true,
                    backgroundColor: tempGradient,
                    borderColor: isNight ? "#ffb300" : "#ff4d4d",
                    tension: 0.45,           // smoother curve
                    pointRadius: 5,          // bigger points
                    pointHoverRadius: 7,
                    pointBackgroundColor: "#ffffff"
                },
                {
                    label: "Humidity (%)",
                    data: humidity,
                    borderColor: "#4dabf7",
                    backgroundColor: "rgba(77,171,247,0.2)",
                    tension: 0.45,
                    pointRadius: 4,
                    yAxisID: "y1"
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    labels: {
                        color: isNight ? "#ffffff" : "#000000",
                        font: { size: 13 }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: {
                        color: isNight ? "#ffffff" : "#000000"
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: "Temperature (°C)"
                    },
                    ticks: {
                        color: isNight ? "#ffffff" : "#000000"
                    },
                    grid: {
                        color: "rgba(200,200,200,0.2)"
                    }
                },
                y1: {
                    position: "right",
                    grid: { drawOnChartArea: false },
                    title: {
                        display: true,
                        text: "Humidity (%)"
                    },
                    ticks: {
                        color: isNight ? "#ffffff" : "#000000"
                    }
                }
            }
        }
    });
}


/* -------------------- MAP -------------------- */
function loadMap(lat, lon) {
    if (!map) {
        map = L.map("map").setView([lat, lon], 6);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
        marker = L.marker([lat, lon]).addTo(map);

        map.on("click", e => {
            fetchByCoords(e.latlng.lat, e.latlng.lng);
        });
    } else {
        map.setView([lat, lon], 6);
        marker.setLatLng([lat, lon]);
    }
}

/* -------------------- DAY / NIGHT MODE -------------------- */
function setDayNightUI(d) {
    const now = Date.now() / 1000;
    const isDay = now > d.city.sunrise && now < d.city.sunset;

    document.body.classList.toggle("night", !isDay);

    dayNightIcon.src = isDay
        ? "https://img.icons8.com/emoji/48/sun-emoji.png"
        : "https://img.icons8.com/emoji/48/crescent-moon-emoji.png";

    document.body.style.backgroundImage = `url('${
        isDay
            ? "https://images.unsplash.com/photo-1501973801540-537f08ccae7b"
            : "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee"
    }')`;
}
