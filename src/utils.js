/**
 * Utility functions for the debugger (no jQuery dependency)
 */

import { debugLog, debugWarn } from "./logger.js";

export function ensureDebuggerStylesInjected(targetRoot = document.head) {
  if (targetRoot?.querySelector?.("#sc-debugger-inline-styles")) return;

  const css = `
  .sc-debugger-backdrop{position:fixed;inset:0;background:radial-gradient(circle at 18% 18%,rgba(77,196,255,.18),transparent 55%),rgba(2,8,20,.72);backdrop-filter:blur(4px);z-index:9998;display:none;pointer-events:auto}
  .sc-debugger-modal{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(1100px,95vw);height:min(86vh,760px);border:1px solid #2f435f;border-radius:16px;background:linear-gradient(160deg,#111926 0%,#101827 45%,#0d1523 100%);box-shadow:0 24px 56px rgba(2,8,20,.64);z-index:9999;display:none;flex-direction:column;color:#e6edf7;font-family:Segoe UI,Inter,Arial,sans-serif;overflow:hidden;pointer-events:auto}
  .sc-debugger-header{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid #25344b;background:linear-gradient(180deg,rgba(18,32,52,.8),rgba(12,21,35,.75))}
  .sc-debugger-header h2{margin:0;font-size:20px;color:#92f8bf;font-weight:700}
  .sc-debugger-close{width:32px;height:32px;border:1px solid transparent;border-radius:8px;background:transparent;color:#9caec7;font-size:22px;cursor:pointer}
  .sc-debugger-close:hover{color:#ff9e9e;background:rgba(255,158,158,.12);border-color:rgba(255,158,158,.24)}
  .sc-debugger-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px 12px;border-bottom:1px solid #25344b;background:rgba(10,17,29,.55)}
  .sc-debugger-tab-btn{min-height:38px;padding:9px 12px;border:1px solid transparent;border-radius:10px;background:transparent;color:#9caec7;cursor:pointer;font-size:14px;font-weight:600}
  .sc-debugger-tab-btn:hover{color:#e6edf7;border-color:rgba(77,196,255,.28);background:rgba(77,196,255,.08)}
  .sc-debugger-tab-btn.active{color:#dff6ff;background:linear-gradient(180deg,rgba(44,165,255,.24),rgba(44,165,255,.09));border-color:rgba(44,165,255,.42)}
  .sc-debugger-content{flex:1;overflow:auto;padding:16px}
  .sc-debugger-tab-pane{display:none}
  .sc-debugger-tab-pane.active{display:block}
  .sc-debugger-section{margin-bottom:16px;padding:14px;border:1px solid #25344b;border-radius:12px;background:linear-gradient(180deg,rgba(24,37,56,.45),rgba(15,24,38,.55))}
  .sc-debugger-section:last-child{margin-bottom:0}
  .sc-debugger-section-title{margin:0 0 10px;color:#4dc4ff;font-size:12px;letter-spacing:.8px;text-transform:uppercase;font-weight:700}
  .sc-debugger-empty{margin:8px 0 0;color:#9caec7;font-size:13px}
  .sc-debugger-warning{margin:0 0 12px;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,210,128,.35);background:rgba(255,210,128,.09);color:#ffd280;font-size:12px;line-height:1.45}
  .sc-debugger-section-passage{border-color:rgba(146,248,191,.28);background:linear-gradient(140deg,rgba(25,54,44,.3),rgba(18,31,47,.6))}
  .sc-debugger-passage-heading{margin:0;font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:#9caec7}
  .sc-debugger-passage-name{margin-top:8px;font-size:18px;font-weight:700;color:#92f8bf;word-break:break-word}
  .sc-debugger-conditions-list{display:grid;gap:8px}
  .sc-debugger-condition{display:grid;grid-template-columns:78px 1fr;gap:8px;align-items:start;padding:9px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.03)}
  .sc-cond-type{color:#dfe9ff;font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
  .sc-debugger-condition code{margin:0;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:12px;color:#d4deec;line-height:1.4;word-break:break-word;white-space:pre-wrap}
  .sc-cond-expression{color:#dbe8fa;font-size:12px;line-height:1.4;margin-bottom:4px}
  .sc-cond-meta{color:#9fb3cf;font-size:11px;line-height:1.35;margin-bottom:6px}
  .sc-debugger-condition.sc-cond-if{border-color:rgba(125,213,255,.35);background:rgba(77,196,255,.08)}
  .sc-debugger-condition.sc-cond-elseif{border-color:rgba(255,210,128,.35);background:rgba(255,210,128,.08)}
  .sc-debugger-condition.sc-cond-else{border-color:rgba(179,194,215,.34);background:rgba(179,194,215,.08)}
  .sc-debugger-condition.sc-cond-endif{border-color:rgba(111,232,159,.35);background:rgba(111,232,159,.07)}
  .sc-debugger-var-group{margin-bottom:12px}
  .sc-debugger-var-group:last-child{margin-bottom:0}
  .sc-debugger-var-group h5{margin:0 0 8px;color:#9caec7;font-size:11px;font-weight:700;letter-spacing:.75px;text-transform:uppercase}
  .sc-debugger-variables-list{display:grid;gap:7px}
  .sc-debugger-variable{display:grid;grid-template-columns:minmax(100px,170px) minmax(68px,92px) 1fr;gap:10px;align-items:start;padding:9px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.025)}
  .sc-var-name{color:#f6f0ab;font-size:12px;font-weight:700;line-height:1.3;word-break:break-word}
  .sc-var-type{display:inline-flex;align-items:center;justify-content:center;min-height:20px;padding:0 7px;border-radius:999px;border:1px solid rgba(200,213,236,.25);font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#c8d5ec;background:rgba(200,213,236,.08)}
  .sc-var-type.sc-var-string{color:#8efeb0;border-color:rgba(142,254,176,.36);background:rgba(142,254,176,.14)}
  .sc-var-type.sc-var-number{color:#8cd9ff;border-color:rgba(140,217,255,.4);background:rgba(140,217,255,.12)}
  .sc-var-type.sc-var-boolean{color:#ffdca6;border-color:rgba(255,220,166,.42);background:rgba(255,220,166,.12)}
  .sc-var-type.sc-var-object,.sc-var-type.sc-var-array{color:#c9bbff;border-color:rgba(201,187,255,.35);background:rgba(201,187,255,.1)}
  .sc-var-type.sc-var-null,.sc-var-type.sc-var-undefined{color:#f1b4cc;border-color:rgba(241,180,204,.3);background:rgba(241,180,204,.08)}
  .sc-var-value{margin:0;color:#d4deed;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
  .sc-macro-usage-row{border:1px solid rgba(255,255,255,.08);border-radius:9px;background:rgba(255,255,255,.02);padding:8px 9px;width:100%}
  .sc-macro-usage-row-btn{width:100%;border:0;background:transparent;color:inherit;text-align:left;display:grid;grid-template-columns:minmax(100px,170px) minmax(68px,92px) 1fr;gap:10px;align-items:start;padding:0;cursor:pointer}
  .sc-macro-usage-row-btn .sc-var-type{align-self:start}
  .sc-macro-usage-row-btn .sc-var-value{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sc-macro-usage-row-btn:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(77,196,255,.18);border-radius:8px}
  .sc-macro-usage-row.is-expanded{border-color:rgba(77,196,255,.42);background:rgba(77,196,255,.08)}
  .sc-macro-usage-details{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(77,196,255,.28);width:100%}
  .sc-macro-usage-detail-meta{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;color:#bee7ff;font-size:11px}
  .sc-macro-usage-detail-vars{color:#aecaeb;font-size:11px;line-height:1.35;margin-bottom:8px}
  .sc-macro-usage-snippets{display:grid;gap:7px}
  .sc-macro-usage-snippet{border:1px solid rgba(255,255,255,.1);border-radius:8px;background:rgba(5,12,22,.5);padding:7px 8px}
  .sc-macro-usage-snippet-title{color:#9ec4e4;font-size:10px;font-weight:700;margin-bottom:4px;letter-spacing:.35px;text-transform:uppercase}
  .sc-macro-usage-snippet code{margin:0;color:#d7e2f3;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:11px;line-height:1.35;white-space:pre-wrap;word-break:break-word}
  .sc-debugger-links-list{display:grid;gap:9px}
  .sc-debugger-link{padding:11px 12px;border-radius:10px;border:1px solid rgba(77,196,255,.2);background:rgba(77,196,255,.07)}
  .sc-debugger-link-clickable{cursor:pointer}
  .sc-debugger-link-clickable:hover{border-color:rgba(77,196,255,.52);background:rgba(77,196,255,.14)}
  .sc-link-header{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
  .sc-link-label{display:inline-flex;align-items:center;justify-content:center;min-height:18px;padding:0 7px;border-radius:999px;border:1px solid rgba(255,210,128,.4);background:rgba(255,210,128,.15);color:#ffe5ba;font-size:10px;font-weight:700;letter-spacing:.45px;text-transform:uppercase}
  .sc-link-visibility{border-color:rgba(140,217,255,.4);background:rgba(140,217,255,.12);color:#bee7ff}
  .sc-link-origin{border-color:rgba(184,194,216,.36);background:rgba(184,194,216,.1);color:#d4dbeb}
  .sc-link-text{color:#e3efff;font-weight:600;font-size:13px;line-height:1.35;word-break:break-word}
  .sc-link-dest{margin-top:6px;color:#9caec7;font-size:11px;font-family:Consolas,SFMono-Regular,Monaco,monospace;word-break:break-word}
  .sc-link-id{margin-top:6px;color:#b5c5dc;font-size:11px}
  .sc-debugger-settings-group{display:grid;gap:10px}
  .sc-debugger-switch{display:grid;grid-template-columns:46px 1fr;align-items:center;gap:10px;cursor:pointer;color:#d8e4f8;font-size:13px;user-select:none}
  .sc-debugger-switch input{position:absolute;opacity:0;pointer-events:none}
  .sc-debugger-slider{width:44px;height:24px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(188,201,222,.25);position:relative}
  .sc-debugger-slider::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#f2f6ff;transition:transform .2s ease}
  .sc-debugger-switch input:checked + .sc-debugger-slider{border-color:rgba(111,232,159,.7);background:rgba(111,232,159,.45)}
  .sc-debugger-switch input:checked + .sc-debugger-slider::after{transform:translateX(19px);background:#f0fff6}
  .sc-debugger-color-group{margin-top:14px;padding-top:14px;border-top:1px solid #25344b;display:grid;gap:8px}
  .sc-debugger-number-group{margin-top:4px;display:grid;gap:8px}
  .sc-debugger-number-group label{color:#9caec7;font-size:13px}
  .sc-debugger-number-input{width:110px;min-height:34px;border-radius:8px;border:1px solid rgba(77,196,255,.34);background:rgba(8,15,27,.78);color:#e6edf7;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:13px;padding:6px 8px}
  .sc-debugger-number-input:focus{outline:none;border-color:rgba(111,232,159,.7);box-shadow:0 0 0 3px rgba(111,232,159,.16)}
  .sc-debugger-setting-note{margin:0;color:#9caec7;font-size:11px;line-height:1.4}
  .sc-debugger-color-group label{color:#9caec7;font-size:13px}
  #sc-underline-color{width:68px;height:36px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:transparent;cursor:pointer}
  .sc-debugger-controls{position:fixed;right:20px;bottom:20px;display:flex;gap:8px;align-items:center;pointer-events:none;z-index:9997}
  #sc-debugger-toggle-btn,.sc-debugger-nav-btn{pointer-events:auto}
  #sc-debugger-toggle-btn{width:50px;height:50px;border:1px solid rgba(146,248,191,.42);border-radius:14px;background:linear-gradient(160deg,#8af5bb,#63e0a1);color:#0b2a1d;font-size:22px;font-weight:800;cursor:grab;touch-action:none;user-select:none;box-shadow:0 12px 26px rgba(11,42,29,.34)}
  #sc-debugger-toggle-btn.active{border-color:rgba(255,158,158,.5);background:linear-gradient(170deg,#ffa9a9,#ff7c7c);color:#3e1010}
  #sc-debugger-toggle-btn.sc-debugger-dragging{cursor:grabbing}
  .sc-debugger-nav-btn{width:42px;height:42px;border-radius:10px;border:1px solid rgba(77,196,255,.35);background:rgba(77,196,255,.13);color:#d6efff;font-size:18px;cursor:pointer}
  .sc-debugger-nav-btn:hover{background:rgba(77,196,255,.2)}
  #passages a.sc-debugger-underlined,#passages button.sc-debugger-underlined,#passages .link-internal.sc-debugger-underlined{border-bottom-width:2px!important;border-bottom-style:dashed!important;border-bottom-color:#4dc4ff!important}
  .sc-var-editor-hint{margin:0 0 12px;color:#9caec7;font-size:12px;line-height:1.45}
  .sc-var-editor-search{margin-bottom:10px}
  .sc-var-editor-label{display:block;margin-bottom:7px;color:#d7e7ff;font-size:12px;font-weight:700;letter-spacing:.45px;text-transform:uppercase}
  .sc-var-editor-search input{width:100%;min-height:40px;padding:9px 12px;border-radius:9px;border:1px solid rgba(77,196,255,.3);background:rgba(8,15,27,.72);color:#e6edf7;font-size:14px;font-family:Consolas,SFMono-Regular,Monaco,monospace}
  .sc-var-editor-search input:focus{outline:none;border-color:rgba(111,232,159,.72);box-shadow:0 0 0 3px rgba(111,232,159,.18)}
  .sc-var-editor-loading{margin-bottom:10px;color:#b9d8ef;font-size:12px;display:flex;align-items:center;gap:8px}
  .sc-var-editor-loading::before{content:"";width:11px;height:11px;border-radius:50%;border:2px solid rgba(77,196,255,.4);border-top-color:#92f8bf;animation:scdbgspin .8s linear infinite}
  .sc-var-editor-loading[hidden]{display:none}
  .sc-var-editor-results{max-height:280px;overflow-y:auto;border-radius:10px;border:1px solid rgba(77,196,255,.22);background:rgba(9,16,28,.56);padding:4px;margin-bottom:12px}
  .sc-var-editor-result-item{width:100%;display:grid;gap:4px;text-align:left;border:1px solid transparent;border-radius:8px;padding:9px 10px;background:transparent;color:#e6edf7;cursor:pointer}
  .sc-var-editor-result-item:hover{border-color:rgba(111,232,159,.36);background:rgba(111,232,159,.12)}
  .sc-var-editor-result-item:focus-visible{outline:none;border-color:rgba(111,232,159,.82);box-shadow:0 0 0 3px rgba(111,232,159,.18)}
  .sc-var-editor-result-item.is-selected{border-color:rgba(77,196,255,.65);background:rgba(77,196,255,.17)}
  .sc-var-editor-result-name{color:#f7efab;font-size:12px;font-weight:700;line-height:1.35;word-break:break-word}
  .sc-var-editor-result-meta{display:flex;flex-wrap:wrap;gap:6px}
  .sc-var-editor-result-type{display:inline-flex;align-items:center;justify-content:center;min-height:18px;padding:0 7px;border-radius:999px;border:1px solid rgba(140,217,255,.46);background:rgba(140,217,255,.13);color:#cbecff;font-size:10px;font-weight:700;letter-spacing:.45px;text-transform:uppercase}
  .sc-var-editor-result-value{color:#c0cce0;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:11px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sc-var-editor-selected{border-radius:10px;border:1px solid rgba(111,232,159,.28);background:rgba(111,232,159,.08);padding:12px}
  .sc-var-editor-selected[hidden]{display:none}
  .sc-var-editor-selected-title{margin:0 0 10px;color:#d6ffe8;font-size:13px;font-weight:700;letter-spacing:.4px}
  .sc-var-editor-path{padding:8px 9px;border-radius:8px;border:1px solid rgba(77,196,255,.35);background:rgba(8,15,27,.7);color:#f7efab;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:12px;margin-bottom:9px;word-break:break-word}
  .sc-var-editor-current{padding:8px 9px;border-radius:8px;border:1px solid rgba(220,229,245,.2);background:rgba(10,17,30,.82);color:#d7e3f8;font-size:12px;font-family:Consolas,SFMono-Regular,Monaco,monospace;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow-y:auto;margin-bottom:10px}
  .sc-var-editor-input-group{margin-bottom:10px}
  .sc-var-editor-input-group label{display:block;margin-bottom:6px;color:#dce8fb;font-size:12px;font-weight:700;letter-spacing:.35px}
  .sc-var-editor-input-group textarea,.sc-var-editor-input-group input{width:100%;border-radius:9px;border:1px solid rgba(77,196,255,.33);background:rgba(8,15,27,.82);color:#e6edf7;font-family:Consolas,SFMono-Regular,Monaco,monospace;font-size:12px;line-height:1.45;padding:9px 11px;resize:vertical}
  .sc-var-editor-input-group textarea:focus,.sc-var-editor-input-group input:focus{outline:none;border-color:rgba(111,232,159,.78);box-shadow:0 0 0 3px rgba(111,232,159,.18)}
  .sc-var-editor-buttons{display:grid;grid-template-columns:repeat(3,minmax(90px,1fr));gap:8px;margin-bottom:8px}
  .sc-var-editor-btn{min-height:36px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(8,15,27,.75);color:#dbe8ff;font-size:12px;font-weight:700;cursor:pointer}
  .sc-var-editor-btn-save{border-color:rgba(111,232,159,.48);color:#b8ffd4;background:rgba(111,232,159,.14)}
  .sc-var-editor-btn-reset{border-color:rgba(255,210,128,.45);color:#ffe8bc;background:rgba(255,210,128,.14)}
  .sc-var-editor-btn-clear{border-color:rgba(255,158,158,.5);color:#ffd2d2;background:rgba(255,158,158,.15)}
  #sc-var-editor-status{min-height:34px;display:none;align-items:center;justify-content:center;text-align:center;border-radius:8px;padding:0 10px;font-size:12px;font-weight:700}
  #sc-var-editor-status.success{display:flex;border:1px solid rgba(111,232,159,.45);background:rgba(111,232,159,.14);color:#bfffd8}
  #sc-var-editor-status.error{display:flex;border:1px solid rgba(255,158,158,.45);background:rgba(255,158,158,.14);color:#ffd4d4}
  .sc-links-filter-bar{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px}
  .sc-links-filter-btn{min-width:66px}
  .sc-links-filter-btn.is-active{border-color:rgba(111,232,159,.52);background:rgba(111,232,159,.2);color:#d7ffe8}
  .sc-var-editor-result-pin{display:inline-flex;align-items:center;justify-content:center;min-height:18px;padding:0 7px;border-radius:999px;border:1px solid rgba(111,232,159,.42);background:rgba(111,232,159,.16);color:#c6ffda;font-size:10px;font-weight:700;letter-spacing:.42px;text-transform:uppercase}
  .sc-var-editor-buttons{grid-template-columns:repeat(4,minmax(90px,1fr))}
  .sc-var-editor-btn.is-active{border-color:rgba(111,232,159,.48);background:rgba(111,232,159,.22);color:#c7ffe0}
  .sc-var-editor-pins{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(111,232,159,.32)}
  .sc-var-editor-pin-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:stretch;margin-bottom:8px}
  .sc-var-editor-pin-row:last-child{margin-bottom:0}
  .sc-var-editor-pin-remove{min-width:74px;border-radius:8px;border:1px solid rgba(255,158,158,.48);background:rgba(255,158,158,.16);color:#ffd3d3;font-size:11px;font-weight:700;cursor:pointer;transition:background .18s ease,transform .16s ease}
  .sc-var-editor-pin-remove:hover{background:rgba(255,158,158,.26);transform:translateY(-1px)}
  .sc-var-editor-pin-remove:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(255,158,158,.2)}
  @media (max-width:780px){.sc-debugger-modal{width:98vw;height:92vh;border-radius:12px}.sc-debugger-tabs{grid-template-columns:repeat(2,1fr);gap:6px}.sc-debugger-variable{grid-template-columns:1fr;gap:6px}.sc-macro-usage-row-btn{grid-template-columns:1fr;gap:6px}.sc-var-editor-buttons{grid-template-columns:1fr}.sc-debugger-controls{right:12px;bottom:12px}}
  @keyframes scdbgspin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `;

  const styleEl = document.createElement("style");
  styleEl.id = "sc-debugger-inline-styles";
  styleEl.textContent = css;
  targetRoot.appendChild(styleEl);
}

