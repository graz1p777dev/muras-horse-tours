export const THEME_KEY = "muras-theme";

/** Runs before the first paint, so a visitor who chose the dark theme never sees a white flash. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.dataset.theme="dark"}catch{}`;
