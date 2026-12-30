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
  const [first, second] = program.querySelectorAll("ol");
  const middle = Math.ceil(schedule.length / 2);
  second.start = middle + 1;
  for (const [time, title, icon] of schedule) {
    const item = document.createElement("li");
    const picture = document.createElement("i");
    picture.style.setProperty("--moment", illustrations[icon] || illustrations.glasses);
    const start = document.createElement("time");
    start.textContent = time;
    const label = document.createElement("span");
    label.textContent = title;
    item.append(picture, start, label);
    const list = first.children.length < middle ? first : second;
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
  document.querySelector("#day-label").textContent =
    day.toLocaleDateString("ru-RU", {weekday: "long", day: "numeric", month: "long", timeZone: "UTC"});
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
  document.querySelector("#date").hidden = false;
}

function setupMusic() {
  const button = document.querySelector("#music-toggle");
  const audio = document.querySelector("#music");
  const status = document.querySelector("#music-status");
  audio.volume = 0.7;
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

// У разворота две стороны. Уходящий и следующий листы вращаются
// синхронно, а их неподвижные половины остаются на столе.
async function flip(from, to, forward, compact) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !from.animate) return;

  const bothInside = from.matches(".spread") && to.matches(".spread");
  const options = {duration: 840, easing: "cubic-bezier(.54,.06,.27,1)", fill: "both"};
  const frames = angle => ({
    transform: "perspective(" + Math.max(2700, innerWidth * 3.2) + "px) rotateY(" + angle + "deg)",
    filter: "brightness(" + (1 - .24 * Math.sin(Math.abs(angle) * Math.PI / 180)) + ")",
  });
  const animations = [];
  if (bothInside && !compact) {
    const [left, right] = from.children;
    const [newLeft, newRight] = to.children;
    const direction = forward ? 1 : -1;
    const face = forward ? right : left;
    const back = forward ? newLeft : newRight;
    const still = forward ? left : right;
    still.style.zIndex = 1;
    face.style.zIndex = 2;
    back.style.zIndex = 2;
    animations.push(
      face.animate([0, -90, -180].map(a => frames(a * direction)), options),
      back.animate([180, 90, 0].map(a => frames(a * direction)), options)
    );
  } else {
    // Обложка, задник и узкий экран перелистываются целиком.
    const closing = from.id === "final" || to.id === "final";
    const sheet = closing ? (from.id === "final" ? from : to) : (forward ? from : to);
    const other = sheet === from ? to : from;
    const angles = closing ? [0, 52, 97] : [0, -52, -97];
    if (sheet === to) angles.reverse();
    sheet.style.zIndex = 5;
    animations.push(sheet.animate(angles.map(frames), options));
    const shade = [{filter: "brightness(.68)"}, {filter: "brightness(1)"}];
    animations.push(other.animate(sheet === from ? shade : shade.reverse(), options));
  }
  await Promise.allSettled(animations.map(animation => animation.finished));
  animations.forEach(animation => animation.cancel());
  for (const element of [from, to, ...from.children, ...to.children]) {
    element.style.removeProperty("z-index");
  }
}

function setupBook() {
  const petals = document.querySelector("#petals");
  for (const scene of document.querySelectorAll(".cover, .illustration")) {
    scene.append(petals.content.cloneNode(true));
  }
  const book = document.querySelector("#book");
  const venue = document.querySelector("#venue-page");
  const date = document.querySelector("#date");
  const calendarPage = document.createElement("section");
  calendarPage.className = "spread";
  calendarPage.tabIndex = -1;
  calendarPage.setAttribute("aria-label", "Дата свадьбы");
  const nav = document.querySelector(".turns");
  const chapter = document.querySelector("#chapter");
  const layout = matchMedia("(min-width: 900px) and (min-height: 600px) and (orientation: landscape)");
  const names = {
    invitation: "Приглашение", "venue-page": "Место встречи", date: "Дата свадьбы",
    program: "Программа",
  };
  const enabled = !document.querySelector("#program").hidden;
  let compact, pages, current, turning = false;

  function navigate() {
    document.body.dataset.page = current;
    nav.hidden = current === "cover";
    document.querySelector("#next").disabled = current === "final";
    if (names[current]) {
      const number = document.createElement("small");
      number.textContent = pages.indexOf(current) + " / " + (pages.length - 2);
      const title = current === "venue-page" && !compact ? "Место и дата" : names[current];
      chapter.replaceChildren(title, number);
    }
  }

  function sheet(id) {
    return id === "date" ? calendarPage : document.getElementById(id);
  }

  function arrange() {
    compact = !layout.matches;
    document.body.classList.toggle("compact", compact);
    if (compact && !date.hidden) {
      if (!calendarPage.isConnected) {
        venue.after(calendarPage);
        calendarPage.append(date);
      }
    } else {
      if (calendarPage.isConnected) venue.append(date);
      calendarPage.remove();
      if (current === "date") current = "venue-page";
    }
    pages = ["cover", "invitation", "venue-page"];
    if (calendarPage.isConnected) pages.push("date");
    if (enabled) pages.push("program");
    pages.push("final");
    if (!current) current = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "cover";
    for (const id of pages) sheet(id).hidden = current !== id;
    book.hidden = !names[current];
    navigate();
  }

  async function turn(next) {
    if (turning || !next || current === next) return;
    turning = true;
    const from = sheet(current);
    const to = sheet(next);
    if (names[next]) book.hidden = false;
    to.hidden = false;
    to.scrollTop = 0;
    to.inert = true;
    from.inert = true;
    document.body.classList.add("opened");
    const changingCover = !names[current] || !names[next];
    if (changingCover) nav.hidden = true;
    await flip(from, to, pages.indexOf(next) > pages.indexOf(current), compact);
    from.hidden = true;
    from.inert = false;
    to.inert = false;
    current = next;
    arrange();
    turning = false;
    window.scrollTo({top: 0, behavior: "instant"});
    sheet(current).focus({preventScroll: true});
  }

  const step = delta => turn(pages[pages.indexOf(current) + delta]);
  document.querySelector("#next").addEventListener("click", () => step(1));
  document.querySelector("#prev").addEventListener("click", () => step(-1));
  for (const link of document.querySelectorAll(".open, .back")) {
    link.addEventListener("click", event => {
      event.preventDefault();
      turn(link.hash.slice(1));
    });
  }
  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "Home") turn("cover");
  });

  let start;
  document.addEventListener("pointerdown", event => {
    start = event.isPrimary && !event.target.closest("a, button") ? event : null;
  });
  document.addEventListener("pointerup", event => {
    if (!start || event.pointerId !== start.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(dy))) step(dx < 0 ? 1 : -1);
    start = null;
  });
  layout.addEventListener("change", () => { if (!turning) arrange(); });
  arrange();
}

showProgram();
showCalendar();
setupMusic();
setupBook();
