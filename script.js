const yesButton = document.querySelector("#yes-button");
const noButton = document.querySelector("#no-button");
const choiceStage = document.querySelector("#choice-stage");
const choiceStatus = document.querySelector("#choice-status");
const calendarDialog = document.querySelector("#calendar-dialog");
const calendarForm = document.querySelector("#calendar-form");
const dateInput = document.querySelector("#date-input");
const timeInput = document.querySelector("#time-input");
const dialogClose = document.querySelector("#dialog-close");
const confirmation = document.querySelector("#confirmation");
const confirmationMessage = document.querySelector("#confirmation-message");
const confirmationClose = document.querySelector("#confirmation-close");
const calendarMonth = document.querySelector("#calendar-month");
const calendarGrid = document.querySelector("#calendar-grid");
const prevMonth = document.querySelector("#prev-month");
const nextMonth = document.querySelector("#next-month");
const timeChips = document.querySelectorAll(".time-chip");
const formError = document.querySelector("#form-error");
const submitButton = document.querySelector(".dialog-submit");
const canvas = document.querySelector("#starfield");
const eyes = document.querySelectorAll(".constellation-eye");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Put your real email here. FormSubmit will send you the Yes + date/time.
const NOTIFY_EMAIL = "suyog.k.jha@gmail.com";
const submitButtonHtml = submitButton?.innerHTML ?? "Lock it in";

let noAttempts = 0;
let lastFocusedElement = null;
let viewDate = new Date();
let selectedDate = null;
let selectedTimeLabel = "";

function getDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function renderCalendar() {
  const today = startOfDay(new Date());
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  calendarMonth.textContent = viewDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  calendarGrid.replaceChildren();

  for (let i = 0; i < firstDay; i += 1) {
    const spacer = document.createElement("span");
    calendarGrid.append(spacer);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const cellDate = new Date(year, month, day);
    const button = document.createElement("button");
    const value = getDateString(cellDate);
    button.type = "button";
    button.className = "day-cell";
    button.textContent = String(day);
    button.dataset.date = value;

    if (cellDate < today) button.disabled = true;
    if (getDateString(today) === value) button.classList.add("is-today");
    if (dateInput.value === value) button.classList.add("is-selected");

    button.addEventListener("click", () => {
      selectedDate = cellDate;
      dateInput.value = value;
      formError.hidden = true;
      calendarGrid.querySelectorAll(".day-cell").forEach((cell) => {
        cell.classList.toggle("is-selected", cell.dataset.date === value);
      });
    });

    calendarGrid.append(button);
  }
}

function setDateDefaults() {
  const today = new Date();
  const suggested = new Date(today);
  suggested.setDate(today.getDate() + 3);
  viewDate = new Date(suggested.getFullYear(), suggested.getMonth(), 1);
  selectedDate = suggested;
  dateInput.value = getDateString(suggested);
  renderCalendar();

  const defaultChip = document.querySelector('.time-chip[data-time="19:30"]');
  timeChips.forEach((chip) => chip.classList.remove("is-selected"));
  if (defaultChip) {
    defaultChip.classList.add("is-selected");
    timeInput.value = defaultChip.dataset.time;
    selectedTimeLabel = defaultChip.textContent.trim();
  }
  formError.hidden = true;
}

function announceNoAttempt() {
  const messages = [
    "That one slipped into the dark.",
    "The stars voted for yes.",
    "Nice try. Yes is getting brighter.",
    "I think you meant the other one.",
    "The no button is a runaway comet now.",
  ];
  choiceStatus.textContent = messages[Math.min(noAttempts - 1, messages.length - 1)];
}

function moveNoButton() {
  if (!choiceStage || !noButton) return;

  noAttempts += 1;
  const stageRect = choiceStage.getBoundingClientRect();
  const buttonRect = noButton.getBoundingClientRect();
  const maxLeft = Math.max(0, stageRect.width - buttonRect.width);
  const maxTop = Math.max(0, stageRect.height - buttonRect.height);
  const currentLeft = Number.parseFloat(noButton.style.left) || 0;
  const currentTop = Number.parseFloat(noButton.style.top) || 0;
  let nextLeft = Math.random() * maxLeft;
  let nextTop = Math.random() * maxTop;

  if (maxLeft > 40 && Math.abs(nextLeft - currentLeft) < 40) {
    nextLeft = Math.max(0, maxLeft - nextLeft);
  }

  if (maxTop > 40 && Math.abs(nextTop - currentTop) < 40) {
    nextTop = Math.max(0, maxTop - nextTop);
  }

  noButton.style.left = `${nextLeft}px`;
  noButton.style.top = `${nextTop}px`;
  choiceStage.style.setProperty("--yes-scale", Math.min(1.75, 1 + noAttempts * 0.14).toFixed(2));
  announceNoAttempt();
}

function openCalendar() {
  lastFocusedElement = document.activeElement;
  setDateDefaults();
  calendarDialog.showModal();
  document.body.classList.add("dialog-open");
  prevMonth.focus();
}

function closeCalendar() {
  calendarDialog.close();
  document.body.classList.remove("dialog-open");
  lastFocusedElement?.focus();
}

