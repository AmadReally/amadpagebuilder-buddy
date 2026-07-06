/* Claude Page Builder — core editor
   Original implementation (not derived from any commercial builder).
   State is a plain JSON tree so Claude / Claude Code can read and edit pages. */

"use strict";

/* ============================== state ============================== */

const STORAGE_KEY = "cpb_page";

let state = null;          // { title, settings, sections: [...] }
let selectedId = null;     // id of selected node (section or child)
let undoStack = [];
let redoStack = [];

const uid = () => "n" + Math.random().toString(36).slice(2, 9);

const FACTORY = {
  section: () => ({
    id: uid(), type: "section", props: {
      bgColor: "#ffffff", bgImage: "", overlay: 0, textColor: "#111111",
      minHeight: "480px", padding: "64px 24px", align: "center", gap: "16px",
    }, children: [],
  }),
  heading: () => ({
    id: uid(), type: "heading", props: {
      text: "Your headline here", level: 2, fontSize: "44px",
      fontWeight: "700", color: "", align: "center", letterSpacing: "0",
    },
  }),
  text: () => ({
    id: uid(), type: "text", props: {
      text: "Write something compelling about your product or idea.",
      fontSize: "17px", color: "", align: "center", maxWidth: "640px", lineHeight: "1.7",
    },
  }),
  button: () => ({
    id: uid(), type: "button", props: {
      text: "Get started", href: "#", bgColor: "#d97748", color: "#ffffff",
      fontSize: "15px", radius: "8px", padding: "12px 28px",
    },
  }),
  image: () => ({
    id: uid(), type: "image", props: {
      src: "https://picsum.photos/800/450", alt: "Image", width: "70%", radius: "8px",
    },
  }),
  divider: () => ({
    id: uid(), type: "divider", props: { color: "#dddddd", width: "120px", thickness: "2px" },
  }),
  spacer: () => ({
    id: uid(), type: "spacer", props: { height: "40px" },
  }),
};

function blankPage() {
  return {
    title: "My Page",
    settings: { fontFamily: "'Segoe UI', system-ui, sans-serif", snapScroll: false },
    sections: [],
  };
}

/* node lookup: returns {node, parent(array), index, section} */
function findNode(id) {
  for (let s = 0; s < state.sections.length; s++) {
    const sec = state.sections[s];
    if (sec.id === id) return { node: sec, parent: state.sections, index: s, section: sec };
    for (let c = 0; c < sec.children.length; c++) {
      if (sec.children[c].id === id)
        return { node: sec.children[c], parent: sec.children, index: c, section: sec };
    }
  }
  return null;
}

/* ============================== undo / persistence ============================== */

function commit() {                       // call BEFORE mutating state
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 60) undoStack.shift();
  redoStack = [];
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  selectedId = null;
  renderAll();
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  selectedId = null;
  renderAll();
}
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

/* ============================== canvas rendering ============================== */

const canvas = document.getElementById("canvas");

function styleOf(node) {
  const p = node.props;
  switch (node.type) {
    case "section": {
      let bg = p.bgColor;
      let bgImg = "";
      if (p.bgImage) {
        const ov = Number(p.overlay) || 0;
        bgImg = ov > 0
          ? `linear-gradient(rgba(0,0,0,${ov / 100}), rgba(0,0,0,${ov / 100})), url('${p.bgImage}')`
          : `url('${p.bgImage}')`;
      }
      return `background-color:${bg};${bgImg ? `background-image:${bgImg};background-size:cover;background-position:center;` : ""}` +
        `color:${p.textColor};min-height:${p.minHeight};padding:${p.padding};` +
        `display:flex;flex-direction:column;justify-content:center;` +
        `align-items:${p.align === "left" ? "flex-start" : p.align === "right" ? "flex-end" : "center"};` +
        `gap:${p.gap};text-align:${p.align};`;
    }
    case "heading":
      return `font-size:${p.fontSize};font-weight:${p.fontWeight};text-align:${p.align};` +
        `letter-spacing:${p.letterSpacing};margin:0;${p.color ? `color:${p.color};` : ""}`;
    case "text":
      return `font-size:${p.fontSize};text-align:${p.align};max-width:${p.maxWidth};` +
        `line-height:${p.lineHeight};margin:0;${p.color ? `color:${p.color};` : ""}`;
    case "button":
      return `display:inline-block;background:${p.bgColor};color:${p.color};font-size:${p.fontSize};` +
        `border-radius:${p.radius};padding:${p.padding};text-decoration:none;border:none;cursor:pointer;`;
    case "image":
      return `width:${p.width};max-width:100%;border-radius:${p.radius};display:block;`;
    case "divider":
      return `width:${p.width};height:${p.thickness};background:${p.color};border:none;`;
    case "spacer":
      return `height:${p.height};width:100%;`;
  }
  return "";
}