export function notify(
  message,
  duration = 2000,
  mountRoot = document.body,
  styleRoot = document.head,
) {
  ensureDebuggerStylesInjected(styleRoot);

  let box =
    mountRoot?.querySelector?.("#sc-debugger-notify") ||
    document.getElementById("sc-debugger-notify");

  if (!box) {
    box = document.createElement("div");
    box.id = "sc-debugger-notify";
    Object.assign(box.style, {
      position: "fixed",
      bottom: "84px",
      right: "20px",
      background: "#18253a",
      color: "#e6edf7",
      padding: "10px 14px",
      border: "1px solid #4dc4ff",
      borderRadius: "8px",
      boxShadow: "0 8px 24px rgba(2, 8, 20, 0.45)",
      zIndex: 9996,
      fontFamily: "Consolas, monospace",
      fontSize: "12px",
      display: "none",
      transition: "opacity 0.2s ease",
    });
    mountRoot.appendChild(box);
  }

  box.textContent = message;
  box.style.display = "block";
  box.style.opacity = "1";

  window.clearTimeout(box._scHideTimer);
  box._scHideTimer = window.setTimeout(() => {
    box.style.opacity = "0";
    window.setTimeout(() => {
      box.style.display = "none";
    }, 200);
  }, duration);
}

export function applyLinkUnderlines(config) {
  const shouldUnderline = Boolean(config.getSetting("showUnderlines"));
  const color = config.getSetting("underlineColor") || "#4dc4ff";
  const style = config.getSetting("underlineStyle") || "dashed";

  const root = document.getElementById("passages") || document;
  const elements = root.querySelectorAll("a, button, .link-internal");

  elements.forEach((el) => {
    const dest =
      el.getAttribute("data-passage") || el.getAttribute("data-setter") || "Executes Code/Macro";

    if (shouldUnderline) {
      el.classList.add("sc-debugger-underlined");
      el.style.borderBottomColor = color;
      el.style.borderBottomStyle = style;
      el.setAttribute("title", `-> Target: ${dest}`);
    } else {
      el.classList.remove("sc-debugger-underlined");
      el.style.borderBottom = "none";
    }
  });
}

