/*
 * WordToPDF monetization controls.
 * enabled:true permits monetization scripts to load only after the visitor has opted in to advertising.
 * Set enabled:false before an AdSense review to suppress all paid placements.
 * Browser Push requires a separate opt-in and granted browser notification permission; In-Page Push remains disabled.
 * Google Analytics is separate and is not controlled by this switch.
 */
window.WordToPDFMonetizationConfig = {
  enabled: true,
  monetagPush: true,
  monetagInPagePush: false
};
