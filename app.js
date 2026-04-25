const STORAGE_KEY = "local-loop-activities-v1";

const defaultActivities = [
  {
    id: "beach-volley",
    title: "Beach volleyball",
    place: "Marina beach court",
    category: "sports",
    host: "Nadia",
    time: "Today, 18:30",
    distance: 0.4,
    members: 7,
    required: 8,
    x: 63,
    y: 61,
    description: "Friendly game, mixed level, bring water.",
    tags: ["court", "sunset", "all levels"],
    messages: [
      { author: "Nadia", text: "We have the court from 18:30. One more player and we lock it in." },
      { author: "Karim", text: "I can bring an extra ball." }
    ]
  },
  {
    id: "language-cafe",
    title: "Arabic and French cafe table",
    place: "Corner roast cafe",
    category: "social",
    host: "Youssef",
    time: "Tonight, 20:00",
    distance: 0.8,
    members: 3,
    required: 6,
    x: 42,
    y: 44,
    description: "Low pressure language swap for locals and newcomers.",
    tags: ["language", "coffee", "newcomer friendly"],
    messages: [
      { author: "Youssef", text: "I reserved a table near the window." }
    ]
  },
  {
    id: "gallery-walk",
    title: "Gallery walk",
    place: "Old town arts lane",
    category: "culture",
    host: "Mira",
    time: "Tomorrow, 11:00",
    distance: 1.6,
    members: 4,
    required: 4,
    x: 29,
    y: 32,
    description: "Short route through three small galleries, then tea.",
    tags: ["art", "walking", "ready"],
    messages: [
      { author: "Mira", text: "We are full. Meet outside the blue door at 10:55?" },
      { author: "Lena", text: "Perfect, I will be there." }
    ]
  },
  {
    id: "food-market",
    title: "Street food loop",
    place: "Central market gate",
    category: "food",
    host: "Sam",
    time: "Friday, 19:00",
    distance: 2.1,
    members: 2,
    required: 5,
    x: 53,
    y: 27,
    description: "Try three stalls and compare local favorites.",
    tags: ["market", "budget", "walkable"],
    messages: [
      { author: "Sam", text: "I know a good first stop near the market entrance." }
    ]
  },
  {
    id: "five-a-side",
    title: "Five-a-side football",
    place: "Riverside turf",
    category: "sports",
    host: "Omar",
    time: "Sunday, 17:00",
    distance: 1.2,
    members: 8,
    required: 10,
    x: 72,
    y: 38,
    description: "Casual match, split teams on arrival.",
    tags: ["turf", "casual", "boots"],
    messages: [
      { author: "Omar", text: "Two more and I will confirm the pitch." }
    ]
  }
];

const state = {
  activities: loadActivities(),
  filter: "all",
  selectedId: "beach-volley",
  located: false,
  location: null,
  activeChatId: null,
  zoom: 1
};

const elements = {
  activityList: document.querySelector("#activityList"),
  visibleCount: document.querySelector("#visibleCount"),
  markersLayer: document.querySelector("#markersLayer"),
  mapCanvas: document.querySelector("#mapCanvas"),
  locateBtn: document.querySelector("#locateBtn"),
  centerMapBtn: document.querySelector("#centerMapBtn"),
  zoomInBtn: document.querySelector("#zoomInBtn"),
  zoomOutBtn: document.querySelector("#zoomOutBtn"),
  createInviteBtn: document.querySelector("#createInviteBtn"),
  inviteDialog: document.querySelector("#inviteDialog"),
  inviteForm: document.querySelector("#inviteForm"),
  closeInviteBtn: document.querySelector("#closeInviteBtn"),
  cancelInviteBtn: document.querySelector("#cancelInviteBtn"),
  chatDialog: document.querySelector("#chatDialog"),
  closeChatBtn: document.querySelector("#closeChatBtn"),
  chatTitle: document.querySelector("#chatTitle"),
  chatMeta: document.querySelector("#chatMeta"),
  chatLog: document.querySelector("#chatLog"),
  chatForm: document.querySelector("#chatForm"),
  chatInput: document.querySelector("#chatInput"),
  locationName: document.querySelector("#locationName"),
  locationStatus: document.querySelector("#locationStatus"),
  coordinatePill: document.querySelector("#coordinatePill"),
  toast: document.querySelector("#toast")
};

const categoryLabels = {
  sports: "Sports",
  social: "Social",
  culture: "Culture",
  food: "Food"
};

const markerLetters = {
  sports: "S",
  social: "M",
  culture: "C",
  food: "F"
};