let clickCaptureBound = false;
export function captureClickEvents() {
  if (clickCaptureBound) return;
  clickCaptureBound = true;

  document.addEventListener(
    "click",
    (event) => {
      const root = document.getElementById("passages");
      if (!root) return;

      const target = event.target?.closest?.("a, button, .link-internal");
      if (!target || !root.contains(target)) return;

      const dest =
        target.getAttribute("data-passage") ||
        target.getAttribute("data-setter") ||
        "Executes Code/Macro";

      debugLog("%c[SC Debugger - Link Clicked]", "color: #ffcc88; font-weight: bold;", {
        text: (target.textContent || "").trim(),
        destination: dest,
        element: target,
      });
    },
    true,
  );
}

const modalNavBoundRoots = new WeakSet();
export function wireModalLinkNavigation(root = document) {
  if (root && modalNavBoundRoots.has(root)) return;
  if (root) modalNavBoundRoots.add(root);

  root.addEventListener("click", (event) => {
    const modal =
      root.querySelector?.("#sc-debugger-modal") || document.getElementById("sc-debugger-modal");
    if (!modal) return;

    const row = event.target?.closest?.(".sc-debugger-link-clickable");
    if (!row || !modal.contains(row)) return;

    event.preventDefault();

    const action = row.getAttribute("data-sc-action") || "navigate";
    if (action === "dom-click") {
      const domId = row.getAttribute("data-sc-dom-id");
      if (domId) {
        const selectorId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(domId) : domId;
        const liveElement = document.querySelector(
          `#passages [data-sc-debugger-link-id="${selectorId}"]`,
        );

        if (liveElement && typeof liveElement.click === "function") {
          liveElement.click();
          return;
        }
      }
    }

    const destination = row.getAttribute("data-sc-destination");
    if (!destination) return;

    const engine =
      (typeof Engine !== "undefined" && Engine) ||
      (typeof SugarCube !== "undefined" && SugarCube.Engine) ||
      null;

    if (engine && typeof engine.play === "function") {
      engine.play(destination);
    } else {
      debugWarn("SugarCube Engine not found; cannot navigate to:", destination);
    }
  });
}

