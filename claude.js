/* Claude Page Builder — Claude API integration.
   Calls api.anthropic.com directly from the browser. The API key is stored
   only in localStorage and never leaves this machine except toward Anthropic.
   Browser calls require the `anthropic-dangerous-direct-browser-access` header. */

"use strict";

const CPB_API_URL = "https://api.anthropic.com/v1/messages";
const CPB_KEY_STORE = "cpb_api_key";
const CPB_MODEL_STORE = "cpb_model";

/* JSON schema for a generated section — structured outputs guarantee the
   response parses and matches this shape (additionalProperties:false + required
   on every object are mandatory for output_config.format). */
const SECTION_SCHEMA = {
  type: "object",
  properties: {
    bgColor: { type: "string", description: "Section background as #rrggbb" },
    bgImage: { type: "string", description: "Background image URL, or empty string. May use https://picsum.photos/seed/{word}/1600/900 for placeholders" },
    overlay: { type: "integer", enum: [0, 10, 20, 30, 40, 50, 60], description: "Dark overlay % over the bg image for text contrast; 0 if no image" },
    textColor: { type: "string", description: "Default text color as #rrggbb, must contrast with the background" },
    minHeight: { type: "string", enum: ["380px", "480px", "600px", "100vh"] },
    align: { type: "string", enum: ["left", "center", "right"] },
    children: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["heading", "text", "button", "divider", "spacer"] },
          text: { type: "string", description: "Content for heading/text/button; empty for divider/spacer" },
          level: { type: "integer", enum: [1, 2, 3], description: "Heading level; use 2 for non-headings" },
          fontSize: { type: "string", description: "e.g. 56px for hero headings, 18px for body; empty = default" },
          color: { type: "string", description: "#rrggbb or empty to inherit the section textColor" },
          href: { type: "string", description: "Button link; empty for non-buttons" },
          accentColor: { type: "string", description: "Button/divider background #rrggbb; empty otherwise" },
        },
        required: ["type", "text", "level", "fontSize", "color", "href", "accentColor"],
        additionalProperties: false,
      },
    },
  },
  required: ["bgColor", "bgImage", "overlay", "textColor", "minHeight", "align", "children"],
  additionalProperties: false,
};

const GENERATE_SYSTEM = `You are the design engine inside a visual page builder.
Given a user's description, design ONE web page section with tasteful, modern
styling and real, specific copy (never lorem ipsum, never placeholder text like
"Your headline here"). Prefer bold contrast, generous font sizes for hero
headings (48-72px), and at most one button. Avoid generic AI aesthetics such as
purple gradients; pick a palette that fits the described brand or topic.`;

function cpbGetKey() { return (localStorage.getItem(CPB_KEY_STORE) || "").trim(); }
function cpbGetModel() { return localStorage.getItem(CPB_MODEL_STORE) || "claude-opus-4-8"; }

async function cpbCallClaude(body) {
  const key = cpbGetKey();
  if (!key) throw new Error("Add your Anthropic API key under “API settings” first.");
  const res = await fetch(CPB_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { msg = (await res.json()).error.message; } catch (_) {}
    throw new Error(msg);
  }
  const data = await res.json();
  if (data.stop_reason === "refusal") throw new Error("Claude declined this request.");
  if (data.stop_reason === "max_tokens") throw new Error("Response was cut off — try a shorter prompt.");
  const textBlock = data.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("Empty response from Claude.");
  return textBlock.text;
}

