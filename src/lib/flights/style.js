// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// The look of the globe page: "default" (the site's own colours), "modern" (cool blues) or "vintage", the
// printed-globe look made for the Kangaroo Route story. It is kept in the address (?style=vintage), so a reload, "Show on globe" and share
// links keep it, and set as a class on <html>, which tool.css and the globe follow. The page sets the class
// before the first paint (see the tool's +page.svelte).

// Per style, the globe theme for the site's light and dark mode (see THEMES in globe.js).
const STYLES = {
  default: { light: "site", dark: "site-dark" },
  modern: { light: "light", dark: "dark" },
  vintage: { light: "vintage", dark: "vintage-dark" },
};

const root = document.documentElement;
const currentStyle = () => ["modern", "vintage"].find((s) => root.classList.contains(s)) ?? "default";

/** The globe theme for the current style and light/dark mode; exports use the same. */
export const globeTheme = () => STYLES[currentStyle()][root.dataset.theme === "light" ? "light" : "dark"];

/** Calls back when the style or the light/dark mode changes. */
export function onThemeChange(fn) {
  let last = globeTheme();
  new MutationObserver(() => {
    const now = globeTheme();
    if (now !== last) { last = now; fn(); }
  }).observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
}

/** The "Style" menu in the edit panel: applies straight away, without reloading the flights. */
export function setupStyle() {
  const select = document.getElementById("ed-style");
  select.value = currentStyle();
  select.addEventListener("change", () => {
    for (const s of ["modern", "vintage"]) root.classList.toggle(s, select.value === s);
    const url = new URL(location.href);
    if (select.value === "default") url.searchParams.delete("style");
    else url.searchParams.set("style", select.value);
    history.replaceState(history.state, "", url);
  });
}