function showConfirmation() {
  const readableDate = selectedDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  confirmationMessage.textContent = `It’s officially a date for ${readableDate} at ${selectedTimeLabel}. I’ll take care of the rest.`;
  confirmation.hidden = false;
  document.body.classList.add("dialog-open");
  confirmationClose.focus();
}

function hideConfirmation() {
  confirmation.hidden = true;
  document.body.classList.remove("dialog-open");
  yesButton.focus();
}

async function sendResponseEmail() {
  if (!NOTIFY_EMAIL || NOTIFY_EMAIL === "YOUR_EMAIL_HERE") {
    throw new Error("missing-email");
  }

  const readableDate = selectedDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const response = await fetch(
    `https://formsubmit.co/ajax/${encodeURIComponent(NOTIFY_EMAIL)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        _subject: "She said yes — date picked",
        _template: "table",
        _captcha: "false",
        answer: "Yes",
        date: readableDate,
        time: selectedTimeLabel,
        when: `${readableDate} at ${selectedTimeLabel}`,
      }),
    },
  );

  if (!response.ok) throw new Error("send-failed");
}

yesButton.addEventListener("click", openCalendar);

noButton.addEventListener("pointerenter", () => {
  if (!reduceMotion.matches) moveNoButton();
});

noButton.addEventListener("focus", () => {
  if (!reduceMotion.matches) moveNoButton();
});

noButton.addEventListener("click", (event) => {
  event.preventDefault();
  if (!reduceMotion.matches) {
    moveNoButton();
  } else {
    noAttempts += 1;
    announceNoAttempt();
  }
});

dialogClose.addEventListener("click", closeCalendar);

calendarDialog.addEventListener("click", (event) => {
  if (event.target === calendarDialog) closeCalendar();
});

calendarDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeCalendar();
});

prevMonth.addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
});

nextMonth.addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
});

timeChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    timeChips.forEach((other) => other.classList.remove("is-selected"));
    chip.classList.add("is-selected");
    timeInput.value = chip.dataset.time;
    selectedTimeLabel = chip.textContent.trim();
    formError.hidden = true;
  });
});

calendarForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!dateInput.value || !timeInput.value) {
    formError.textContent = "Pick a date and a time first.";
    formError.hidden = false;
    return;
  }
  formError.hidden = true;
  submitButton.disabled = true;
  submitButton.textContent = "Sending…";

  try {
    await sendResponseEmail();
    closeCalendar();
    showConfirmation();
  } catch (error) {
    formError.textContent =
      error.message === "missing-email"
        ? "Add your email in script.js first (NOTIFY_EMAIL)."
        : "Couldn’t send just yet. Try once more.";
    formError.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = submitButtonHtml;
  }
});

confirmationClose.addEventListener("click", hideConfirmation);

confirmation.addEventListener("click", (event) => {
  if (event.target === confirmation) hideConfirmation();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmation.hidden) hideConfirmation();
});

function trackEyes(event) {
  if (reduceMotion.matches) return;

  eyes.forEach((eye) => {
    const rect = eye.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (event.clientX - cx) / 180));
    const dy = Math.max(-1, Math.min(1, (event.clientY - cy) / 180));
    const iris = eye.querySelector(".iris");
    const pupil = eye.querySelector(".pupil");
    iris.style.transform = `translate(${dx * 7}px, ${dy * 6}px)`;
    pupil.style.transform = `translate(${dx * 10}px, ${dy * 9}px)`;
  });
}

window.addEventListener("pointermove", trackEyes);

function initStarfield() {
  if (!canvas || reduceMotion.matches) return;

  const ctx = canvas.getContext("2d");
  const stars = [];
  const shooting = [];
  let width = 0;
  let height = 0;
  let animationId = 0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    stars.length = 0;
    const count = Math.min(180, Math.floor((width * height) / 12000));
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.2,
        speed: Math.random() * 0.18 + 0.04,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnShootingStar() {
    shooting.push({
      x: Math.random() * width * 0.7,
      y: Math.random() * height * 0.35,
      len: 90 + Math.random() * 70,
      speed: 8 + Math.random() * 6,
      life: 0,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    stars.forEach((star) => {
      star.twinkle += 0.02;
      star.y += star.speed * 0.15;
      if (star.y > height) star.y = 0;
      const alpha = 0.35 + Math.sin(star.twinkle) * 0.35;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 246, 220, ${alpha})`;
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    shooting.forEach((shot, index) => {
      shot.x += shot.speed;
      shot.y += shot.speed * 0.35;
      shot.life += 1;
      ctx.strokeStyle = "rgba(255, 232, 170, 0.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(shot.x, shot.y);
      ctx.lineTo(shot.x - shot.len, shot.y - shot.len * 0.35);
      ctx.stroke();
      if (shot.life > 48 || shot.x > width + 40) shooting.splice(index, 1);
    });

    if (Math.random() < 0.008 && shooting.length < 2) spawnShootingStar();
    animationId = window.requestAnimationFrame(draw);
  }

  resize();
  draw();
  window.addEventListener("resize", resize);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.cancelAnimationFrame(animationId);
    } else {
      draw();
    }
  });
}

initStarfield();
setDateDefaults();
