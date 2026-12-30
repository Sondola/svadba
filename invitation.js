// Программа скрыта, пока список пуст. Уберите // у нужных строк,
// укажите своё время и подписи. Третье поле выбирает рисунок.
const schedule = [
  // ["15:00", "Сбор гостей", "glasses"],
  // ["15:30", "Церемония", "arch"],
  // ["16:00", "Фотосессия и фуршет", "camera"],
  // ["17:00", "Банкет", "dinner"],
  // ["18:00", "Первый танец", "dance"],
  // ["22:00", "Финал вечера", "lantern"],
];

function showProgram() {
  if (!schedule.length) return;

  const illustrations = {
    glasses: "0 0", arch: "50% 0", camera: "100% 0",
    dinner: "0 100%", dance: "50% 100%", lantern: "100% 100%",
  };
  const program = document.querySelector("#program");
  const list = program.querySelector("ol");
  for (const [time, title, icon] of schedule) {
    const item = document.createElement("li");
    const picture = document.createElement("i");
    picture.style.setProperty("--moment", illustrations[icon] || illustrations.glasses);
    const start = document.createElement("time");
    start.textContent = time;
    item.append(picture, start, title);
    list.append(item);
  }
  program.hidden = false;
  document.querySelector("#schedule-note").hidden = true;
}

function showCalendar() {
  // Дата без времени должна оставаться одинаковой в любом часовом поясе.
  const day = new Date(document.querySelector("#wedding-date").dateTime);
  if (!Number.isFinite(day.getTime())) return;

  const month = day.toLocaleDateString("ru-RU", {month: "long", timeZone: "UTC"});
  const year = day.getUTCFullYear();
  document.querySelector("#month").textContent =
    month.charAt(0).toUpperCase() + month.slice(1) + " " + year;

  const grid = document.querySelector(".dates");
  const date = new Date(day);
  date.setUTCDate(1);
  while (date.getUTCMonth() === day.getUTCMonth()) {
    const cell = document.createElement("b");
    cell.textContent = date.getUTCDate();
    if (date.getUTCDate() === 1) cell.style.gridColumnStart = date.getUTCDay() || 7;
    if (date.getUTCDate() === day.getUTCDate()) {
      cell.className = "chosen";
      cell.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 56 52">
        <path d="M29 47C17 39 1 28 4 15S21 1 28 13C35 1 51 3 52 16S37 39 25 48"/>
      </svg>`);
    }
    grid.append(cell);
    date.setUTCDate(date.getUTCDate() + 1);
  }

  const next = new Date(day);
  next.setUTCDate(day.getUTCDate() + 1);
  const dateOnly = value => value.toISOString().slice(0, 10).replaceAll("-", "");
  const venue = document.querySelector("#venue");
  const calendar = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VN//Wedding//RU", "BEGIN:VEVENT",
    "UID:viktoria-nikita-" + dateOnly(day) + "@sondola.github.io",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
    "DTSTART;VALUE=DATE:" + dateOnly(day),
    "DTEND;VALUE=DATE:" + dateOnly(next),
    "SUMMARY:Свадьба Виктории и Никиты",
    "LOCATION:" + venue.firstElementChild.textContent.replaceAll(",", "\\,"),
    "URL:" + venue.href,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  document.querySelector(".save-date").href = URL.createObjectURL(
    new Blob([calendar], {type: "text/calendar;charset=utf-8"})
  );
  document.querySelector(".calendar").hidden = false;
}

function setupMusic() {
  const button = document.querySelector("#music-toggle");
  const audio = document.querySelector("#music");
  const status = document.querySelector("#music-status");
  audio.volume = 0.48;
  button.hidden = false;

  function update() {
    button.setAttribute("aria-pressed", String(!audio.paused));
    button.title = audio.paused ? "Включить музыку" : "Приостановить музыку";
  }

  audio.addEventListener("playing", update);
  audio.addEventListener("pause", update);
  button.addEventListener("click", async () => {
    status.textContent = "";
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch (error) {
      if (error.name === "AbortError") return;
      status.textContent = "Не удалось включить музыку";
      setTimeout(() => { status.textContent = ""; }, 3500);
    }
  });
}

function setupTransitions() {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove("waiting");
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll(".reveal:not([hidden])").forEach(element => {
    if (element.getBoundingClientRect().top < innerHeight) return;
    element.classList.add("waiting");
    observer.observe(element);
  });
}

showProgram();
showCalendar();
setupMusic();
setupTransitions();