export function makeToggleButtonDraggable(btnEl, storageKey = "sugarcubeDebuggerBtnPos") {
  if (!btnEl) return;

  const applyPosition = (left, top) => {
    const maxLeft = Math.max(0, window.innerWidth - btnEl.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - btnEl.offsetHeight);

    const clampedLeft = Math.min(Math.max(0, left), maxLeft);
    const clampedTop = Math.min(Math.max(0, top), maxTop);

    btnEl.style.left = `${clampedLeft}px`;
    btnEl.style.top = `${clampedTop}px`;
    btnEl.style.right = "auto";
    btnEl.style.bottom = "auto";

    try {
      localStorage.setItem(storageKey, JSON.stringify({ left: clampedLeft, top: clampedTop }));
    } catch {
      // Ignore storage errors.
    }
  };

  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.left === "number" && typeof parsed?.top === "number") {
        applyPosition(parsed.left, parsed.top);
      }
    }
  } catch {
    // Ignore storage errors.
  }

  let isDragging = false;
  let startLeft = 0;
  let startTop = 0;
  let startX = 0;
  let startY = 0;
  let moved = false;
  let pressedButton = null;
  let activePointerId = null;

  const onPointerMove = (event) => {
    if (!isDragging || event.pointerId !== activePointerId) return;

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      moved = true;
    }

    if (moved) {
      applyPosition(startLeft + dx, startTop + dy);
    }
  };

  const detachDragListeners = () => {
    window.removeEventListener("pointermove", onPointerMove, true);
    window.removeEventListener("pointerup", onPointerEnd, true);
    window.removeEventListener("pointercancel", onPointerEnd, true);
  };

  const endDrag = () => {
    if (!isDragging) return;

    isDragging = false;
    btnEl.classList.remove("sc-debugger-dragging");

    if (moved && pressedButton) {
      const targetButton = pressedButton;
      targetButton._scJustDragged = true;
      window.setTimeout(() => {
        targetButton._scJustDragged = false;
      }, 120);
    }

    moved = false;
    pressedButton = null;
    activePointerId = null;
    detachDragListeners();
  };

  const onPointerEnd = (event) => {
    if (event.pointerId !== activePointerId) return;
    endDrag();
  };

  const ensureLeftTop = () => {
    const left = parseFloat(btnEl.style.left);
    const top = parseFloat(btnEl.style.top);

    if (!Number.isFinite(left) || !Number.isFinite(top)) {
      const rect = btnEl.getBoundingClientRect();
      applyPosition(rect.left, rect.top);
      return { left: rect.left, top: rect.top };
    }

    return { left, top };
  };

  btnEl.addEventListener("pointerdown", (event) => {
    if (event.button != null && event.button !== 0) return;

    const eventTarget = event.target;
    const targetElement =
      eventTarget instanceof Element ? eventTarget : eventTarget?.parentElement || null;

    pressedButton = targetElement?.closest?.("button") || null;
    isDragging = true;
    moved = false;
    activePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;

    const pos = ensureLeftTop();
    startLeft = pos.left;
    startTop = pos.top;

    btnEl.classList.add("sc-debugger-dragging");

    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerEnd, true);
    window.addEventListener("pointercancel", onPointerEnd, true);
  });

  window.addEventListener("resize", () => {
    const rect = btnEl.getBoundingClientRect();
    applyPosition(rect.left, rect.top);
  });
}