/* ---- action 1: generate a section from a description ---- */
async function cpbGenerateSection(prompt) {
  const text = await cpbCallClaude({
    model: cpbGetModel(),
    max_tokens: 4096,
    system: GENERATE_SYSTEM,
    output_config: { format: { type: "json_schema", schema: SECTION_SCHEMA } },
    messages: [{ role: "user", content: `Design a section: ${prompt}` }],
  });
  const spec = JSON.parse(text); // guaranteed valid by structured outputs

  /* map the flat spec onto builder nodes */
  const sec = FACTORY.section();
  Object.assign(sec.props, {
    bgColor: spec.bgColor || "#ffffff",
    bgImage: spec.bgImage || "",
    overlay: spec.overlay || 0,
    textColor: spec.textColor || "#111111",
    minHeight: spec.minHeight || "480px",
    align: spec.align || "center",
  });
  for (const c of spec.children) {
    if (!FACTORY[c.type]) continue;
    const node = FACTORY[c.type]();
    if (c.type === "heading") {
      Object.assign(node.props, {
        text: c.text, level: c.level || 2, align: spec.align,
        ...(c.fontSize && { fontSize: c.fontSize }),
        ...(c.color && { color: c.color }),
      });
    } else if (c.type === "text") {
      Object.assign(node.props, {
        text: c.text, align: spec.align,
        ...(c.fontSize && { fontSize: c.fontSize }),
        ...(c.color && { color: c.color }),
      });
    } else if (c.type === "button") {
      Object.assign(node.props, {
        text: c.text || "Learn more",
        href: c.href || "#",
        ...(c.accentColor && { bgColor: c.accentColor }),
        ...(c.color && { color: c.color }),
      });
    } else if (c.type === "divider" && c.accentColor) {
      node.props.color = c.accentColor;
    }
    sec.children.push(node);
  }
  return sec;
}

/* ---- action 2: rewrite the selected element's text ---- */
async function cpbImproveText(currentText, nodeType, pageTitle) {
  const improved = await cpbCallClaude({
    model: cpbGetModel(),
    max_tokens: 1024,
    system: `You are a copywriter inside a page builder. Rewrite the given ${nodeType} text
to be clearer and more compelling for a page titled "${pageTitle}".
Keep roughly the same length. Reply with ONLY the rewritten text — no quotes, no commentary.`,
    messages: [{ role: "user", content: currentText }],
  });
  return improved.trim();
}

/* ---- panel wiring (app.js provides state/commit/renderAll/findNode) ---- */
document.addEventListener("DOMContentLoaded", () => {
  const keyInput = document.getElementById("ai-key");
  const modelSelect = document.getElementById("ai-model");
  const statusEl = document.getElementById("ai-status");

  keyInput.value = cpbGetKey();
  modelSelect.value = cpbGetModel();
  keyInput.addEventListener("change", () => localStorage.setItem(CPB_KEY_STORE, keyInput.value.trim()));
  modelSelect.addEventListener("change", () => localStorage.setItem(CPB_MODEL_STORE, modelSelect.value));

  const setStatus = (msg, cls = "") => { statusEl.textContent = msg; statusEl.className = "hint " + cls; };

  document.getElementById("ai-generate").addEventListener("click", async () => {
    const prompt = document.getElementById("ai-prompt").value.trim();
    if (!prompt) return setStatus("Describe the section you want first.", "error");
    setStatus("Claude is designing your section…");
    try {
      const sec = await cpbGenerateSection(prompt);
      commit();
      state.sections.push(sec);
      selectedId = sec.id;
      renderAll();
      setStatus("Section added ✔ — click any part of it to fine-tune.", "ok");
    } catch (err) {
      setStatus("Error: " + err.message, "error");
    }
  });

  document.getElementById("ai-improve").addEventListener("click", async () => {
    const found = selectedId ? findNode(selectedId) : null;
    if (!found || !["heading", "text", "button"].includes(found.node.type)) {
      return setStatus("Select a heading, text, or button on the canvas first.", "error");
    }
    setStatus("Claude is rewriting…");
    try {
      const improved = await cpbImproveText(found.node.props.text, found.node.type, state.title);
      commit();
      found.node.props.text = improved;
      renderAll();
      setStatus("Text improved ✔ (Ctrl+Z to undo)", "ok");
    } catch (err) {
      setStatus("Error: " + err.message, "error");
    }
  });
});
