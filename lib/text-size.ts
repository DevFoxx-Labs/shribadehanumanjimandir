/** Storage key, listed in the Cookie Policy (content/legal, "cookies"). Set only when the user changes the size. */
export const TEXT_SIZE_KEY = "rd-text-size";

/**
 * Restores the saved size on <html> before first paint (no layout shift). Rendered once, in the
 * root layout's <head> (server only), never inside a component React renders on the client:
 * React doesn't run client-rendered scripts and warns about them. Allowed by the CSP's
 * 'unsafe-inline'. Plain module (not "use client") so the server layout gets the real string.
 */
export const textSizeBootScript = `try{var s=localStorage.getItem("${TEXT_SIZE_KEY}");if(s==="lg"||s==="xl")document.documentElement.dataset.textSize=s}catch(e){}`;
