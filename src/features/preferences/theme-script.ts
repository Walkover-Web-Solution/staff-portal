import { STORAGE_KEYS, STORAGE_PREFIX } from "@/constants/storage-keys";
import { DARK_CLASS, DARK_MEDIA_QUERY, THEME } from "@/constants/theme";

/**
 * Runs before the page is painted, so a dark screen never flashes white.
 * It must not import anything: it is sent to the browser as text.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_PREFIX + STORAGE_KEYS.theme,
)}));var d=t==="${THEME.dark}"||(t!=="${THEME.light}"&&matchMedia("${DARK_MEDIA_QUERY}").matches);var r=document.documentElement;r.classList.toggle("${DARK_CLASS}",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