function renderNodeEl(node) {
  let el;
  const p = node.props;
  switch (node.type) {
    case "heading": {
      el = document.createElement("h" + Math.min(6, Math.max(1, p.level)));
      el.textContent = p.text;
      break;
    }
    case "text": {
      el = document.createElement("p");
      el.textContent = p.text;
      break;
    }
    case "button": {
      el = document.createElement("a");
      el.textContent = p.text;
      el.href = "javascript:void(0)"; // real href only in export
      break;
    }
    case "image": {
      el = document.createElement("img");
      el.src = p.src;
      el.alt = p.alt;
      break;
    }
    case "divider": el = document.createElement("div"); break;
    case "spacer": el = document.createElement("div"); break;
    default: el = document.createElement("div");
  }
  el.setAttribute("style", styleOf(node));
  el.className = "node";
  el.dataset.id = node.id;
  if (node.id === selectedId) el.classList.add("selected");
  attachToolbar(el, node);
  return el;
}

function attachToolbar(el, node) {
  const bar = document.createElement("div");
  bar.className = "node-toolbar";
  bar.innerHTML =
    `<button data-act="up" title="Move up">▲</button>` +
    `<button data-act="down" title="Move down">▼</button>` +
    `<button data-act="dup" title="Duplicate">⧉</button>` +
    `<button data-act="del" title="Delete">✕</button>`;
  bar.addEventListener("click", (e) => {
    const act = e.target.dataset.act;
    if (!act) return;
    e.stopPropagation();
    nodeAction(node.id, act);
  });
  el.appendChild(bar);
}

function renderCanvas() {
  canvas.innerHTML = "";
  canvas.style.fontFamily = state.settings.fontFamily;
  if (!state.sections.length) {
    canvas.innerHTML = `<div class="canvas-empty"><span class="big">🎨</span>
      Your page is empty.<br>Add a <b>Section</b> from the left, pick a
      <b>Template</b>, or ask <b>Claude</b> to design one for you.</div>`;
    return;
  }
  for (const sec of state.sections) {
    const secEl = document.createElement("section");
    secEl.setAttribute("style", styleOf(sec));
    secEl.className = "node node-section";
    secEl.dataset.id = sec.id;
    if (sec.id === selectedId) secEl.classList.add("selected");
    attachToolbar(secEl, sec);
    for (const child of sec.children) secEl.appendChild(renderNodeEl(child));
    wireSectionDrop(secEl);
    canvas.appendChild(secEl);
  }
}

/* selection + inline editing via event delegation */
canvas.addEventListener("click", (e) => {
  const nodeEl = e.target.closest(".node");
  const id = nodeEl ? nodeEl.dataset.id : null;
  if (id === selectedId) return; // no change — keep DOM stable so dblclick can land
  selectedId = id;
  renderAll();
});

canvas.addEventListener("dblclick", (e) => {
  const nodeEl = e.target.closest(".node");
  if (!nodeEl) return;
  const found = findNode(nodeEl.dataset.id);
  if (!found || !["heading", "text", "button"].includes(found.node.type)) return;
  // the floating toolbar is a child of the node — remove it so its glyphs
  // don't end up inside the edited text (renderAll() recreates it after)
  const bar = nodeEl.querySelector(".node-toolbar");
  if (bar) bar.remove();
  nodeEl.contentEditable = "true";
  nodeEl.focus();
  document.getSelection().selectAllChildren(nodeEl);
  const finish = () => {
    nodeEl.contentEditable = "false";
    const newText = nodeEl.innerText.replace(/\n+$/, "");
    if (newText !== found.node.props.text) {
      commit();
      found.node.props.text = newText;
    }
    renderAll();
  };
  nodeEl.addEventListener("blur", finish, { once: true });
  nodeEl.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); nodeEl.blur(); }
  });
});

