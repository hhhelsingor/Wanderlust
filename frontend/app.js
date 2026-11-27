import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import landData from "./earth-land.geojson";

const globeEl = document.querySelector("#globe"), statusEl = document.querySelector("#globe-status");
const recordsEl = document.querySelector("#records"), form = document.querySelector("#inspiration-form");
const messageEl = document.querySelector("#form-message"), selectionEl = document.querySelector("#selection");
const titleInput = form.elements.title, latitudeInput = form.elements.latitude, longitudeInput = form.elements.longitude;
const searchInput = document.querySelector("#collection-search"), categoryFilter = document.querySelector("#category-filter"), tagFilter = document.querySelector("#tag-filter");
let records = [], sources = [], collectionError = null, collectionLoaded = false, selectedId, selectionVersion = 0, renderer, scene, camera, controls, animationId, raycaster, markerObjects = [], globeReady = false;
let earthMesh, detailTimer;
let detailMap, detailMapVisible = false, detailMapFailed = false, detailMapMarkers = [];
let editingSelection = false;
let collectionVersion = 0;
const dialogOpeners = new WeakMap();
const dialogParents = new WeakMap();
let sourceDetailId = null, markerIndexSignature = "";
const navigationState = {
  mode: "globe",
  center: {latitude: 0, longitude: 0},
  globeDistance: 6.3,
  detailZoom: null,
  selectedId: null,
  transitionDirection: null,
  markers: [],
};
const GLOBE_TO_DETAIL_DISTANCE = 5.8;
const DETAIL_TO_GLOBE_ZOOM = 3.4;
const DETAIL_START_ZOOM = 3.4;
const DETAIL_MAX_ZOOM = 13;
const MAP_ZOOM_STEP = .75;
const collectionFailureMode = new URLSearchParams(location.search).get("collection") === "fail";
const filters = {search: "", category: "", tag: ""};

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
const coordinates = (record) => record.latitude !== null && record.longitude !== null;
const usableUrl = (value) => { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : null; } catch { return null; } };
const sourceLabel = (source) => source.title || source.url || "Untitled source";
const youtubeVideoId = (value) => {
  try {
    const url = new URL(value);
    const host = (url.hostname || "").toLowerCase();
    const youtubeHost = ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host);
    const id = host === "youtu.be" || host === "www.youtu.be"
      ? url.pathname.split("/").filter(Boolean)[0]
      : youtubeHost && url.pathname === "/watch"
        ? url.searchParams.get("v")
        : youtubeHost && /\/(shorts|embed)\//.test(url.pathname)
          ? url.pathname.split("/").filter(Boolean)[1]
          : null;
    return id && /^[A-Za-z0-9_-]+$/.test(id) ? id : null;
  } catch {
    return null;
  }
};
const youtubePlaybackUrl = (value, seconds = 0) => {
  const id = youtubeVideoId(value);
  return id ? `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${seconds}s` : null;
};
const sourceTitleMarkup = (source, {playbackSeconds} = {}) => {
  const label = esc(sourceLabel(source)), url = usableUrl(source.url);
  const playback = playbackSeconds === undefined ? null : youtubePlaybackUrl(url, playbackSeconds);
  return url ? `<a class="source-link" href="${esc(playback || url)}" target="_blank" rel="noopener">${label}</a>` : `<span class="source-plain">${label}</span>`;
};

function visibleLocatedRecords() {
  const located = filteredRecords().filter(coordinates);
  if (detailMapVisible && detailMap) {
    if (!detailMap.isStyleLoaded() || !detailMap.getLayer("unclustered")) return [];
    const rendered = detailMap.queryRenderedFeatures({layers: ["unclustered"]});
    const visible = new Set(rendered.map((feature) => feature.properties?.id).filter(Boolean));
    return located.filter((record) => visible.has(record.id));
  }
  if (!globeReady) return [];
  const visible = new Set(markerObjects.filter((marker) => marker.visible).map((marker) => marker.userData.id));
  return located.filter((record) => visible.has(record.id));
}
function renderMarkerIndex() {
  const index = document.querySelector("#globe-markers");
  if (!index) return;
  const visible = visibleLocatedRecords();
  const signature = `${selectedId || ""}|${visible.map((record) => record.id).join(",")}`;
  if (signature === markerIndexSignature) return;
  markerIndexSignature = signature;
  index.hidden = !visible.length;
  if (!visible.length) {
    index.innerHTML = "";
    return;
  }
  index.innerHTML = `<span class="marker-index-label">Located inspirations</span>${visible.map((record) => `<button type="button" class="marker-choice ${record.id === selectedId ? "selected" : ""}" data-id="${esc(record.id)}">${esc(record.title)}<small>${record.latitude.toFixed(2)}°, ${record.longitude.toFixed(2)}°</small></button>`).join("")}`;
  index.querySelectorAll("[data-id]").forEach((button) => button.addEventListener("click", () => selectRecord(button.dataset.id)));
}

