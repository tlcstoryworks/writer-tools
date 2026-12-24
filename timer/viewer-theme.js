(() => {
  "use strict";
  if (!document.body.classList.contains("viewer")) return;
  const SILVER = { bg:"#eceef0", panel:"#ffffff", panelHover:"#e1e4e7", text:"#25282c", muted:"#555c64", accent:"#646b73", accentStrong:"#3f454c", track:"#c9cdd2", font:"\"DM Sans\", system-ui, sans-serif", heading:"\"Libre Baskerville\", Georgia, serif" };
  const GRAPHITE = { bg:"#17191c", panel:"#24272b", panelHover:"#30343a", text:"#f2f3f4", muted:"#c0c4c9", accent:"#c4c9ce", accentStrong:"#eef0f2", track:"#454a50", font:"\"DM Sans\", system-ui, sans-serif", heading:"\"Libre Baskerville\", Georgia, serif" };
  const HIGH_CONTRAST = { bg:"#000000", panel:"#111111", panelHover:"#222222", text:"#ffffff", muted:"#eeeeee", accent:"#ffffff", accentStrong:"#ffffff", track:"#777777", font:"system-ui, sans-serif", heading:"Georgia, serif" };
  let saved = null; try { saved = JSON.parse(localStorage.getItem("tlc-storyworks-theme")); } catch {}
  const requested = new URLSearchParams(location.search).get("theme");
  const legacy = { tlc:"silver", neutral:"silver", light:"silver", "warm-neutral":"silver", "cool-neutral":"silver", "soft-gray":"silver", "ink-paper":"silver", dark:"graphite", monochrome:"graphite" };
  const choice = requested ? (legacy[requested] || requested) : (saved?.preset || "silver");
  const theme = choice === "graphite" ? GRAPHITE : choice === "contrast" ? HIGH_CONTRAST : SILVER;
  const root = document.documentElement;
  Object.entries({"--theme-bg":theme.bg,"--theme-panel":theme.panel,"--theme-panel-hover":theme.panelHover,"--theme-text":theme.text,"--theme-muted":theme.muted,"--theme-accent":theme.accent,"--theme-accent-strong":theme.accentStrong,"--theme-track":theme.track,"--theme-border":"color-mix(in srgb, "+theme.text+" 16%, transparent)","--theme-font-family":theme.font,"--theme-heading-font-family":theme.heading,"--theme-text-scale":"1","--theme-line-height":"1.6"}).forEach(([key,value])=>root.style.setProperty(key,value));
  document.body.dataset.theme=choice;
})();