function loadActivities() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return structuredClone(defaultActivities);
  }

  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return structuredClone(defaultActivities);
  }
}

function saveActivities() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.activities));
}

function visibleActivities() {
  return state.activities
    .filter((activity) => state.filter === "all" || activity.category === state.filter)
    .sort((a, b) => a.distance - b.distance);
}

function isReady(activity) {
  return activity.members >= activity.required;
}

function spotsLeft(activity) {
  return Math.max(activity.required - activity.members, 0);
}

function render() {
  renderActivities();
  renderMarkers();
  drawMap();
}

function renderActivities() {
  const activities = visibleActivities();
  elements.visibleCount.textContent = activities.length.toString();

  elements.activityList.innerHTML = activities
    .map((activity) => {
      const fill = Math.min((activity.members / activity.required) * 100, 100);
      const ready = isReady(activity);
      const selected = state.selectedId === activity.id ? " selected" : "";
      const joined = activity.joined ? "Joined" : "Join";
      const spots = spotsLeft(activity);
      const chatDisabled = ready ? "" : "disabled aria-disabled=\"true\"";

      return `
        <article class="activity-card${selected}" data-id="${activity.id}">
          <div class="activity-topline">
            <h3>${escapeHtml(activity.title)}</h3>
            <span class="activity-distance">${activity.distance.toFixed(1)} km</span>
          </div>
          <p class="activity-place">${escapeHtml(activity.place)}</p>
          <div class="activity-meta">
            <span>${categoryLabels[activity.category]}</span>
            <span>${escapeHtml(activity.time)}</span>
            <span>Hosted by ${escapeHtml(activity.host)}</span>
          </div>
          <div class="spots-row" aria-label="${activity.members} of ${activity.required} people joined">
            <div class="spots-track">
              <div class="spots-fill" style="--fill: ${fill}%"></div>
            </div>
            <span class="spots-label">${activity.members}/${activity.required}</span>
          </div>
          <div class="tag-row">
            ${activity.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
          </div>
          <div class="activity-actions">
            ${
              ready
                ? `<span class="filled-badge">Ready to plan</span>`
                : `<button class="ghost-action" type="button" data-action="join">${joined} · ${spots} left</button>`
            }
            <button class="primary-action" type="button" data-action="chat" ${chatDisabled}>Chat</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMarkers() {
  const activities = visibleActivities();
  const markers = activities
    .map((activity) => {
      const selected = state.selectedId === activity.id ? " selected" : "";
      const ready = isReady(activity) ? " ready" : "";
      return `
        <button class="map-marker${ready}${selected}" type="button" data-id="${activity.id}" style="--x: ${activity.x}%; --y: ${activity.y}%;" aria-label="${escapeHtml(activity.title)}">
          <span>${markerLetters[activity.category]}</span>
        </button>
        <div class="marker-label" style="--x: ${activity.x}%; --y: ${activity.y}%;">${escapeHtml(activity.title)}</div>
      `;
    })
    .join("");

  elements.markersLayer.innerHTML = `
    <button class="map-marker user" type="button" style="--x: 50%; --y: 56%;" aria-label="Your location">
      <span>Y</span>
    </button>
    ${markers}
  `;
}

function drawMap() {
  const canvas = elements.mapCanvas;
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const w = rect.width;
  const h = rect.height;

  ctx.fillStyle = "#dfe8e4";
  ctx.fillRect(0, 0, w, h);

  drawWater(ctx, w, h);
  drawParks(ctx, w, h);
  drawRoads(ctx, w, h);
  drawBlocks(ctx, w, h);
  drawLabels(ctx, w, h);
}

function drawWater(ctx, w, h) {
  ctx.fillStyle = "#bcdbe5";
  ctx.beginPath();
  ctx.moveTo(w * 0.76, 0);
  ctx.bezierCurveTo(w * 0.86, h * 0.2, w * 0.8, h * 0.52, w, h * 0.75);
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(47, 125, 120, 0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.73, 0);
  ctx.bezierCurveTo(w * 0.84, h * 0.22, w * 0.77, h * 0.54, w, h * 0.78);
  ctx.stroke();
}

function drawParks(ctx, w, h) {
  const parks = [
    [0.09, 0.16, 0.24, 0.19],
    [0.59, 0.66, 0.2, 0.18],
    [0.34, 0.52, 0.17, 0.15]
  ];

  parks.forEach(([x, y, width, height]) => {
    ctx.fillStyle = "#bfd7b5";
    roundedRect(ctx, w * x, h * y, w * width, h * height, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(95, 157, 99, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawRoads(ctx, w, h) {
  ctx.lineCap = "round";
  const roads = [
    { width: 20, color: "#f7f5ec", path: [[0.08, 0.78], [0.25, 0.64], [0.49, 0.58], [0.71, 0.38], [0.92, 0.31]] },
    { width: 15, color: "#fffaf1", path: [[0.18, 0.05], [0.24, 0.25], [0.28, 0.48], [0.33, 0.92]] },
    { width: 14, color: "#fffaf1", path: [[0.04, 0.39], [0.28, 0.42], [0.47, 0.36], [0.68, 0.22]] },
    { width: 12, color: "#fffaf1", path: [[0.54, 0.08], [0.53, 0.29], [0.58, 0.49], [0.54, 0.84]] },
    { width: 11, color: "#fffaf1", path: [[0.11, 0.62], [0.31, 0.68], [0.47, 0.78], [0.73, 0.86]] }
  ];

  roads.forEach((road) => {
    ctx.strokeStyle = "#c8d0cc";
    ctx.lineWidth = road.width + 4;
    drawPath(ctx, road.path, w, h);
    ctx.stroke();

    ctx.strokeStyle = road.color;
    ctx.lineWidth = road.width;
    drawPath(ctx, road.path, w, h);
    ctx.stroke();
  });
}

function drawBlocks(ctx, w, h) {
  const blocks = [
    [0.1, 0.48, 0.12, 0.08],
    [0.36, 0.2, 0.12, 0.09],
    [0.64, 0.48, 0.11, 0.08],
    [0.42, 0.7, 0.1, 0.09],
    [0.18, 0.82, 0.12, 0.07],
    [0.68, 0.12, 0.08, 0.07]
  ];

  blocks.forEach(([x, y, width, height], index) => {
    ctx.fillStyle = index % 2 ? "#ece8dd" : "#e8e1d3";
    roundedRect(ctx, w * x, h * y, w * width, h * height, 8);
    ctx.fill();
  });
}

function drawLabels(ctx, w, h) {
  const labels = [
    ["Marina", 0.73, 0.68],
    ["Old town", 0.23, 0.29],
    ["Market", 0.49, 0.22],
    ["Riverside", 0.72, 0.34]
  ];

  ctx.font = "700 13px Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";

  labels.forEach(([label, x, y]) => {
    const px = w * x;
    const py = h * y;
    const metrics = ctx.measureText(label);
    ctx.fillStyle = "rgba(255, 255, 255, 0.74)";
    roundedRect(ctx, px - metrics.width / 2 - 8, py - 13, metrics.width + 16, 26, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(24, 35, 33, 0.62)";
    ctx.fillText(label, px - metrics.width / 2, py);
  });
}

function drawPath(ctx, points, w, h) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    const px = x * w;
    const py = y * h;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  });
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function selectActivity(id) {
  state.selectedId = id;
  render();

  const card = elements.activityList.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (card) {
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function joinActivity(id) {
  const activity = state.activities.find((item) => item.id === id);
  if (!activity || activity.joined || isReady(activity)) return;

  activity.members += 1;
  activity.joined = true;
  activity.messages.push({ author: "You", text: "I joined. Excited to plan this." });
  saveActivities();
  render();

  if (isReady(activity)) {
    showToast(`${activity.title} is full. Planning chat is open.`);
    openChat(activity.id);
  } else {
    showToast(`You joined ${activity.title}. ${spotsLeft(activity)} spot${spotsLeft(activity) === 1 ? "" : "s"} left.`);
  }
}

function openChat(id) {
  const activity = state.activities.find((item) => item.id === id);
  if (!activity || !isReady(activity)) return;

  state.activeChatId = id;
  elements.chatTitle.textContent = activity.title;
  elements.chatMeta.innerHTML = `
    <span class="tag">${escapeHtml(activity.place)}</span>
    <span class="tag">${escapeHtml(activity.time)}</span>
    <span class="tag">${activity.members}/${activity.required} joined</span>
  `;
  renderChat(activity);
  elements.chatDialog.showModal();
}

function renderChat(activity) {
  elements.chatLog.innerHTML = activity.messages
    .map((message) => `
      <div class="message${message.author === "You" ? " me" : ""}">
        <strong>${escapeHtml(message.author)}</strong>
        <p>${escapeHtml(message.text)}</p>
      </div>
    `)
    .join("");
  elements.chatLog.scrollTop = elements.chatLog.scrollHeight;
}

function createInvite(formData) {
  const required = Number(formData.get("required"));
  const category = formData.get("category");
  const id = `invite-${Date.now()}`;
  const nextIndex = state.activities.length;

  const activity = {
    id,
    title: formData.get("title").trim(),
    place: formData.get("place").trim(),
    category,
    host: "You",
    time: formData.get("time").trim(),
    distance: Number((0.3 + Math.random() * 1.8).toFixed(1)),
    members: 1,
    required,
    joined: true,
    x: 28 + ((nextIndex * 17) % 50),
    y: 24 + ((nextIndex * 23) % 48),
    description: formData.get("description").trim() || "Open invite for people nearby.",
    tags: ["new invite", categoryLabels[category].toLowerCase(), `${required - 1} spots`],
    messages: [
      { author: "You", text: "I created this invite. Join when you are in." }
    ]
  };

  state.activities.unshift(activity);
  state.selectedId = id;
  saveActivities();
  render();
  showToast("Invitation published on the nearby board.");
}

function requestLocation() {
  if (!navigator.geolocation) {
    showToast("Geolocation is not available in this browser.");
    return;
  }

  elements.locationStatus.textContent = "Asking the browser for your location...";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      state.located = true;
      state.location = { latitude, longitude };
      elements.locationName.textContent = "Your current area";
      elements.locationStatus.textContent = "Suggestions are now tuned around your current position.";
      elements.coordinatePill.textContent = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
      tuneDistances(latitude, longitude);
      saveActivities();
      render();
      showToast("Location set. Nearby activities refreshed.");
    },
    () => {
      elements.locationStatus.textContent = "Location permission was not granted. Using the demo neighborhood.";
      elements.coordinatePill.textContent = "Demo";
      showToast("Using demo location for now.");
    },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
  );
}

function tuneDistances(latitude, longitude) {
  const seed = Math.abs(Math.sin(latitude) + Math.cos(longitude));
  state.activities = state.activities.map((activity, index) => {
    const adjusted = 0.35 + ((seed + index * 0.37) % 2.2);
    return {
      ...activity,
      distance: Number(adjusted.toFixed(1))
    };
  });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2600);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    document.querySelectorAll(".filter-chip").forEach((chip) => {
      const isActive = chip === button;
      chip.classList.toggle("active", isActive);
      chip.setAttribute("aria-selected", isActive.toString());
    });
    render();
  });
});

elements.activityList.addEventListener("click", (event) => {
  const card = event.target.closest(".activity-card");
  if (!card) return;

  const id = card.dataset.id;
  const action = event.target.closest("[data-action]")?.dataset.action;
  selectActivity(id);

  if (action === "join") {
    joinActivity(id);
  }

  if (action === "chat") {
    openChat(id);
  }
});

elements.markersLayer.addEventListener("click", (event) => {
  const marker = event.target.closest(".map-marker[data-id]");
  if (marker) {
    selectActivity(marker.dataset.id);
  }
});

elements.locateBtn.addEventListener("click", requestLocation);
elements.centerMapBtn.addEventListener("click", () => showToast("Map centered on your area."));
elements.zoomInBtn.addEventListener("click", () => {
  state.zoom = Math.min(state.zoom + 0.2, 1.8);
  elements.mapCanvas.style.transform = `scale(${state.zoom})`;
  elements.mapCanvas.style.transformOrigin = "50% 56%";
  showToast(`Zoom ${Math.round(state.zoom * 100)}%`);
});
elements.zoomOutBtn.addEventListener("click", () => {
  state.zoom = Math.max(state.zoom - 0.2, 0.8);
  elements.mapCanvas.style.transform = `scale(${state.zoom})`;
  showToast(`Zoom ${Math.round(state.zoom * 100)}%`);
});

elements.createInviteBtn.addEventListener("click", () => elements.inviteDialog.showModal());
elements.closeInviteBtn.addEventListener("click", () => elements.inviteDialog.close());
elements.cancelInviteBtn.addEventListener("click", () => elements.inviteDialog.close());
elements.closeChatBtn.addEventListener("click", () => elements.chatDialog.close());

elements.inviteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  createInvite(new FormData(elements.inviteForm));
  elements.inviteForm.reset();
  elements.inviteDialog.close();
});

elements.chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = elements.chatInput.value.trim();
  if (!text || !state.activeChatId) return;

  const activity = state.activities.find((item) => item.id === state.activeChatId);
  activity.messages.push({ author: "You", text });
  elements.chatInput.value = "";
  saveActivities();
  renderChat(activity);
});

window.addEventListener("resize", drawMap);

render();
