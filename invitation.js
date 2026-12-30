// Первые кавычки — время. Пустое время не показывается.
// Чтобы убрать весь разворот, оставьте список пустым.
const schedule = [
  ["15:00", "Сбор гостей", "glasses"],
  ["15:30", "Церемония", "arch"],
  ["16:00", "Фотосессия и фуршет", "camera"],
  ["17:00", "Банкет", "dinner"],
  ["18:30", "Первый танец", "dance"],
  ["22:00", "Финал вечера", "lantern"],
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
    item.append(picture);
    if (time) {
      const start = document.createElement("time");
      start.textContent = time;
      item.append(start);
    }
    const label = document.createElement("span");
    label.textContent = title;
    item.append(label);
    const list = first.children.length < middle ? first : second;
    list.append(item);
  }
  program.hidden = false;
}

function showCalendar() {
  // Дата без времени должна оставаться одинаковой в любом часовом поясе.
  const day = new Date(document.querySelector("#wedding-date").dateTime);
  if (!Number.isFinite(day.getTime())) return;

  const month = day.toLocaleDateString("ru-RU", {month: "long", timeZone: "UTC"});
  const year = day.getUTCFullYear();
  const weekday = day.toLocaleDateString("ru-RU", {weekday: "long", day: "numeric", month: "long", timeZone: "UTC"});
  document.querySelector("#day-label").textContent = weekday.charAt(0).toUpperCase() + weekday.slice(1);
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
  const title = "Свадьба Виктории и Никиты";
  const place = document.querySelector("#venue-name").textContent + ", " + document.querySelector("#venue-city").textContent;
  const dialog = document.querySelector("#calendar-options");
  document.querySelector("#calendar-title").textContent = document.querySelector("#wedding-date").textContent;
  document.querySelector("#date-note").textContent = place;
  const google = new URL("https://calendar.google.com/calendar/render");
  google.search = new URLSearchParams({
    action: "TEMPLATE", text: title, dates: dateOnly(day) + "/" + dateOnly(next),
    location: place,
  });
  document.querySelector("#google-event").href = google.href;
  const calendar = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VN//Wedding//RU", "BEGIN:VEVENT",
    "UID:viktoria-nikita-" + dateOnly(day) + "@sondola.github.io",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
    "DTSTART;VALUE=DATE:" + dateOnly(day),
    "DTEND;VALUE=DATE:" + dateOnly(next),
    "SUMMARY:" + title,
    "LOCATION:" + place.replaceAll(",", "\\,"),
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  const file = document.querySelector("#calendar-file");
  file.href = URL.createObjectURL(
    new Blob([calendar], {type: "text/calendar;charset=utf-8"})
  );
  const help = document.querySelector("#calendar-help");
  const hint = help.textContent;
  file.addEventListener("click", () => {
    help.textContent = "Откройте Viktoria-Nikita.ics в загрузках и подтвердите добавление события.";
  });
  document.querySelector(".save-date").addEventListener("click", () => {
    help.textContent = hint;
    dialog.showModal();
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  document.querySelector("#date").hidden = false;
}

function setupMusic() {
  const button = document.querySelector("#music-toggle");
  const audio = document.querySelector("#music");
  const status = document.querySelector("#music-status");
  audio.volume = 0.7;
  document.querySelector(".controls").hidden = false;

  // Запрет автозапуска не меняет выбор гостя. До первого жеста индикатор
  // остаётся включённым, но его полоски не движутся.
  let waiting = true;
  function update() {
    button.setAttribute("aria-pressed", String(waiting || !audio.paused));
    button.classList.toggle("waiting", waiting);
    button.title = waiting ? "Музыка начнётся при нажатии на страницу. Отключить музыку"
      : audio.paused ? "Включить музыку" : "Приостановить музыку";
  }

  async function play() {
    status.textContent = "";
    try {
      await audio.play();
    } catch (error) {
      if (error.name === "AbortError" || (waiting && error.name === "NotAllowedError")) return;
      waiting = false;
      update();
      status.textContent = "Не удалось включить музыку";
      setTimeout(() => { status.textContent = ""; }, 3500);
    }
  }

  function startOnGesture(event) {
    if (!waiting || !audio.paused || button.contains(event.target)) return;
    if (event.type === "keydown" && !["ArrowLeft", "ArrowRight", "Enter", " "].includes(event.key)) return;
    play();
  }
  document.addEventListener("pointerup", startOnGesture);
  document.addEventListener("click", startOnGesture);
  document.addEventListener("keydown", startOnGesture);
  audio.addEventListener("play", () => {
    waiting = false;
    update();
  });
  audio.addEventListener("error", () => audio.pause());
  audio.addEventListener("pause", update);
  button.addEventListener("click", () => {
    const turnOff = waiting || !audio.paused;
    waiting = false;
    if (turnOff) audio.pause();
    else play();
    update();
  });
  update();
  play();
}

function setupMotion() {
  const button = document.querySelector("#motion-toggle");
  const setMotion = enabled => {
    document.documentElement.classList.toggle("no-motion", !enabled);
    button.setAttribute("aria-pressed", String(enabled));
    button.title = (enabled ? "Отключить" : "Включить") + " анимацию и лепестки";
  };
  setMotion(true);
  button.addEventListener("click", () => setMotion(button.getAttribute("aria-pressed") !== "true"));
}

const motionEnabled = () => !document.documentElement.classList.contains("no-motion");
const clamp = x => Math.max(0, Math.min(1, x));

// На развороте показываем текст следующей страницы на обороте листа.
// На узком экране и у обложки оборот — чистая бумага с золотым кантом.
function makeFold(from, to, forward, compact) {
  const spread = !compact && from.matches(".spread") && to.matches(".spread");
  const unwind = !spread && !forward;
  const right = !spread || forward;
  const dir = right ? 1 : -1;
  const face = spread ? from.children[forward ? 1 : 0] : (unwind ? to : from);
  const back = spread ? to.children[forward ? 0 : 1] : document.createElement("div");
  const still = spread && from.children[forward ? 0 : 1];
  const box = face.getBoundingClientRect();
  const {width: w, height: h} = box;
  const shade = document.createElement("div");
  const sheen = document.createElement("div");
  shade.className = "fold-shadow";
  sheen.className = "fold-sheen";
  if (spread) {
    still.style.zIndex = 1;
  } else {
    back.className = "paper-back";
    back.setAttribute("aria-hidden", "true");
    document.body.append(back);
  }
  document.body.append(shade);
  back.append(sheen);
  document.body.classList.add("turning");
  face.style.zIndex = spread ? 2 : 4;
  back.style.zIndex = spread ? 3 : 5;
  back.classList.add("folding");
  back.style.transformOrigin = (right ? "right" : "left") + " top";
  for (const layer of spread ? [shade] : [shade, back]) {
    Object.assign(layer.style, {left: box.left + "px", top: box.top + "px",
      width: w + "px", height: h + "px"});
  }
  // Две стороны бумажного листа встречаются на диагонали. Отражение
  // относительно неё сохраняет ширину листа и не растягивает буквы.
  const clip = (top, bottom) => {
    const outer = right ? "-300%" : "400%";
    const x = value => (right ? value : w - value) + "px";
    return "polygon(" + outer + " 0," + x(top) + " 0," + x(bottom) + " 100%," + outer + " 100%)";
  };
  function draw(progress) {
    const p = unwind ? 1 - progress : progress;
    const lift = Math.sin(Math.PI * p);
    const edge = w * (1 - p);
    const slope = Math.min(.54, .38 * w / h) * lift * (1.45 - p);
    const top = edge + slope * h;
    const angle = Math.atan(slope);
    const cos = Math.cos(2 * angle);
    const sin = Math.sin(2 * angle);
    const dx = (1 + cos) * top - (spread ? 0 : w);
    face.style.clipPath = clip(top, edge);
    back.style.clipPath = clip(w - top, w - edge);
    back.style.transform = "matrix(" + [cos, dir * sin, -dir * sin, cos, dir * dx, sin * top] + ")";
    // Мягкая тень на новом листе и блик на заворачивающейся стороне.
    const normal = Math.cos(angle);
    const radius = Math.min(w * .2, 145) * (.25 + .75 * lift);
    const axis = dir * Math.PI / 2;
    shade.style.background = "linear-gradient(" + (axis + dir * angle) + "rad, transparent " +
      (top * normal - 1) + "px, #48281357 " + (top * normal) + "px, #5c32182b " +
      (top * normal + .34 * radius) + "px, transparent " + (top * normal + radius) + "px)";
    const end = (w - edge) * normal;
    sheen.style.background = "linear-gradient(" + (axis - dir * angle) + "rad, transparent " +
      (end - 1.65 * radius) + "px, #5334162e " + (end - radius) + "px, #fffdfa80 " +
      (end - .37 * radius) + "px, #875f3540 " + (end - .05 * radius) + "px, #6e482b77 " + end + "px)";
    shade.style.opacity = sheen.style.opacity = Math.min(1, 5 * lift);
    back.style.setProperty("--lift", lift);
  }
  function remove() {
    shade.remove();
    sheen.remove();
    back.classList.remove("folding");
    if (!spread) back.remove();
    else still.style.removeProperty("z-index");
    for (const node of [face, back]) {
      for (const key of ["z-index", "clip-path", "transform", "transform-origin", "--lift"]) node.style.removeProperty(key);
    }
    document.body.classList.remove("turning");
  }
  return {draw, remove};
}

// Сначала гаснет свет на бумаге, затем появляются озеро и подпись.
// Все слои следуют за одним жестом, в том числе при отмене перелистывания.
function makeTwilight(entering) {
  const body = document.body;
  body.classList.add("turning", "dusk");
  function draw(progress) {
    const p = entering ? progress : 1 - progress;
    const fade = (start, end) => {
      const t = clamp((p - start) / (end - start));
      return t * t * (3 - 2 * t);
    };
    body.style.setProperty("--evening", fade(0, .54));
    body.style.setProperty("--sunset", fade(0, .37) * (1 - fade(.37, .82)));
    body.style.setProperty("--letter", fade(.38, .68));
    body.style.setProperty("--reply", fade(.47, .81));
    body.style.setProperty("--names", fade(.61, .97));
  }
  draw(0);
  return {
    draw,
    remove() {
      body.classList.remove("turning", "dusk");
      for (const key of ["--evening", "--sunset", "--letter", "--reply", "--names"]) {
        body.style.removeProperty(key);
      }
    },
  };
}

function setupBook() {
  const options = document.querySelector("#calendar-options");
  const petals = document.querySelector("#petals");
  document.querySelector(".cover").append(petals.content.cloneNode(true));
  document.body.append(petals.content.cloneNode(true));
  const book = document.querySelector("#book");
  const venue = document.querySelector("#venue-page");
  const date = document.querySelector("#date");
  const calendarPage = document.createElement("section");
  calendarPage.className = "spread";
  calendarPage.tabIndex = -1;
  calendarPage.setAttribute("aria-label", "Дата свадьбы");
  const nav = document.querySelector(".turns");
  const prev = document.querySelector("#prev");
  const nextButton = document.querySelector("#next");
  const chapter = document.querySelector("#chapter");
  const layout = matchMedia("(min-width: 900px) and (min-height: 600px) and (orientation: landscape)");
  const names = {
    invitation: "Приглашение", "venue-page": "Место встречи", date: "Дата свадьбы",
    route: "Как добраться", program: "Программа",
  };
  const enabled = !document.querySelector("#program").hidden;
  let compact, pages, current, turning = false;
  let returnToDate = false;

  function navigate() {
    document.body.dataset.page = current;
    nav.hidden = current === "cover";
    prev.disabled = false;
    nextButton.disabled = current === "final";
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
        venue.before(calendarPage);
        calendarPage.append(date);
        if (returnToDate && current === "venue-page") current = "date";
        returnToDate = false;
      }
    } else {
      if (calendarPage.isConnected) venue.append(date);
      calendarPage.remove();
      // Запомним, какая половина разворота была открыта до поворота экрана.
      if (current === "date") {
        returnToDate = true;
        current = "venue-page";
      } else if (current !== "venue-page") {
        returnToDate = false;
      }
    }
    pages = ["cover", "invitation"];
    if (calendarPage.isConnected) pages.push("date");
    pages.push("venue-page", "route");
    if (enabled) pages.push("program");
    pages.push("final");
    if (!current) current = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "cover";
    for (const id of pages) sheet(id).hidden = current !== id;
    book.hidden = !names[current];
    navigate();
  }

  function begin(next) {
    if (turning || !next || current === next) return;
    turning = true;
    prev.disabled = nextButton.disabled = true;
    const from = sheet(current);
    const to = sheet(next);
    if (names[next]) book.hidden = false;
    to.hidden = false;
    to.scrollTop = 0;
    to.inert = from.inert = true;
    document.body.classList.add("opened");
    if (!names[current] || !names[next]) nav.hidden = true;
    const forward = pages.indexOf(next) > pages.indexOf(current);
    const twilight = current === "final" || next === "final";
    let transition;
    if (motionEnabled()) {
      transition = twilight ? makeTwilight(next === "final") : makeFold(from, to, forward, compact);
    }

    let progress = 0;
    function move(fraction) {
      progress = clamp(fraction);
      transition?.draw(progress);
    }
    function finish(commit = true) {
      const first = progress;
      const last = commit ? 1 : 0;
      const turnTime = twilight ? (next === "final" ? 2100 : 1400) : 980;
      const duration = Math.abs(last - first) * (first && !twilight ? 670 : turnTime);
      const start = performance.now();
      function tick(now) {
        const t = duration && motionEnabled() ? clamp((now - start) / duration) : 1;
        if (t < 1 && transition) {
          const eased = twilight ? t : first ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
          move(first + (last - first) * eased);
          requestAnimationFrame(tick);
          return;
        }
        transition?.remove();
        to.inert = from.inert = false;
        if (commit) current = next;
        arrange();
        turning = false;
        window.scrollTo({top: 0, behavior: "instant"});
        sheet(current).focus({preventScroll: true});
      }
      tick(start);
    }
    return {move, finish};
  }

  const turn = next => begin(next)?.finish();
  const adjacent = delta => pages[pages.indexOf(current) + delta];
  const step = delta => turn(adjacent(delta));
  nextButton.addEventListener("click", () => step(1));
  prev.addEventListener("click", () => step(-1));
  for (const link of document.querySelectorAll(".open, .route-link, .back")) {
    link.addEventListener("click", event => {
      event.preventDefault();
      turn(link.hash.slice(1));
    });
  }
  document.addEventListener("keydown", event => {
    if (options.open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "Home") turn("cover");
  });

  let drag;
  document.addEventListener("pointerdown", event => {
    if (options.open || turning || !event.isPrimary || event.button || event.target.closest("a, button")) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  document.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    if (!drag.fold) {
      if (!motionEnabled() || Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(drag.y - event.clientY) * 1.5) return;
      drag.direction = Math.sign(dx);
      drag.width = Math.min(innerWidth, book.clientWidth || innerWidth);
      drag.fold = begin(adjacent(drag.direction));
      if (!drag.fold) return;
      document.body.setPointerCapture(event.pointerId);
    }
    drag.fold.move(dx * drag.direction / drag.width);
  });
  function release(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    const commit = event.type === "pointerup" && Math.abs(dx) > Math.max(48, 1.3 * Math.abs(event.clientY - drag.y));
    if (drag.fold) drag.fold.finish(commit && dx * drag.direction > 0);
    else if (commit) step(Math.sign(dx));
    drag = null;
  }
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document.addEventListener("lostpointercapture", event => {
    if (event.target === document.body) release(event);
  });
  layout.addEventListener("change", () => { if (!turning) arrange(); });
  arrange();
}

showProgram();
showCalendar();
setupMotion();
setupMusic();
setupBook();
