/* Claude Page Builder — starter templates.
   Plain page-JSON, same shape the editor saves. IDs are regenerated on apply. */

"use strict";

const TEMPLATES = [
  {
    name: "Blank page",
    description: "Start from scratch with one empty section.",
    page: {
      title: "My Page",
      settings: { fontFamily: "'Segoe UI', system-ui, sans-serif", snapScroll: false },
      sections: [
        {
          id: "t0", type: "section",
          props: { bgColor: "#ffffff", bgImage: "", overlay: 0, textColor: "#111111",
                   minHeight: "480px", padding: "64px 24px", align: "center", gap: "16px" },
          children: [],
        },
      ],
    },
  },

  {
    name: "Simple landing",
    description: "Hero, feature blurb, and call-to-action — a classic one-pager.",
    page: {
      title: "Landing Page",
      settings: { fontFamily: "'Segoe UI', system-ui, sans-serif", snapScroll: false },
      sections: [
        {
          id: "t1", type: "section",
          props: { bgColor: "#101828", bgImage: "", overlay: 0, textColor: "#f4f6fb",
                   minHeight: "560px", padding: "80px 24px", align: "center", gap: "20px" },
          children: [
            { id: "t1a", type: "heading", props: { text: "Build something people love", level: 1,
              fontSize: "58px", fontWeight: "800", color: "", align: "center", letterSpacing: "-0.02em" } },
            { id: "t1b", type: "text", props: { text: "Ship a beautiful page in minutes — no plugins, no lock-in, just clean HTML you own.",
              fontSize: "19px", color: "#aeb7cc", align: "center", maxWidth: "560px", lineHeight: "1.7" } },
            { id: "t1c", type: "button", props: { text: "Start free", href: "#start", bgColor: "#d97748",
              color: "#ffffff", fontSize: "16px", radius: "10px", padding: "14px 34px" } },
          ],
        },
        {
          id: "t2", type: "section",
          props: { bgColor: "#ffffff", bgImage: "", overlay: 0, textColor: "#1c2333",
                   minHeight: "420px", padding: "72px 24px", align: "center", gap: "16px" },
          children: [
            { id: "t2a", type: "heading", props: { text: "Everything you need, nothing you don't", level: 2,
              fontSize: "36px", fontWeight: "700", color: "", align: "center", letterSpacing: "0" } },
            { id: "t2b", type: "divider", props: { color: "#d97748", width: "80px", thickness: "3px" } },
            { id: "t2c", type: "text", props: { text: "Drag in sections, tune every pixel from the inspector, or let Claude draft the copy and colors. Export a single self-contained HTML file when you're done.",
              fontSize: "17px", color: "#5b6478", align: "center", maxWidth: "640px", lineHeight: "1.8" } },
          ],
        },
        {
          id: "t3", type: "section",
          props: { bgColor: "#f5f1ea", bgImage: "", overlay: 0, textColor: "#1c2333",
                   minHeight: "360px", padding: "72px 24px", align: "center", gap: "18px" },
          children: [
            { id: "t3a", type: "heading", props: { text: "Ready when you are", level: 2,
              fontSize: "34px", fontWeight: "700", color: "", align: "center", letterSpacing: "0" } },
            { id: "t3b", type: "button", props: { text: "Create your page", href: "#create", bgColor: "#101828",
              color: "#ffffff", fontSize: "16px", radius: "10px", padding: "14px 34px" } },
          ],
        },
      ],
    },
  },

  {
    name: "Snap on scroll (4 slides)",
    description: "Fullscreen sections that snap while scrolling — the effect from Nicolai Palmkvist's tutorial, rebuilt with pure CSS scroll-snap.",
    page: {
      title: "Snap Scroll",
      settings: { fontFamily: "'Segoe UI', system-ui, sans-serif", snapScroll: true },
      sections: [
        {
          id: "s1", type: "section",
          props: { bgColor: "#0f172a", bgImage: "https://picsum.photos/id/1015/1920/1080", overlay: 35,
                   textColor: "#f1f1f1", minHeight: "100vh", padding: "64px 24px", align: "center", gap: "18px" },
          children: [
            { id: "s1a", type: "heading", props: { text: "EXPLORE", level: 1, fontSize: "72px",
              fontWeight: "800", color: "", align: "center", letterSpacing: "0.06em" } },
            { id: "s1b", type: "divider", props: { color: "#f1f1f1", width: "150px", thickness: "3px" } },
            { id: "s1c", type: "text", props: { text: "Scroll down — each slide locks into place.",
              fontSize: "17px", color: "#e3e6ee", align: "center", maxWidth: "480px", lineHeight: "1.7" } },
          ],
        },
        {
          id: "s2", type: "section",
          props: { bgColor: "#10222b", bgImage: "https://picsum.photos/id/1018/1920/1080", overlay: 35,
                   textColor: "#f1f1f1", minHeight: "100vh", padding: "64px 24px", align: "center", gap: "18px" },
          children: [
            { id: "s2a", type: "heading", props: { text: "DISCOVER", level: 2, fontSize: "72px",
              fontWeight: "800", color: "", align: "center", letterSpacing: "0.06em" } },
            { id: "s2b", type: "divider", props: { color: "#f1f1f1", width: "300px", thickness: "3px" } },
          ],
        },
        {
          id: "s3", type: "section",
          props: { bgColor: "#2b1d10", bgImage: "https://picsum.photos/id/1016/1920/1080", overlay: 35,
                   textColor: "#f1f1f1", minHeight: "100vh", padding: "64px 24px", align: "center", gap: "18px" },
          children: [
            { id: "s3a", type: "heading", props: { text: "ADVENTURE", level: 2, fontSize: "72px",
              fontWeight: "800", color: "", align: "center", letterSpacing: "0.06em" } },
            { id: "s3b", type: "divider", props: { color: "#f1f1f1", width: "450px", thickness: "3px" } },
          ],
        },
        {
          id: "s4", type: "section",
          props: { bgColor: "#1a1a2e", bgImage: "https://picsum.photos/id/1011/1920/1080", overlay: 35,
                   textColor: "#f1f1f1", minHeight: "100vh", padding: "64px 24px", align: "center", gap: "18px" },
          children: [
            { id: "s4a", type: "heading", props: { text: "JOURNEY", level: 2, fontSize: "72px",
              fontWeight: "800", color: "", align: "center", letterSpacing: "0.06em" } },
            { id: "s4b", type: "divider", props: { color: "#f1f1f1", width: "600px", thickness: "3px" } },
            { id: "s4c", type: "button", props: { text: "Start yours", href: "#top", bgColor: "#d97748",
              color: "#ffffff", fontSize: "16px", radius: "10px", padding: "14px 34px" } },
          ],
        },
      ],
    },
  },
];
