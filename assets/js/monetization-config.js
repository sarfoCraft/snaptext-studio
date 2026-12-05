/*
 * WordToPDF monetization controls.
 * Advertising tags load only after the visitor opts in to advertising.
 * Monetag Browser Push is an additional, separate opt-in and requires browser notification permission.
 * Monetag In-Page Push remains disabled.
 * Google Analytics is separate and is not controlled by this switch.
 */
window.WordToPDFMonetizationConfig = {
  enabled: false,
  monetagPush: false,
  monetagInPagePush: false
};