function renderList() {
  const visible = filteredRecords();
  renderMarkerIndex();
  document.querySelector("#filter-summary").textContent = filters.search || filters.category || filters.tag ? `Showing ${visible.length} matching ${visible.length === 1 ? "inspiration" : "inspirations"}.` : "";
  const countText = collectionError ? "Unavailable" : `${visible.length} of ${records.length} ${records.length === 1 ? "inspiration" : "inspirations"}`;
  document.querySelector("#count").textContent = countText;
  document.querySelector("#toolbar-count").textContent = records.length ? `${records.length}` : "";
  if (collectionError) {
    recordsEl.innerHTML = `<li class="empty error-state" role="alert">${esc(collectionError)} Please try again.</li>`;
    return;
  }
  if (!collectionLoaded) {
    recordsEl.innerHTML = '<li class="empty">Loading saved inspirations…</li>';
    return;
  }
  if (!records.length) {
    recordsEl.innerHTML = '<li class="empty">No inspirations saved yet. Your next idea can start with a title.</li>';
    return;
  }
  if (!visible.length) {
    recordsEl.innerHTML = '<li class="empty">No inspirations match these filters. Try clearing or changing your search.</li>';
    return;
  }
  recordsEl.innerHTML = visible.map((r) => `<li><button class="record ${r.id === selectedId ? "selected" : ""}" data-id="${esc(r.id)}">
    <span><strong>${esc(r.title)}</strong><small>${coordinates(r) ? `${r.latitude.toFixed(4)}°, ${r.longitude.toFixed(4)}°` : "Location not recorded"}${r.description ? ` · ${esc(r.description)}` : ""}${r.categories?.length ? ` · ${esc(r.categories.join(", "))}` : ""}${r.tags?.length ? ` · #${esc(r.tags.join(", #"))}` : ""}</small></span>
    <i class="dot ${coordinates(r) ? "" : "unlocated"}" aria-hidden="true"></i></button></li>`).join("");
  recordsEl.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => selectRecord(button.dataset.id)));
}
function filteredRecords() {
  const query = filters.search.toLocaleLowerCase();
  return records.filter((record) => {
    const searchable = [record.title, record.description, record.personal_note, ...(record.categories || []), ...(record.tags || [])].filter(Boolean).join(" ").toLocaleLowerCase();
    return (!query || searchable.includes(query))
      && (!filters.category || (record.categories || []).some((value) => value.toLocaleLowerCase() === filters.category.toLocaleLowerCase()))
      && (!filters.tag || (record.tags || []).some((value) => value.toLocaleLowerCase() === filters.tag.toLocaleLowerCase()));
  });
}
function updateFilterOptions() {
  const options = (field) => [...new Map(records.flatMap((record) => record[field] || []).map((value) => [value.toLocaleLowerCase(), value])).values()].sort((a, b) => a.localeCompare(b));
  const fill = (select, values, label) => { const selected = select.value; select.innerHTML = `<option value="">All ${label}</option>${values.map((value) => `<option value="${esc(value)}">${esc(value)}</option>`).join("")}`; select.value = values.some((value) => value.toLocaleLowerCase() === selected.toLocaleLowerCase()) ? selected : ""; };
  fill(categoryFilter, options("categories"), "categories"); fill(tagFilter, options("tags"), "tags");
  filters.category = categoryFilter.value; filters.tag = tagFilter.value;
}
function applyFilters() {
  filters.search = searchInput.value.trim(); filters.category = categoryFilter.value; filters.tag = tagFilter.value;
  syncNavigationMarkers(); renderList(); rebuildMarkers(); updateDetailMapData(); refreshGlobeStatus(filteredRecords());
}
function selectRecord(id, {edit = false} = {}) {
  const record = records.find((item) => item.id === id); if (!record) return;
  selectedId = id; navigationState.selectedId = id; editingSelection = edit; selectionVersion += 1; const currentSelection = selectionVersion; renderList();
  const placePanel = document.querySelector("#place-panel");
  openPanel(placePanel);
  selectionEl.classList.toggle("is-editing", edit); selectionEl.dataset.editing = String(edit);
  const value = (field) => esc(record[field] ?? "");
  selectionEl.innerHTML = `<div class="place-summary"><h3>${esc(record.title)}</h3>${record.description ? `<p>${esc(record.description)}</p>` : ""}${record.personal_note ? `<dl><dt>Personal note</dt><dd>${esc(record.personal_note)}</dd></dl>` : ""}<dl><dt>Location</dt><dd>${coordinates(record) ? `${record.latitude.toFixed(4)}°, ${record.longitude.toFixed(4)}°` : "Location not recorded"}</dd>${record.categories?.length ? `<dt>Categories</dt><dd>${esc(record.categories.join(", "))}</dd>` : ""}${record.tags?.length ? `<dt>Tags</dt><dd>${esc(record.tags.join(", "))}</dd>` : ""}</dl><div class="edit-actions"><button type="button" class="primary" id="edit-inspiration">Edit</button><button type="button" class="danger" id="delete-inspiration">Delete inspiration</button></div></div>
    <form class="edit-form" id="edit-form">
      <label>Title <input name="title" required maxlength="200" value="${value("title")}" aria-describedby="edit-title-error"><span id="edit-title-error" class="field-error" role="alert"></span></label>
      <label>Description <span class="optional">(optional)</span><textarea name="description" rows="2">${value("description")}</textarea></label>
      <label>Personal note <span class="optional">(optional)</span><textarea name="personal_note" rows="2">${value("personal_note")}</textarea></label>
      <fieldset><legend>Location <span class="optional">(optional)</span></legend><label>Paste coordinates <span class="optional">(latitude, longitude)</span><input name="coordinates-paste" type="text" inputmode="decimal" placeholder="25.1388049554517, 55.127674195745826" aria-describedby="edit-coordinates-paste-error"><span id="edit-coordinates-paste-error" class="field-error" role="alert"></span></label><div class="coordinates">
        <label>Latitude<input name="latitude" type="text" inputmode="decimal" value="${value("latitude")}" aria-describedby="edit-location-error"></label>
        <label>Longitude<input name="longitude" type="text" inputmode="decimal" value="${value("longitude")}" aria-describedby="edit-location-error"></label>
      </div><span id="edit-location-error" class="field-error" role="alert"></span></fieldset>
      <label>Categories <span class="optional">(comma-separated)</span><input name="categories" value="${esc((record.categories || []).join(", "))}"></label>
      <label>Tags <span class="optional">(comma-separated)</span><input name="tags" value="${esc((record.tags || []).join(", "))}"></label>
      <div class="edit-actions"><button class="primary" type="submit">Save changes</button><button type="button" id="delete-inspiration-edit" class="danger">Delete inspiration</button></div>
      <p id="edit-message" class="form-message" role="alert" aria-live="assertive"></p>
    </form><section class="source-panel" id="inspiration-sources" aria-labelledby="inspiration-sources-title"><h4 id="inspiration-sources-title">Sources for this inspiration</h4><p class="hint">Loading sources…</p></section>`;
  const editForm = document.querySelector("#edit-form");
  const editMessage = document.querySelector("#edit-message");
  editForm.noValidate = true;
  document.querySelector("#edit-inspiration").addEventListener("click", () => selectRecord(id, {edit: true}));
  const deleteInspiration = async () => {
    if (!await confirmAction(`Delete “${record.title}”? This removes the inspiration and its linked source associations and observations, but does not delete the source records themselves.`, "Delete inspiration")) return;
    const editMessage = document.querySelector("#edit-message");
    if (editMessage) { editMessage.textContent = "Deleting…"; editMessage.className = "form-message"; }
    try {
      const response = await fetch(`/api/inspirations/${encodeURIComponent(id)}`, {method:"DELETE"});
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) throw new Error(result.error || "The inspiration could not be deleted.");
      collectionVersion += 1;
      records = records.filter((item) => item.id !== id);
      updateFilterOptions(); selectedId = undefined; navigationState.selectedId = null;
      renderList(); rebuildMarkers(); refreshGlobeStatus(filteredRecords()); closePanel(document.querySelector("#place-panel"));
    } catch (error) {
      if (editMessage) { editMessage.textContent = error.message; editMessage.className = "form-message error"; }
    }
  };
  document.querySelector("#delete-inspiration").addEventListener("click", deleteInspiration);
  document.querySelector("#delete-inspiration-edit").addEventListener("click", deleteInspiration);
  const editInputs = {
    title: editForm.elements.title,
    latitude: editForm.elements.latitude,
    longitude: editForm.elements.longitude,
  };
  wireCoordinatePaste(editForm, editInputs.latitude, editInputs.longitude, editForm.elements["coordinates-paste"], "edit-coordinates-paste-error");
  const editError = (id, message) => { document.querySelector(`#${id}`).textContent = message; };
  const clearEditValidation = () => {
    Object.values(editInputs).forEach((input) => input.removeAttribute("aria-invalid"));
    editError("edit-title-error", "");
    editError("edit-location-error", "");
  };
  const editValidationError = (inputs, message, errorId) => {
    inputs.forEach((input) => input.setAttribute("aria-invalid", "true"));
    editError(errorId, message);
  };
  editForm.addEventListener("submit", async (event) => {
    event.preventDefault(); editMessage.textContent = ""; editMessage.className = "form-message";
    const data = Object.fromEntries(new FormData(editForm));
    const latitude = data.latitude.trim(), longitude = data.longitude.trim();
    clearEditValidation();
    if (editForm.coordinatePasteValid && !editForm.coordinatePasteValid()) {
      editMessage.textContent = "Please correct the pasted coordinates before saving.";
      editMessage.className = "form-message error";
      editForm.elements["coordinates-paste"].focus();
      return;
    }
    if (!data.title.trim()) { editValidationError([editInputs.title], "Enter a title.", "edit-title-error"); return; }
    if (data.title.trim().length > 200) { editValidationError([editInputs.title], "Use a title of 200 characters or fewer.", "edit-title-error"); return; }
    if ((latitude === "") !== (longitude === "")) {
      editValidationError([editInputs.latitude, editInputs.longitude], "Enter both latitude and longitude, or leave both blank.", "edit-location-error"); return;
    }
    const coordinateErrors = [];
    if (latitude && (!Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90)) {
      coordinateErrors.push("Latitude must be between −90 and 90.");
    }
    if (longitude && (!Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180)) {
      coordinateErrors.push("Longitude must be between −180 and 180.");
    }
    if (coordinateErrors.length) {
      editValidationError([editInputs.latitude, editInputs.longitude], coordinateErrors.join(" "), "edit-location-error"); return;
    }
    const list = (text) => text.split(",").map((item) => item.trim()).filter(Boolean);
    const payload = {
      title: data.title, description: data.description || null, personal_note: data.personal_note || null,
      latitude: latitude === "" ? null : Number(latitude), longitude: longitude === "" ? null : Number(longitude),
      categories: list(data.categories), tags: list(data.tags)
    };
    editMessage.textContent = "Saving changes…";
    try {
      const response = await fetch(`/api/inspirations/${encodeURIComponent(id)}`, {method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)});
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "The inspiration could not be updated.");
      collectionVersion += 1;
      records = records.map((item) => item.id === id ? result : item);
      updateFilterOptions();
      renderList(); rebuildMarkers(); refreshGlobeStatus(filteredRecords()); selectRecord(id, {edit: true});
      document.querySelector("#edit-message").textContent = "Changes saved.";
      document.querySelector("#edit-message").className = "form-message success";
    } catch (error) { editMessage.textContent = error.message; editMessage.className = "form-message error"; }
  });
  markerObjects.forEach((marker) => {
    marker.userData.halo.visible = marker.userData.id === id;
  });
  const marker = markerObjects.find((item) => item.userData.id === id);
  if (marker && controls && camera) {
    if (detailMapVisible && detailMap && coordinates(record)) {
      detailMap.flyTo({center: [record.longitude, record.latitude], essential: true});
    } else {
      const distance = camera.position.distanceTo(controls.target);
      controls.target.copy(marker.position).multiplyScalar(.16);
      camera.position.copy(marker.position.clone().normalize().multiplyScalar(distance).add(controls.target));
      controls.update();
    }
  }
  updateDetailMapData();
  loadInspirationSources(id, currentSelection);
}
async function loadInspirationSources(inspirationId, requestSelection = selectionVersion) {
  const panel = document.querySelector("#inspiration-sources");
  if (!panel) return;
  try {
    const response = await fetch(`/api/inspirations/${encodeURIComponent(inspirationId)}/sources`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Sources could not be loaded.");
    if (requestSelection !== selectionVersion || selectedId !== inspirationId) return;
    const linked = result.sources || [];
    const options = sources.filter((source) => !linked.some((item) => item.id === source.id));
    panel.innerHTML = `<h4 id="inspiration-sources-title">Sources for this inspiration</h4>
      ${linked.length ? `<ul class="record-list linked-source-list">${linked.map((source) => {
        const observations = source.observations || [];
        const statements = observations.map((observation) => observation.statement).filter(Boolean);
        const timestamps = observations.flatMap((observation) => observation.timestamps || []);
        const summary = statements.length ? statements.join(" · ") : timestamps.length ? `${timestamps.length} timestamp${timestamps.length === 1 ? "" : "s"}` : "Source only";
        return `<li class="source-item source-association"><div class="source-header"><div class="source-title">${sourceTitleMarkup(source, {playbackSeconds: 0})}</div><small>${esc(source.source_type || "Type not recorded")}</small></div><div class="link-summary">${esc(summary)}${timestamps.length ? `<ul class="timestamp-list">${timestamps.map((timestamp) => `<li>${timestamp.linkable ? `<a href="${esc(timestamp.action_url)}" target="_blank" rel="noopener">${esc(timestamp.label)}</a>` : `<span class="timestamp-info">${esc(timestamp.label)} <span>(informational only — this source cannot open a video moment)</span></span>`}</li>`).join("")}</ul>` : ""}</div><div class="edit-actions link-actions"><button type="button" class="secondary edit-link" data-source-id="${esc(source.id)}">Edit link</button><button type="button" class="secondary manage-source" data-source-id="${esc(source.id)}">Edit source</button><button type="button" class="remove-source danger" data-source-id="${esc(source.id)}">Remove from inspiration</button></div></li>`;
      }).join("")}</ul>` : '<p class="empty">No sources linked yet.</p>'}
      ${options.length ? `<div class="link-actions"><select id="source-choice" aria-label="Source to link"><option value="">Choose a source…</option>${options.map((source) => `<option value="${esc(source.id)}">${esc(source.title || source.url || "Untitled source")}</option>`).join("")}</select><button type="button" id="link-source">Link source</button></div>` : `<p class="hint">Create another source below to link it here.</p>`}
      <p id="source-link-message" class="form-message" role="alert" aria-live="polite"></p>`;
    panel.querySelectorAll(".edit-link").forEach((button) => button.addEventListener("click", () => {
      const source = linked.find((item) => item.id === button.dataset.sourceId);
      openLinkEdit(inspirationId, source);
    }));
    panel.querySelectorAll(".manage-source").forEach((button) => button.addEventListener("click", () => openSourceEdit(button.dataset.sourceId)));
    panel.querySelectorAll(".remove-source").forEach((button) => button.addEventListener("click", () => unlinkSource(inspirationId, button.dataset.sourceId)));
    panel.querySelector("#link-source")?.addEventListener("click", () => linkSource(inspirationId));
  } catch (error) {
    if (requestSelection !== selectionVersion || selectedId !== inspirationId) return;
    panel.innerHTML = `<h4 id="inspiration-sources-title">Sources for this inspiration</h4><p class="form-message error" role="alert">${esc(error.message)}</p>`;
  }
}
function parseTimestampInput(value) {
  const text = value.trim();
  if (!text) return null;
  if (/^\d+$/.test(text)) return Number(text);
  const parts = text.split(":");
  if (![2, 3].includes(parts.length) || parts.some((part) => !/^\d+$/.test(part))) throw new Error("Timestamps must use seconds, mm:ss or hh:mm:ss.");
  const numbers = parts.map(Number);
  if (parts.length === 2) {
    if (numbers[1] > 59) throw new Error("Timestamp seconds must be between 0 and 59.");
    return numbers[0] * 60 + numbers[1];
  }
  if (numbers[1] > 59 || numbers[2] > 59) throw new Error("Timestamp minutes and seconds must be between 0 and 59.");
  return numbers[0] * 3600 + numbers[1] * 60 + numbers[2];
}
function addLinkTimestampInput(container, value = "") {
  const label = document.createElement("label");
  label.innerHTML = 'Timestamp <span class="optional">(optional)</span>';
  const input = document.createElement("input");
  input.name = "timestamp";
  input.type = "text";
  input.inputMode = "numeric";
  input.placeholder = "mm:ss, hh:mm:ss, or seconds";
  input.value = value;
  label.appendChild(input);
  container.appendChild(label);
}
function openLinkEdit(inspirationId, source) {
  if (!source) return;
  const dialog = document.querySelector("#link-edit-dialog");
  const form = document.querySelector("#link-edit-form");
  const timestamps = document.querySelector("#link-edit-timestamps");
  const message = document.querySelector("#link-edit-message");
  const observations = source.observations || [];
  const statement = observations.map((item) => item.statement).find(Boolean) || "";
  const values = [...new Set(observations.flatMap((item) => (item.timestamps || []).map((timestamp) => timestamp.seconds)))];
  document.querySelector("#link-edit-source").textContent = sourceLabel(source);
  form.elements.statement.value = statement;
  timestamps.innerHTML = "";
  values.forEach((value) => addLinkTimestampInput(timestamps, value));
  if (!values.length) addLinkTimestampInput(timestamps);
  message.textContent = "";
  message.className = "form-message";
  const close = () => dialog.close();
  document.querySelector("#close-link-edit").onclick = close;
  document.querySelector("#link-edit-cancel").onclick = close;
  document.querySelector("#link-add-timestamp").onclick = () => addLinkTimestampInput(timestamps);
  form.onsubmit = async (event) => {
    event.preventDefault();
    try {
      const parsed = [...timestamps.querySelectorAll('input[name="timestamp"]')]
        .map((input) => parseTimestampInput(input.value))
        .filter((value) => value !== null);
      if (new Set(parsed).size !== parsed.length) throw new Error("Use each timestamp only once per link.");
      if (parsed.some((value) => !Number.isSafeInteger(value) || value < 0)) throw new Error("Timestamps must be non-negative.");
      message.textContent = "Saving…";
      message.className = "form-message";
      const response = await fetch(`/api/inspirations/${encodeURIComponent(inspirationId)}/sources/${encodeURIComponent(source.id)}/link`, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({statement: form.elements.statement.value.trim() || null, timestamps: parsed}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The inspiration link could not be saved.");
      dialog.close();
      await loadInspirationSources(inspirationId);
    } catch (error) {
      message.textContent = error.message;
      message.className = "form-message error";
    }
  };
  showDialog(dialog, document.activeElement);
  form.elements.statement.focus();
}
async function linkSource(inspirationId) {
  const choice = document.querySelector("#source-choice");
  const message = document.querySelector("#source-link-message");
  if (!choice?.value) { if (message) message.textContent = "Choose a source first."; return; }
  if (message) message.textContent = "Linking…";
  try {
    const response = await fetch(`/api/inspirations/${encodeURIComponent(inspirationId)}/sources`, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({source_id: choice.value})});
    const result = await response.json(); if (!response.ok) throw new Error(result.error || "The source could not be linked.");
    await loadInspirationSources(inspirationId); await loadSources();
  } catch (error) { if (message) { message.textContent = error.message; message.className = "form-message error"; } }
}
async function unlinkSource(inspirationId, sourceId) {
  const panel = document.querySelector("#inspiration-sources"), message = document.querySelector("#source-link-message");
  const source = sources.find((item) => item.id === sourceId);
  if (!await confirmAction(`Remove “${sourceLabel(source || {})}” from this inspiration? Its source record, other links and observations for other inspirations will be preserved. Observations linked to this inspiration will be removed.`, "Remove from inspiration")) return;
  if (message) message.textContent = "Removing link…";
  try {
    const response = await fetch(`/api/inspirations/${encodeURIComponent(inspirationId)}/sources/${encodeURIComponent(sourceId)}`, {method:"DELETE"});
    const result = response.status === 204 ? {} : await response.json(); if (!response.ok) throw new Error(result.error || "The source link could not be removed.");
    await loadInspirationSources(inspirationId); await loadSources();
  } catch (error) { if (panel) panel.insertAdjacentHTML("beforeend", `<p class="form-message error" role="alert">${esc(error.message)}</p>`); }
}
async function showSource(sourceId) {
  let source = sources.find((item) => item.id === sourceId); if (!source) return;
  try {
    const response = await fetch(`/api/sources/${encodeURIComponent(sourceId)}`); const result = await response.json();
    if (response.ok) source = result; else throw new Error(result.error || "Source could not be loaded.");
  } catch (error) { selectionEl.innerHTML = `<p class="form-message error" role="alert">${esc(error.message)}</p>`; return false; }
  sourceDetailId = sourceId;
  selectionEl.innerHTML = `<div class="place-summary source-detail"><h3 tabindex="-1">${esc(sourceLabel(source))}</h3>${usableUrl(source.url) ? `<p><a class="source-link" href="${esc(usableUrl(source.url))}" target="_blank" rel="noopener">${esc(source.url)}</a></p>` : ""}<dl><dt>Source type</dt><dd>${esc(source.source_type || "Type not recorded")}</dd></dl><div class="edit-actions"><button type="button" class="primary" id="create-from-source">Create inspiration</button><button type="button" class="secondary" id="edit-source">Edit source</button><button type="button" class="danger" id="delete-source">Delete source</button><button type="button" class="secondary" id="back-to-place">Back</button></div><div class="source-panel"><h4>Supports these inspirations</h4><p class="hint">${(source.inspirations || []).length > 1 ? "This source is shared; edits apply wherever it is used." : ""}</p><ul class="record-list">${(source.inspirations || []).map((item) => `<li><button class="record source-link" data-inspiration-id="${esc(item.id)}">${esc(item.title)}</button></li>`).join("") || '<li class="empty">No inspirations linked yet.</li>'}</ul></div></div>`;
  selectionEl.querySelector("#back-to-place").addEventListener("click", () => selectedId ? selectRecord(selectedId) : (selectionEl.innerHTML = '<p class="empty">No inspiration selected.</p>'));
  selectionEl.querySelector("#create-from-source").addEventListener("click", () => openInspirationCapture(sourceId));
  selectionEl.querySelector("#edit-source").addEventListener("click", () => openSourceEdit(sourceId));
  selectionEl.querySelector("#delete-source").addEventListener("click", () => deleteSource(sourceId));
  selectionEl.querySelectorAll("[data-inspiration-id]").forEach((button) => button.addEventListener("click", () => selectRecord(button.dataset.inspirationId)));
  return true;
}
async function loadSources({raiseOnError = false} = {}) {
  const list = document.querySelector("#sources"), count = document.querySelector("#source-count");
  try {
    const response = await fetch("/api/sources"); const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Sources could not be loaded.");
    sources = result.sources || []; if (count) count.textContent = `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;
    if (list) list.innerHTML = sources.length ? sources.map((source) => `<li class="source-item"><span>${sourceTitleMarkup(source)}<small>${esc(source.source_type || "Type not recorded")}</small></span><span class="edit-actions"><button type="button" class="secondary view-source" data-view-source-id="${esc(source.id)}">View details</button><button type="button" class="secondary manage-source" data-source-id="${esc(source.id)}">Edit</button><button type="button" class="danger" data-delete-source-id="${esc(source.id)}">Delete</button></span></li>`).join("") : '<li class="empty">No sources saved yet. A source may be saved before it is linked.</li>';
    list?.querySelectorAll("[data-view-source-id]").forEach((button) => button.addEventListener("click", () => showSourceInDialog(button.dataset.viewSourceId)));
    list?.querySelectorAll("[data-source-id]").forEach((button) => button.addEventListener("click", () => openSourceEdit(button.dataset.sourceId)));
    list?.querySelectorAll("[data-delete-source-id]").forEach((button) => button.addEventListener("click", () => deleteSource(button.dataset.deleteSourceId)));
    if (selectedId) loadInspirationSources(selectedId);
  } catch (error) {
    if (list) list.innerHTML = `<li class="empty error-state" role="alert">${esc(error.message)}</li>`;
    if (raiseOnError) throw error;
  }
}
function confirmAction(message, confirmLabel) {
  const dialog = document.querySelector("#confirm-dialog"), form = document.querySelector("#confirm-form");
  document.querySelector("#confirm-title").textContent = confirmLabel;
  document.querySelector("#confirm-message").textContent = message;
  document.querySelector("#confirm-submit").textContent = confirmLabel;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      form.removeEventListener("submit", submit);
      document.querySelector("#confirm-cancel").removeEventListener("click", cancel);
      document.querySelector("#close-confirm").removeEventListener("click", cancel);
      dialog.removeEventListener("cancel", cancel);
      if (dialog.open) dialog.close();
      resolve(value);
    };
    const submit = (event) => { event.preventDefault(); finish(true); };
    const cancel = () => finish(false);
    form.addEventListener("submit", submit); document.querySelector("#confirm-cancel").addEventListener("click", cancel); document.querySelector("#close-confirm").addEventListener("click", cancel);
    dialog.addEventListener("cancel", cancel);
    showDialog(dialog, document.activeElement);
  });
}
async function sourceDetails(sourceId) {
  const response = await fetch(`/api/sources/${encodeURIComponent(sourceId)}`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Source could not be loaded.");
  return result;
}
async function deleteSource(sourceId) {
  let source;
  try { source = await sourceDetails(sourceId); } catch (error) { selectionEl.innerHTML = `<p class="form-message error" role="alert">${esc(error.message)}</p>`; return; }
  if (!await confirmAction(`Delete “${sourceLabel(source)}”? This deletes the source record, all links to inspirations, and observations attached to those links.`, "Delete source")) return;
  try {
    const response = await fetch(`/api/sources/${encodeURIComponent(sourceId)}`, {method:"DELETE"});
    const result = response.status === 204 ? {} : await response.json();
    if (!response.ok) throw new Error(result.error || "The source could not be deleted.");
    await loadSources({raiseOnError:true});
    if (selectedId) await loadInspirationSources(selectedId);
    selectionEl.innerHTML = '<p class="form-message success" role="status">Source deleted. The current view remains open.</p>';
  } catch (error) {
    selectionEl.insertAdjacentHTML("beforeend", `<p class="form-message error" role="alert">${esc(error.message)}</p>`);
  }
}
async function openSourceEdit(sourceId) {
  let source;
  try { source = await sourceDetails(sourceId); } catch (error) { selectionEl.innerHTML = `<p class="form-message error" role="alert">${esc(error.message)}</p>`; return; }
  const dialog = document.querySelector("#source-edit-dialog"), form = document.querySelector("#source-edit-form"), message = document.querySelector("#source-edit-message");
  form.elements.url.value = source.url || ""; form.elements.title.value = source.title || ""; form.elements.source_type.value = source.source_type || "";
  document.querySelector("#source-edit-context").textContent = source.inspirations?.length > 1 ? "This source is shared; changes apply wherever it is used." : "";
  message.textContent = ""; message.className = "form-message"; showDialog(dialog, document.activeElement); form.elements.title.focus();
  const close = () => dialog.close();
  document.querySelector("#close-source-edit").onclick = close; document.querySelector("#source-edit-cancel").onclick = close;
  form.onsubmit = async (event) => {
    event.preventDefault(); const data = Object.fromEntries(new FormData(form)); message.textContent = "Saving…"; message.className = "form-message";
    try {
      const response = await fetch(`/api/sources/${encodeURIComponent(sourceId)}`, {method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({url:data.url || null, title:data.title || null, source_type:data.source_type || null})});
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "The source could not be updated.");
      await loadSources({raiseOnError:true}); message.textContent = "Source saved."; message.className = "form-message success"; dialog.close();
      if (selectedId) await loadInspirationSources(selectedId);
    } catch (error) { message.textContent = error.message; message.className = "form-message error"; }
  };
}
function refreshGlobeStatus(recordSet = records) {
  if (!globeReady || collectionError) return;
  const located = recordSet.filter(coordinates).length;
  const detail = detailMapVisible ? " · OpenFreeMap detail active" : "";
  statusEl.textContent = located ? `${detailMapVisible ? "Detailed map" : "Local globe"} ready${detail} · ${located} located marker${located === 1 ? "" : "s"}.` : `${detailMapVisible ? "Detailed map" : "Local globe"} ready${detail} · no saved locations yet.`;
  statusEl.className = "status";
}
async function loadRecords(globeAvailable = true) {
  globeReady = globeAvailable;
  collectionLoaded = false;
  const requestVersion = collectionVersion;
  statusEl.textContent = "Loading saved inspirations…"; statusEl.className = "status";
  try {
    if (collectionFailureMode) {
      throw new Error("The collection could not be loaded (verification mode: collection GET unavailable).");
    }
    const response = await fetch("/api/inspirations");
    if (!response.ok) throw new Error("The collection could not be loaded.");
    const nextRecords = (await response.json()).inspirations;
    // A load started before a mutation must not overwrite that mutation's
    // record set or marker count when its response arrives later.
    if (requestVersion !== collectionVersion) return;
    records = nextRecords; collectionError = null; collectionLoaded = true; updateFilterOptions(); if (selectedId && !records.some((item) => item.id === selectedId)) { selectedId = undefined; navigationState.selectedId = null; } syncNavigationMarkers(); renderList(); rebuildMarkers();
    refreshGlobeStatus(records);
  } catch (error) {
    if (requestVersion !== collectionVersion) return;
    records = []; collectionError = error.message; collectionLoaded = true; renderList(); rebuildMarkers(); statusEl.textContent = error.message; statusEl.className = "status error";
    messageEl.textContent = "The collection could not be loaded. Please try again.";
  }
}
function clearValidation() {
  [titleInput, latitudeInput, longitudeInput].forEach((input) => {
    input.removeAttribute("aria-invalid");
    document.querySelector(`#${input.name}-error`).textContent = "";
  });
}
function parseCoordinatePair(value) {
  const match = value.match(/^\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s*,\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s*$/);
  if (!match) throw new Error("Paste coordinates as latitude, longitude using decimal numbers.");
  const latitude = Number(match[1]), longitude = Number(match[2]);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw new Error("Latitude must be between −90 and 90.");
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error("Longitude must be between −180 and 180.");
  return {latitude: match[1], longitude: match[2]};
}
function wireCoordinatePaste(coordinateForm, latitudeField, longitudeField, pasteField, errorId) {
  const error = document.querySelector(`#${errorId}`);
  const update = () => {
    if (!pasteField.value.trim()) { error.textContent = ""; pasteField.removeAttribute("aria-invalid"); return true; }
    try {
      const pair = parseCoordinatePair(pasteField.value);
      latitudeField.value = pair.latitude;
      longitudeField.value = pair.longitude;
      error.textContent = "";
      pasteField.removeAttribute("aria-invalid");
      return true;
    } catch (validationError) {
      pasteField.setAttribute("aria-invalid", "true");
      error.textContent = validationError.message;
      return false;
    }
  };
  pasteField.addEventListener("input", update);
  pasteField.addEventListener("paste", () => window.setTimeout(update, 0));
  coordinateForm.coordinatePasteValid = update;
}
wireCoordinatePaste(form, latitudeInput, longitudeInput, form.elements["coordinates-paste"], "coordinates-paste-error");
function validationError(input, message) {
  input.setAttribute("aria-invalid", "true");
  document.querySelector(`#${input.name}-error`).textContent = message;
}
function validateForm() {
  clearValidation();
  if (form.coordinatePasteValid && !form.coordinatePasteValid()) {
    messageEl.textContent = "Please correct the pasted coordinates before saving.";
    messageEl.className = "form-message error";
    form.elements["coordinates-paste"].focus();
    return false;
  }
  const title = titleInput.value.trim();
  const latitude = latitudeInput.value.trim();
  const longitude = longitudeInput.value.trim();
  let firstInvalid = null;
  if (!title) {
    validationError(titleInput, "Enter a title for this inspiration.");
    firstInvalid = titleInput;
  } else if (!titleInput.validity.valid) {
    validationError(titleInput, "Use a title of 200 characters or fewer.");
    firstInvalid = titleInput;
  }
  const hasLatitude = latitude !== "", hasLongitude = longitude !== "";
  if (hasLatitude !== hasLongitude) {
    const missingInput = hasLatitude ? longitudeInput : latitudeInput;
    validationError(missingInput, "Enter both latitude and longitude, or leave both blank.");
    firstInvalid ||= missingInput;
  } else if (hasLatitude && hasLongitude) {
    if (!latitudeInput.validity.valid) {
      validationError(latitudeInput, "Latitude must be between −90 and 90.");
      firstInvalid ||= latitudeInput;
    }
    if (!longitudeInput.validity.valid) {
      validationError(longitudeInput, "Longitude must be between −180 and 180.");
      firstInvalid ||= longitudeInput;
    }
  }
  if (firstInvalid) {
    messageEl.textContent = "Please correct the highlighted fields before saving.";
    messageEl.className = "form-message error";
    firstInvalid.focus();
    return false;
  }
  return true;
}
form.addEventListener("submit", async (event) => {
  event.preventDefault(); messageEl.textContent = ""; messageEl.className = "form-message";
  if (!validateForm()) return;
  messageEl.textContent = "Saving…";
  const data = Object.fromEntries(new FormData(form)); const list = (text) => text.split(",").map((item) => item.trim()).filter(Boolean); const payload = {
    title: data.title, description: data.description || null, personal_note: data.personal_note || null,
    latitude: data.latitude === "" ? null : Number(data.latitude), longitude: data.longitude === "" ? null : Number(data.longitude),
    categories: list(data.categories || ""), tags: list(data.tags || ""), ...(data.source_id ? {source_id: data.source_id} : {})
  };
  try {
    const response = await fetch("/api/inspirations", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || "The inspiration could not be saved.");
    const linkedSourceId = data.source_id;
    form.reset(); captureDialog.close(); messageEl.textContent = "Inspiration saved."; messageEl.className = "form-message success";
    await loadRecords();
    let sourceRefreshFailed = false;
    try { await loadSources({raiseOnError:true}); } catch (refreshError) { sourceRefreshFailed = true; statusEl.textContent = `Inspiration saved, but the source shelf could not refresh: ${refreshError.message}`; statusEl.className = "status error"; }
    selectRecord(result.id);
    if (linkedSourceId && !sourceRefreshFailed) statusEl.textContent = "Inspiration saved with its source link.";
  } catch (error) { messageEl.textContent = error.message; messageEl.className = "form-message error"; }
});
function latLon(lat, lon, radius = 2) { const phi=(90-lat)*Math.PI/180, theta=(lon+180)*Math.PI/180; return new THREE.Vector3(-radius*Math.sin(phi)*Math.cos(theta), radius*Math.cos(phi), radius*Math.sin(phi)*Math.sin(theta)); }
function earthTexture() {
  const canvas=document.createElement("canvas"); canvas.width=2048; canvas.height=1024; const c=canvas.getContext("2d");
  const ocean=c.createLinearGradient(0,0,0,1024); ocean.addColorStop(0,"#1d6470"); ocean.addColorStop(.5,"#174d5b"); ocean.addColorStop(1,"#0e3546"); c.fillStyle=ocean; c.fillRect(0,0,2048,1024);
  c.strokeStyle="rgba(129,196,190,.16)"; c.lineWidth=1;
  for(let x=0;x<=2048;x+=128){c.beginPath();c.moveTo(x,0);c.lineTo(x,1024);c.stroke()}
  for(let y=64;y<1024;y+=128){c.beginPath();c.moveTo(0,y);c.lineTo(2048,y);c.stroke()}
  const project=([longitude,latitude])=>[(longitude+180)/360*canvas.width,(90-latitude)/180*canvas.height];
  const drawPolygon=(polygon)=>{c.beginPath();polygon.forEach((ring)=>{ring.forEach((coordinate,index)=>{const [x,y]=project(coordinate);index?c.lineTo(x,y):c.moveTo(x,y)});c.closePath()});c.fill("evenodd");c.stroke()};
  c.fillStyle="#648d6b"; c.strokeStyle="#b8c493"; c.lineWidth=1.5;
  landData.features.forEach((feature)=>{const geometry=feature.geometry;if(geometry.type==="Polygon")drawPolygon(geometry.coordinates);if(geometry.type==="MultiPolygon")geometry.coordinates.forEach(drawPolygon)});
  c.fillStyle="rgba(232,239,222,.78)"; c.beginPath();c.ellipse(1024,28,690,30,0,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(1024,996,720,32,0,0,Math.PI*2);c.fill();
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace; texture.anisotropy=4; return texture;
}
const cameraCenter = () => {
  const direction = camera.position.clone().sub(controls.target).normalize();
  const rawLongitude = Math.atan2(direction.z, -direction.x) * 180 / Math.PI - 180;
  return {latitude: Math.asin(direction.y) * 180 / Math.PI, longitude: ((rawLongitude + 540) % 360) - 180};
};
const detailZoom = () => {
  const distance = camera.position.distanceTo(controls.target);
  return distance > GLOBE_TO_DETAIL_DISTANCE ? null : THREE.MathUtils.mapLinear(distance, GLOBE_TO_DETAIL_DISTANCE, 3.1, DETAIL_START_ZOOM, DETAIL_MAX_ZOOM);
};
const detailFeatures = () => ({
  type: "FeatureCollection",
  features: filteredRecords().filter(coordinates).map((record) => ({
    type: "Feature",
    properties: {id: record.id, title: record.title},
    geometry: {type: "Point", coordinates: [record.longitude, record.latitude]},
  })),
});
const WORLD_PIN_DIAMETER_PX = 11;
const WORLD_PIN_HIT_DIAMETER_PX = 28;
const updateMarkerScales = () => {
  if (!renderer || !camera) return;
  const viewportHeight = renderer.domElement.clientHeight;
  if (!viewportHeight) return;
  const fovRadians = camera.fov * Math.PI / 180;
  markerObjects.forEach((marker) => {
    const distance = camera.position.distanceTo(marker.position);
    const worldPerPixel = (2 * distance * Math.tan(fovRadians / 2)) / viewportHeight;
    marker.scale.setScalar(worldPerPixel * WORLD_PIN_DIAMETER_PX);
    marker.userData.hitTarget.scale.setScalar(WORLD_PIN_HIT_DIAMETER_PX / WORLD_PIN_DIAMETER_PX);
    const surfaceToCamera = camera.position.clone().sub(marker.userData.surfacePoint);
    const inView = marker.userData.surfacePoint.dot(surfaceToCamera) > 0;
    marker.visible = inView;
    marker.userData.hitTarget.visible = inView;
  });
  renderMarkerIndex();
};
const syncNavigationMarkers = () => {
  navigationState.markers = filteredRecords().filter(coordinates).map((record) => ({id: record.id, latitude: record.latitude, longitude: record.longitude}));
};
const updateGlobeNavigationState = () => {
  const center = cameraCenter();
  navigationState.mode = "globe";
  navigationState.center = center;
  navigationState.globeDistance = camera.position.distanceTo(controls.target);
  navigationState.detailZoom = null;
  syncNavigationMarkers();
};
const updateDetailNavigationState = () => {
  if (!detailMap) return;
  const center = detailMap.getCenter();
  navigationState.mode = "detail";
  navigationState.center = {latitude: center.lat, longitude: center.lng};
  navigationState.detailZoom = detailMap.getZoom();
  navigationState.globeDistance = null;
  syncNavigationMarkers();
};
const navigationSnapshot = () => ({
  ...navigationState,
  center: {...navigationState.center},
  selectedId,
});
const updateDetailMapData = () => {
  const source = detailMap?.getSource("inspirations");
  if (source) source.setData(detailFeatures());
  detailMapMarkers.forEach((marker) => marker.remove());
  detailMapMarkers = [];
  const selected = records.find((record) => record.id === selectedId);
  if (selected && coordinates(selected) && detailMap) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "detail-marker";
    element.title = selected.title;
    element.setAttribute("aria-label", `Selected inspiration: ${selected.title}`);
    element.addEventListener("click", () => selectRecord(selected.id));
    detailMapMarkers.push(new MapLibreMarker({element}).setLngLat([selected.longitude, selected.latitude]).addTo(detailMap));
  }
};
const mapZoomToDistance = (zoom) => {
  const distance = zoom < DETAIL_TO_GLOBE_ZOOM
    ? GLOBE_TO_DETAIL_DISTANCE + (DETAIL_TO_GLOBE_ZOOM - zoom) * .8
    : THREE.MathUtils.mapLinear(zoom, DETAIL_TO_GLOBE_ZOOM, DETAIL_MAX_ZOOM, GLOBE_TO_DETAIL_DISTANCE, 3.1);
  return THREE.MathUtils.clamp(distance, 3.1, 6.3);
};
const setGlobeView = (center, zoom) => {
  const direction = latLon(center.latitude, center.longitude, 1).normalize();
  camera.position.copy(direction.multiplyScalar(mapZoomToDistance(zoom)));
  controls.target.set(0, 0, 0);
  controls.update();
  updateGlobeNavigationState();
};
const showDetailedMap = (center, zoom) => {
  const mapElement = document.querySelector("#detail-map");
  if (!mapElement || detailMapFailed) return;
  navigationState.transitionDirection = "globe-to-detail";
  if (!detailMap) {
    detailMap = new MapLibreMap({
      container: mapElement,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [center.longitude, center.latitude],
      zoom,
      minZoom: 2.5,
      maxZoom: DETAIL_MAX_ZOOM,
      attributionControl: true,
      dragRotate: true,
      touchZoomRotate: true,
    });
    detailMap.on("styleimagemissing", (event) => {
      if (!detailMap.hasImage(event.id)) {
        detailMap.addImage(event.id, {width: 1, height: 1, data: new Uint8Array(4)});
      }
    });
    detailMap.on("load", () => {
      detailMap.addSource("inspirations", {type: "geojson", data: detailFeatures(), cluster: true, clusterMaxZoom: 10, clusterRadius: 42});
      detailMap.addLayer({id: "clusters", type: "circle", source: "inspirations", filter: ["has", "point_count"], paint: {"circle-color": "#f4c27b", "circle-radius": ["step", ["get", "point_count"], 15, 5, 20, 15, 26], "circle-stroke-color": "#101b20", "circle-stroke-width": 3}});
      detailMap.addLayer({id: "cluster-count", type: "symbol", source: "inspirations", filter: ["has", "point_count"], layout: {"text-field": "{point_count_abbreviated}", "text-size": 11}, paint: {"text-color": "#101b20"}});
      detailMap.addLayer({id: "unclustered", type: "circle", source: "inspirations", filter: ["!", ["has", "point_count"]], paint: {"circle-color": "#e4a36a", "circle-radius": 8, "circle-stroke-color": "#101b20", "circle-stroke-width": 3}});
      detailMap.on("click", "unclustered", (event) => {
        const id = event.features?.[0]?.properties?.id;
        if (id) selectRecord(id);
      });
      detailMap.on("click", "clusters", (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        detailMap.getSource("inspirations").getClusterExpansionZoom(feature.properties.cluster_id, (error, expansionZoom) => {
          if (!error) detailMap.easeTo({center: feature.geometry.coordinates, zoom: expansionZoom});
        });
      });
      updateDetailMapData();
      detailMap.resize();
      updateDetailNavigationState();
      renderMarkerIndex();
      refreshGlobeStatus(filteredRecords());
    });
    detailMap.on("error", ({error}) => {
      if (detailMap.isStyleLoaded()) return;
      detailMapFailed = true;
      detailMapVisible = false;
      mapElement.classList.remove("active");
      controls.enabled = true;
      statusEl.textContent = "Local globe ready · detailed map unavailable.";
      statusEl.className = "status error";
      renderMarkerIndex();
    });
    detailMap.on("move", () => { updateDetailNavigationState(); renderMarkerIndex(); });
    detailMap.on("idle", renderMarkerIndex);
    detailMap.on("moveend", () => {
      if (!detailMapVisible) return;
      if (detailMap.getZoom() < DETAIL_TO_GLOBE_ZOOM) returnToGlobe();
      else { renderMarkerIndex(); refreshGlobeStatus(filteredRecords()); }
    });
  }
  detailMapVisible = true;
  globeEl.classList.add("detail-active");
  mapElement.classList.add("active");
  controls.enabled = false;
  detailMap.jumpTo({center: [center.longitude, center.latitude], zoom});
  requestAnimationFrame(() => detailMap?.resize());
  updateDetailMapData();
  updateDetailNavigationState();
  renderMarkerIndex();
  refreshGlobeStatus(filteredRecords());
};
function returnToGlobe() {
  if (!detailMap || !detailMapVisible) return;
  const center = detailMap.getCenter();
  setGlobeView({latitude: center.lat, longitude: center.lng}, detailMap.getZoom());
  controls.update();
  navigationState.transitionDirection = "detail-to-globe";
  detailMapVisible = false;
  globeEl.classList.remove("detail-active");
  document.querySelector("#detail-map")?.classList.remove("active");
  controls.enabled = true;
  updateGlobeNavigationState();
  renderMarkerIndex();
  refreshGlobeStatus(filteredRecords());
}
function updateDetailedBasemap() {
  if (!earthMesh || !camera || !controls) return;
  const zoom = detailZoom();
  if (!zoom) {
    if (detailMapVisible) returnToGlobe();
    return;
  }
  if (!detailMapVisible) showDetailedMap(cameraCenter(), zoom);
}
function rebuildMarkers() {
  markerObjects.forEach((marker) => scene?.remove(marker)); markerObjects = []; if (!scene) return;
  const grouped = new Map();
  filteredRecords().filter(coordinates).forEach((record) => {
    const key = `${Math.round(record.latitude * 20)}:${Math.round(record.longitude * 20)}`;
    const group = grouped.get(key) || []; group.push(record); grouped.set(key, group);
  });
  grouped.forEach((group) => group.forEach((record, index) => {
    const marker = new THREE.Group();
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshBasicMaterial({color: record.id === selectedId ? "#f4c27b" : "#e4a36a"}));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(.68, 16, 12), new THREE.MeshBasicMaterial({color:"#f4c27b", transparent:true, opacity:.72, side:THREE.BackSide}));
    halo.visible = record.id === selectedId;
    const hitTarget = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8), new THREE.MeshBasicMaterial({transparent:true, opacity:0, colorWrite:false, depthWrite:false}));
    const position = latLon(record.latitude, record.longitude, 2.06);
    if (group.length > 1) {
      const angle = (index / group.length) * Math.PI * 2;
      position.x += Math.cos(angle) * .06;
      position.y += Math.sin(angle) * .06;
    }
    marker.position.copy(position);
    marker.userData = {id:record.id, halo, hitTarget, surfacePoint: latLon(record.latitude, record.longitude, 2)};
    pin.userData.id = record.id; halo.userData.id = record.id; hitTarget.userData.id = record.id;
    marker.add(halo, pin, hitTarget); scene.add(marker); markerObjects.push(marker);
  }));
  updateMarkerScales();
  updateDetailMapData();
}
function resize(){if(!renderer)return;const rect=globeEl.getBoundingClientRect();camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();renderer.setSize(rect.width,rect.height,false);detailMap?.resize()}
function initialize() {
  if(new URLSearchParams(location.search).get("globe")==="fail") throw new Error("Globe initialization was intentionally disabled for fallback testing.");
  scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(35,1,.1,100); camera.position.set(0,0,6.3);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); globeEl.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement); controls.enablePan=false; controls.minDistance=3.1; controls.maxDistance=8; controls.enableDamping=true;
  earthMesh=new THREE.Mesh(new THREE.SphereGeometry(2,64,48),new THREE.MeshPhongMaterial({map:earthTexture(),shininess:8})); scene.add(earthMesh);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(2.08,32,24),new THREE.MeshBasicMaterial({color:"#8fc9ca",transparent:true,opacity:.12,side:THREE.BackSide})));
  scene.add(new THREE.AmbientLight("#abc9bd",1.3)); const light=new THREE.DirectionalLight("#fff1d2",2.5); light.position.set(-4,3,5); scene.add(light);
  raycaster=new THREE.Raycaster(); renderer.domElement.addEventListener("click",(event)=>{const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);const hits=raycaster.intersectObjects(markerObjects,true);if(hits.length)selectRecord(hits[0].object.userData.id)});
  resize(); window.addEventListener("resize",resize);
  controls.addEventListener("change", () => {
    updateGlobeNavigationState();
    clearTimeout(detailTimer);
    detailTimer = setTimeout(updateDetailedBasemap, 80);
  });
  updateGlobeNavigationState();
  updateDetailedBasemap();
  const animate=()=>{animationId=requestAnimationFrame(animate);controls.update();updateMarkerScales();renderer.render(scene,camera)}; animate(); loadRecords(); loadSources();
}
async function fallback(error){globeEl.innerHTML='<p class="fallback">The globe could not start. Every saved inspiration remains available in the collection.</p>'; await Promise.all([loadRecords(false), loadSources()]); statusEl.textContent=`Globe unavailable: ${error.message} The collection remains fully usable.`; statusEl.className="status error";}
const captureDialog = document.querySelector("#capture-dialog");
const sourceCaptureDialog = document.querySelector("#source-capture-dialog");
const showDialog = (dialog, opener = document.activeElement) => {
  const parents = [...document.querySelectorAll("dialog[open]")].filter((other) => other !== dialog);
  parents.forEach((parent) => parent.classList.add("dialog-parent"));
  dialogParents.set(dialog, parents);
  dialogOpeners.set(dialog, opener);
  if (!dialog.open) dialog.showModal();
  dialog.setAttribute("aria-hidden", "false");
};
const openPanel = (panel, opener = document.activeElement) => {
  document.querySelectorAll(".side-panel").forEach((other) => { if (other !== panel) closePanel(other); });
  if (panel) showDialog(panel, opener);
};
const closePanel = (panel) => {
  if (!panel) return;
  panel.setAttribute("aria-hidden", "true");
  if (panel.open) panel.close();
};
document.querySelectorAll("dialog").forEach((dialog) => dialog.addEventListener("close", () => {
  dialog.setAttribute("aria-hidden", "true");
  dialogParents.get(dialog)?.forEach((parent) => parent.classList.remove("dialog-parent"));
  dialogParents.delete(dialog);
  const opener = dialogOpeners.get(dialog);
  dialogOpeners.delete(dialog);
  if (opener && document.contains(opener)) opener.focus();
}));
function openInspirationCapture(sourceId = null) {
  document.querySelector("#inspiration-form").elements.source_id.value = sourceId || "";
  document.querySelector("#capture-title").textContent = sourceId ? "Create an inspiration from this source" : "Save something to return to";
  showDialog(captureDialog, document.activeElement);
  captureDialog.querySelector("input[name=title]").focus();
}
async function showSourceInDialog(sourceId) {
  const placePanel = document.querySelector("#place-panel");
  openPanel(placePanel, document.activeElement);
  selectionEl.innerHTML = '<p class="hint">Loading source details…</p>';
  await showSource(sourceId);
  selectionEl.querySelector("h3")?.focus();
}
document.querySelector("#add-inspiration").addEventListener("click", () => openInspirationCapture());
document.querySelector("#close-capture").addEventListener("click", () => captureDialog.close());
document.querySelector("#open-collection").addEventListener("click", (event) => openPanel(document.querySelector("#collection-panel"), event.currentTarget));
document.querySelectorAll(".close-panel").forEach((button) => button.addEventListener("click", () => closePanel(button.closest(".side-panel"))));
const zoomCamera = (factor) => {
  if (detailMapVisible && detailMap) {
    const nextZoom = THREE.MathUtils.clamp(detailMap.getZoom() + (factor < 1 ? MAP_ZOOM_STEP : -MAP_ZOOM_STEP), 2.5, DETAIL_MAX_ZOOM);
    if (nextZoom < DETAIL_TO_GLOBE_ZOOM) {
      detailMap.once("moveend", returnToGlobe);
      window.setTimeout(() => {
        if (detailMapVisible && detailMap.getZoom() < DETAIL_TO_GLOBE_ZOOM) returnToGlobe();
      }, 400);
    }
    detailMap.zoomTo(nextZoom);
    return;
  }
  if (!controls || !camera) return;
  const direction = camera.position.clone().sub(controls.target);
  const distance = THREE.MathUtils.clamp(direction.length() * factor, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(direction.normalize().multiplyScalar(distance));
  controls.update();
};
document.querySelector("#zoom-in").addEventListener("click",()=>zoomCamera(.8));
document.querySelector("#zoom-out").addEventListener("click",()=>zoomCamera(1.25));
document.querySelector("#reset-view").addEventListener("click",()=>{
  if (detailMapVisible) {
    detailMap.jumpTo({center: [0, 0], zoom: 7.5});
    returnToGlobe();
  }
  if (controls) { camera.position.set(0,0,6.3); controls.target.set(0,0,0); controls.update(); updateGlobeNavigationState(); }
});
searchInput.addEventListener("input", applyFilters);
categoryFilter.addEventListener("change", applyFilters);
tagFilter.addEventListener("change", applyFilters);
document.querySelector("#clear-filters").addEventListener("click", () => { searchInput.value = ""; categoryFilter.value = ""; tagFilter.value = ""; applyFilters(); searchInput.focus(); });
renderList(); try { initialize(); } catch(error) { fallback(error); }
document.querySelector("#source-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const sourceForm = event.currentTarget;
  const message = document.querySelector("#source-message"); const data = Object.fromEntries(new FormData(sourceForm));
  message.textContent = "Saving…"; message.className = "form-message";
  try {
    const response = await fetch("/api/sources", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({url:data.url || null, title:data.title || null, source_type:data.source_type || null})});
    const result = await response.json(); if (!response.ok) throw new Error(result.error || "The source could not be saved.");
    sourceForm.reset();
    await loadSources({raiseOnError:true});
    sourceCaptureDialog.close();
    statusEl.textContent = `Source saved: ${sourceLabel(result)}.`;
    statusEl.className = "status";
  } catch (error) { message.textContent = error.message; message.className = "form-message error"; }
});
const openSourceCapture = (opener = document.activeElement) => {
  document.querySelector("#source-form").reset();
  document.querySelector("#source-message").textContent = "";
  document.querySelector("#source-message").className = "form-message";
  showDialog(sourceCaptureDialog, opener);
  sourceCaptureDialog.querySelector("input[name=url]").focus();
};
document.querySelector("#add-source").addEventListener("click", (event) => openSourceCapture(event.currentTarget));
document.querySelector("#add-source-from-collection").addEventListener("click", (event) => openSourceCapture(event.currentTarget));
document.querySelector("#close-source-capture").addEventListener("click", () => sourceCaptureDialog.close());
document.querySelector("#source-capture-cancel").addEventListener("click", () => sourceCaptureDialog.close());
window.addEventListener("pagehide",()=>{cancelAnimationFrame(animationId);clearTimeout(detailTimer);window.removeEventListener("resize",resize);controls?.dispose();renderer?.dispose()});
