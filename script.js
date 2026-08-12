const form=document.getElementById("searchForm");
const input=document.getElementById("cityInput");
const statusEl=document.getElementById("status");
const weatherEl=document.getElementById("weather");
const unitBtn=document.getElementById("unitBtn");
let unit="C";
let lastData=null;

const icons={
  clear:"☀️", partly:"⛅", cloudy:"☁️", rain:"🌧️", drizzle:"🌦️",
  thunder:"⛈️", snow:"❄️", fog:"🌫️"
};

function codeInfo(code){
  if(code===0) return ["Clear sky","clear"];
  if([1,2].includes(code)) return ["Partly cloudy","partly"];
  if(code===3) return ["Overcast","cloudy"];
  if([45,48].includes(code)) return ["Fog","fog"];
  if([51,53,55,56,57].includes(code)) return ["Drizzle","drizzle"];
  if([61,63,65,66,67,80,81,82].includes(code)) return ["Rain","rain"];
  if([71,73,75,77,85,86].includes(code)) return ["Snow","snow"];
  if([95,96,99].includes(code)) return ["Thunderstorm","thunder"];
  return ["Unknown","cloudy"];
}

function temp(c){return unit==="C"?Math.round(c):Math.round(c*9/5+32)}
function speed(kmh){return unit==="C"?Math.round(kmh):Math.round(kmh*0.621371)}

function setStatus(msg=""){statusEl.textContent=msg}

async function getWeather(city){
  setStatus("Loading weather...");
  try{
    const geo=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    if(!geo.ok) throw new Error("Location search failed");
    const g=await geo.json();
    if(!g.results?.length) throw new Error("City not found. Try another city.");
    const place=g.results[0];
    await loadWeather(place.latitude,place.longitude,place.name,place.country);
  }catch(e){weatherEl.classList.add("hidden");setStatus(e.message)}
}

async function loadWeather(lat,lon,name,country){
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
  const res=await fetch(url);
  if(!res.ok) throw new Error("Weather service is unavailable.");
  lastData={data:await res.json(),name,country};
  render();
  setStatus("");
}

function render(){
  const {data,name,country}=lastData;
  const [condition,key]=codeInfo(data.current.weather_code);
  document.getElementById("location").textContent=`${name}, ${country}`;
  document.getElementById("date").textContent=new Date(data.current.time).toLocaleString([], {weekday:"long",month:"long",day:"numeric",hour:"numeric",minute:"2-digit"});
  document.getElementById("temp").textContent=temp(data.current.temperature_2m);
  document.getElementById("condition").textContent=condition;
  document.getElementById("humidity").textContent=data.current.relative_humidity_2m;
  document.getElementById("wind").textContent=speed(data.current.wind_speed_10m);
  document.getElementById("weatherIcon").textContent=icons[key];
  document.querySelector(".temperature sup").textContent=`°${unit}`;
  unitBtn.textContent=`°${unit}`;
  const forecast=document.getElementById("forecast");
  forecast.innerHTML=data.daily.time.map((d,i)=>{
    const [desc,k]=codeInfo(data.daily.weather_code[i]);
    const day=new Date(`${d}T12:00`).toLocaleDateString([], {weekday:"short"});
    return `<article class="day"><div class="day-name">${day}</div><div class="day-icon">${icons[k]}</div><div class="day-temp">${temp(data.daily.temperature_2m_max[i])}° / ${temp(data.daily.temperature_2m_min[i])}°</div><div class="day-desc">${desc}</div></article>`;
  }).join("");
  weatherEl.classList.remove("hidden");
}

form.addEventListener("submit",e=>{e.preventDefault();getWeather(input.value.trim())});
unitBtn.addEventListener("click",()=>{unit=unit==="C"?"F":"C";if(lastData)render()});
document.getElementById("locationBtn").addEventListener("click",()=>{
  if(!navigator.geolocation){setStatus("Geolocation is not supported by your browser.");return}
  setStatus("Getting your location...");
  navigator.geolocation.getCurrentPosition(
    p=>loadWeather(p.coords.latitude,p.coords.longitude,"Your Location","Current location").catch(e=>setStatus(e.message)),
    ()=>setStatus("Location permission was denied.")
  );
});

getWeather("Karachi");