function nodeAction(id, act) {
  const found = findNode(id);
  if (!found) return;
  commit();
  const { parent, index, node } = found;
  if (act === "del") {
    parent.splice(index, 1);
    if (selectedId === id) selectedId = null;
  } else if (act === "dup") {
    const clone = JSON.parse(JSON.stringify(node));
    clone.id = uid();
    if (clone.children) clone.children.forEach((c) => (c.id = uid()));
    parent.splice(index + 1, 0, clone);
    selectedId = clone.id;
  } else if (act === "up" && index > 0) {
    parent.splice(index, 1);
    parent.splice(index - 1, 0, node);
  } else if (act === "down" && index < parent.length - 1) {
    parent.splice(index, 1);
    parent.splice(index + 1, 0, node);
  }
  renderAll();
}

/* ============================== drag & drop ============================== */

document.querySelectorAll(".palette-item").forEach((item) => {
  item.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/widget", item.dataset.widget);
  });
  item.addEventListener("click", () => addWidget(item.dataset.widget));
});

function wireSectionDrop(secEl) {
  secEl.addEventListener("dragover", (e) => {
    if (e.dataTransfer.types.includes("text/widget")) {
      e.preventDefault();
      secEl.classList.add("drop-target");
    }
  });
  secEl.addEventListener("dragleave", () => secEl.classList.remove("drop-target"));
  secEl.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    secEl.classList.remove("drop-target");
    const widget = e.dataTransfer.getData("text/widget");
    if (widget) addWidget(widget, secEl.dataset.id);
  });
}

canvas.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("text/widget")) e.preventDefault();
});
canvas.addEventListener("drop", (e) => {
  e.preventDefault();
  const widget = e.dataTransfer.getData("text/widget");
  if (widget) addWidget(widget); // dropped on empty canvas area
});

/* Adds a widget. Non-section widgets go into targetSectionId, else the
   selected section, else the last section (created if none exists). */
function addWidget(type, targetSectionId) {
  commit();
  if (type === "section") {
    const sec = FACTORY.section();
    state.sections.push(sec);
    selectedId = sec.id;
    renderAll();
    return;
  }
  let sec = null;
  if (targetSectionId) {
    const f = findNode(targetSectionId);
    sec = f ? f.section : null;
  }
  if (!sec && selectedId) {
    const f = findNode(selectedId);
    sec = f ? f.section : null;
  }
  if (!sec) {
    if (!state.sections.length) state.sections.push(FACTORY.section());
    sec = state.sections[state.sections.length - 1];
  }
  const node = FACTORY[type]();
  sec.children.push(node);
  selectedId = node.id;
  renderAll();
}

/* ============================== inspector ============================== */

const CONTROLS = {
  page: [
    { key: "fontFamily", label: "Font family", type: "select", scope: "settings",
      options: ["'Segoe UI', system-ui, sans-serif", "Georgia, 'Times New Roman', serif",
                "'Courier New', monospace", "Verdana, Geneva, sans-serif"] },
    { key: "snapScroll", label: "Snap scroll (fullscreen sections snap on export)", type: "checkbox", scope: "settings" },
  ],
  section: [
    { key: "bgColor", label: "Background color", type: "color" },
    { key: "bgImage", label: "Background image URL", type: "text" },
    { key: "overlay", label: "Dark overlay (%)", type: "range", min: 0, max: 80 },
    { key: "textColor", label: "Text color", type: "color" },
    { key: "minHeight", label: "Min height (e.g. 480px / 100vh)", type: "text" },
    { key: "padding", label: "Padding", type: "text" },
    { key: "align", label: "Content align", type: "select", options: ["left", "center", "right"] },
    { key: "gap", label: "Gap between items", type: "text" },
  ],
  heading: [
    { key: "text", label: "Text", type: "textarea" },
    { key: "level", label: "Level (1–6)", type: "number", min: 1, max: 6 },
    { key: "fontSize", label: "Font size", type: "text" },
    { key: "fontWeight", label: "Weight", type: "select", options: ["400", "600", "700", "800", "900"] },
    { key: "color", label: "Color (blank = inherit)", type: "text" },
    { key: "align", label: "Align", type: "select", options: ["left", "center", "right"] },
    { key: "letterSpacing", label: "Letter spacing", type: "text" },
  ],
  text: [
    { key: "text", label: "Text", type: "textarea" },
    { key: "fontSize", label: "Font size", type: "text" },
    { key: "lineHeight", label: "Line height", type: "text" },
    { key: "maxWidth", label: "Max width", type: "text" },
    { key: "color", label: "Color (blank = inherit)", type: "text" },
    { key: "align", label: "Align", type: "select", options: ["left", "center", "right"] },
  ],
  button: [
    { key: "text", label: "Label", type: "text" },
    { key: "href", label: "Link URL", type: "text" },
    { key: "bgColor", label: "Background", type: "color" },
    { key: "color", label: "Text color", type: "color" },
    { key: "fontSize", label: "Font size", type: "text" },
    { key: "radius", label: "Corner radius", type: "text" },
    { key: "padding", label: "Padding", type: "text" },
  ],
  image: [
    { key: "src", label: "Image URL", type: "text" },
    { key: "alt", label: "Alt text", type: "text" },
    { key: "width", label: "Width", type: "text" },
    { key: "radius", label: "Corner radius", type: "text" },
  ],
  divider: [
    { key: "color", label: "Color", type: "color" },
    { key: "width", label: "Width", type: "text" },
    { key: "thickness", label: "Thickness", type: "text" },
  ],
  spacer: [
    { key: "height", label: "Height", type: "text" },
  ],
};

function renderInspector() {
  const title = document.getElementById("inspector-title");
  const body = document.getElementById("inspector-body");
  body.innerHTML = "";

  let target, controls, propsObj;
  const found = selectedId ? findNode(selectedId) : null;
  if (found) {
    target = found.node;
    controls = CONTROLS[target.type];
    propsObj = target.props;
    title.textContent = target.type[0].toUpperCase() + target.type.slice(1);
  } else {
    controls = CONTROLS.page;
    propsObj = null; // page controls carry scope: "settings"
    title.textContent = "Page";
    const note = document.createElement("p");
    note.className = "inspector-note";
    note.textContent = "Nothing selected — these are page settings. Click any element on the canvas to edit it.";
    body.appendChild(note);
  }

  for (const c of controls) {
    const holder = propsObj || state.settings;
    const wrap = document.createElement("div");
    wrap.className = "ctrl";
    const label = document.createElement("label");
    label.textContent = c.label;
    wrap.appendChild(label);

    let input;
    if (c.type === "select") {
      input = document.createElement("select");
      for (const opt of c.options) {
        const o = document.createElement("option");
        o.value = opt;
        o.textContent = String(opt).replace(/'/g, "");
        input.appendChild(o);
      }
      input.value = String(holder[c.key]);
    } else if (c.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 3;
      input.value = holder[c.key];
    } else if (c.type === "checkbox") {
      input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !!holder[c.key];
    } else {
      input = document.createElement("input");
      input.type = c.type;
      if (c.min != null) input.min = c.min;
      if (c.max != null) input.max = c.max;
      if (c.type === "color") {
        // color inputs need a #rrggbb value; fall back to black for anything else
        input.value = /^#[0-9a-f]{6}$/i.test(holder[c.key]) ? holder[c.key] : "#000000";
      } else {
        input.value = holder[c.key];
      }
    }

    let committed = false;
    const apply = () => {
      if (!committed) { commit(); committed = true; }
      let v;
      if (c.type === "checkbox") v = input.checked;
      else if (c.type === "number") v = Number(input.value);
      else v = input.value;
      holder[c.key] = v;
      renderCanvas();  // live update without rebuilding the inspector (keeps focus)
      persist();
    };
    input.addEventListener("input", apply);
    input.addEventListener("change", () => { apply(); committed = false; });

    wrap.appendChild(input);
    body.appendChild(wrap);
  }
}

/* ============================== export ============================== */

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function exportHTML() {
  const snap = state.settings.snapScroll;
  let body = "";
  for (const sec of state.sections) {
    let inner = "";
    for (const n of sec.children) {
      const st = styleOf(n);
      switch (n.type) {
        case "heading":
          inner += `      <h${n.props.level} style="${st}">${esc(n.props.text)}</h${n.props.level}>\n`; break;
        case "text":
          inner += `      <p style="${st}">${esc(n.props.text)}</p>\n`; break;
        case "button":
          inner += `      <a href="${esc(n.props.href)}" style="${st}">${esc(n.props.text)}</a>\n`; break;
        case "image":
          inner += `      <img src="${esc(n.props.src)}" alt="${esc(n.props.alt)}" style="${st}">\n`; break;
        case "divider":
          inner += `      <div style="${st}"></div>\n`; break;
        case "spacer":
          inner += `      <div style="${st}"></div>\n`; break;
      }
    }
    const snapStyle = snap ? "scroll-snap-align:start;" : "";
    body += `    <section style="${styleOf(sec)}${snapStyle}">\n${inner}    </section>\n`;
  }

  const snapCSS = snap
    ? `    html { scroll-snap-type: y mandatory; scroll-behavior: smooth; }\n`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(state.title)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: ${state.settings.fontFamily}; }
    img { max-width: 100%; }
${snapCSS}  </style>
</head>
<body>
${body}</body>
</html>
`;
  download((state.title.replace(/[^\w-]+/g, "-").toLowerCase() || "page") + ".html", html);
}

function download(filename, content) {
  const blob = new Blob([content], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ============================== templates / json io ============================== */

function openTemplates() {
  const list = document.getElementById("template-list");
  list.innerHTML = "";
  for (const t of TEMPLATES) {
    const card = document.createElement("div");
    card.className = "template-card";
    // mini preview: one color band per section of the template
    const thumb = document.createElement("div");
    thumb.className = "template-thumb";
    const secs = t.page.sections.length ? t.page.sections : [{ props: { bgColor: "#ffffff" } }];
    for (const sec of secs) {
      const band = document.createElement("i");
      band.style.background = sec.props.bgColor || "#ffffff";
      thumb.appendChild(band);
    }
    const info = document.createElement("div");
    info.innerHTML = `<b>${t.name}</b><small>${t.description}</small>`;
    card.appendChild(thumb);
    card.appendChild(info);
    card.addEventListener("click", () => {
      commit();
      state = JSON.parse(JSON.stringify(t.page));
      // regenerate ids so templates can be applied repeatedly
      for (const sec of state.sections) {
        sec.id = uid();
        sec.children.forEach((c) => (c.id = uid()));
      }
      selectedId = null;
      document.getElementById("modal").classList.add("hidden");
      renderAll();
    });
    list.appendChild(card);
  }
  document.getElementById("modal").classList.remove("hidden");
}

/* ============================== top bar wiring ============================== */

document.getElementById("btn-undo").addEventListener("click", undo);
document.getElementById("btn-redo").addEventListener("click", redo);
document.getElementById("btn-export-html").addEventListener("click", exportHTML);
document.getElementById("btn-templates").addEventListener("click", openTemplates);
document.getElementById("modal-close").addEventListener("click", () =>
  document.getElementById("modal").classList.add("hidden"));

document.getElementById("btn-save-json").addEventListener("click", () =>
  download((state.title.replace(/[^\w-]+/g, "-").toLowerCase() || "page") + ".json",
    JSON.stringify(state, null, 2)));

document.getElementById("btn-load-json").addEventListener("click", () =>
  document.getElementById("file-json").click());
document.getElementById("file-json").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.sections)) throw new Error("not a page file");
      commit();
      state = data;
      selectedId = null;
      renderAll();
    } catch (err) {
      alert("Could not load JSON: " + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("page-title").addEventListener("change", (e) => {
  commit();
  state.title = e.target.value;
  persist();
});

document.querySelectorAll(".device-toggle button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".device-toggle button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    canvas.className = "device-" + btn.dataset.device;
  });
});

document.getElementById("btn-preview").addEventListener("click", () => {
  document.body.classList.toggle("preview");
});

document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea, select, [contenteditable=true]")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
    e.preventDefault(); nodeAction(selectedId, "del");
  }
});

/* ============================== boot ============================== */

function renderAll() {
  renderCanvas();
  renderInspector();
  document.getElementById("page-title").value = state.title;
  const sb = document.getElementById("status-sel");
  if (sb) {
    const f = selectedId ? findNode(selectedId) : null;
    sb.textContent = f
      ? "Selected: " + f.node.type[0].toUpperCase() + f.node.type.slice(1)
      : state.sections.length
        ? `${state.sections.length} section${state.sections.length > 1 ? "s" : ""} — nothing selected`
        : "Empty page";
  }
  persist();
}

(function boot() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) state = JSON.parse(saved);
  } catch (_) {}
  if (!state || !Array.isArray(state.sections)) state = blankPage();
  renderAll();
})();
