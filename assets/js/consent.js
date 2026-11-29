(function () {
  'use strict';
  var KEY = 'wordtopdf-ad-consent-v1';
  var state = readState();

  function readState() {
    try {
      var value = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { ads: value.ads === 'yes' ? 'yes' : value.ads === 'no' ? 'no' : null, analytics: value.analytics === 'yes' ? 'yes' : value.analytics === 'no' ? 'no' : null, push: value.push === 'yes' ? 'yes' : 'no' };
    } catch (error) { return { ads: null, analytics: null, push: 'no' }; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) {}
  }
  function notify() {
    document.documentElement.setAttribute('data-ad-consent', state.ads || 'unset');
    window.dispatchEvent(new CustomEvent('wordtopdf:consent-change', { detail: {
      adsAllowed: state.ads === 'yes',
      analyticsAllowed: state.analytics === 'yes',
      pushAllowed: state.push === 'yes' && typeof Notification !== 'undefined' && Notification.permission === 'granted'
    }}));
  }
  function button(label, className, handler) {
    var el = document.createElement('button');
    el.type = 'button'; el.textContent = label; el.className = className || '';
    el.addEventListener('click', handler); return el;
  }
  function addStyles() {
    if (document.getElementById('wtd-consent-styles')) return;
    var style = document.createElement('style'); style.id = 'wtd-consent-styles';
    style.textContent = '#wtd-consent-banner,#wtd-consent-panel{position:fixed;z-index:2147483000;left:16px;right:16px;bottom:16px;max-width:760px;margin:auto;background:#fff;color:#172033;border:1px solid #d8dee9;border-radius:14px;box-shadow:0 12px 40px rgba(15,23,42,.22);padding:16px;font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}#wtd-consent-banner p,#wtd-consent-panel p{margin:0 0 12px;color:#475569}#wtd-consent-banner strong,#wtd-consent-panel strong{display:block;margin-bottom:5px;font-size:15px}#wtd-consent-banner .wtd-consent-actions,#wtd-consent-panel .wtd-consent-actions{display:flex;flex-wrap:wrap;gap:8px}#wtd-consent-banner button,#wtd-consent-panel button,#wtd-ad-choices{border:1px solid #cbd5e1;border-radius:9px;padding:9px 12px;font:700 13px system-ui;cursor:pointer;background:#fff;color:#172033}#wtd-consent-banner button.primary,#wtd-consent-panel button.primary{background:#2563eb;color:#fff;border-color:#2563eb}#wtd-consent-panel{max-width:520px}#wtd-ad-choices{position:fixed;z-index:2147482000;right:12px;bottom:12px;padding:7px 10px;font-size:11px;opacity:.92}html:not([data-ad-consent=\"yes\"]) .wtd-hostinger-placement{display:none!important}#wtd-consent-panel[hidden],#wtd-consent-banner[hidden]{display:none}@media(prefers-color-scheme:dark){#wtd-consent-banner,#wtd-consent-panel{background:#172033;color:#f8fafc;border-color:#475569}#wtd-consent-banner p,#wtd-consent-panel p{color:#cbd5e1}#wtd-consent-banner button,#wtd-consent-panel button,#wtd-ad-choices{background:#243047;color:#f8fafc;border-color:#64748b}}';
    document.head.appendChild(style);
  }
  function render() {
    if (!document.body) return;
    addStyles();
    var banner = document.getElementById('wtd-consent-banner');
    if (!banner) {
      banner = document.createElement('section'); banner.id = 'wtd-consent-banner'; banner.setAttribute('role', 'dialog'); banner.setAttribute('aria-label', 'Advertising choices');
      var title = document.createElement('strong'); title.textContent = 'Your advertising choices';
      var copy = document.createElement('p'); copy.textContent = 'WordToPDF uses optional advertising and analytics to support and improve the free tools. Choose your preferences. Browser notifications are a separate choice and are never enabled by this button.';
      var actions = document.createElement('div'); actions.className = 'wtd-consent-actions';
      actions.appendChild(button('Allow optional services', 'primary', function () { state.ads = 'yes'; state.analytics = 'yes'; save(); banner.hidden = true; notify(); }));
      actions.appendChild(button('Reject optional services', '', function () { state.ads = 'no'; state.analytics = 'no'; state.push = 'no'; save(); banner.hidden = true; notify(); }));
      actions.appendChild(button('Settings', '', function () { panel.hidden = false; }));
      banner.append(title, copy, actions); document.body.appendChild(banner);
    }
    var panel = document.getElementById('wtd-consent-panel');
    if (!panel) {
      panel = document.createElement('section'); panel.id = 'wtd-consent-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Manage advertising preferences');
      var title2 = document.createElement('strong'); title2.textContent = 'Manage advertising preferences';
      var copy2 = document.createElement('p'); copy2.textContent = 'Advertising tags are blocked until you allow them. Browser push notifications require a separate action and browser permission.';
      var actions2 = document.createElement('div'); actions2.className = 'wtd-consent-actions';
      actions2.appendChild(button('Allow advertising', 'primary', function () { state.ads = 'yes'; save(); banner.hidden = true; panel.hidden = true; notify(); }));
      actions2.appendChild(button('Reject advertising', '', function () { state.ads = 'no'; state.push = 'no'; save(); banner.hidden = true; panel.hidden = true; notify(); }));
      actions2.appendChild(button('Allow analytics', '', function () { state.analytics = 'yes'; save(); notify(); copy2.textContent = 'Analytics preference saved. Advertising and browser notifications remain separate choices.'; }));
      actions2.appendChild(button('Reject analytics', '', function () { state.analytics = 'no'; save(); notify(); copy2.textContent = 'Analytics preference saved as rejected.'; }));
      actions2.appendChild(button('Enable browser notifications', '', async function () {
        if (!('Notification' in window)) { copy2.textContent = 'This browser does not support notifications.'; return; }
        try {
          var permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
          state.push = permission === 'granted' ? 'yes' : 'no'; save();
          copy2.textContent = permission === 'granted' ? 'Browser notifications are allowed. Advertising consent is still required before the provider tag can load.' : 'Browser notification permission was not granted. You can change it in browser site settings.';
          notify();
        } catch (error) { copy2.textContent = 'The browser could not request notification permission.'; }
      }));
      actions2.appendChild(button('Disable notifications', '', function () { state.push = 'no'; save(); notify(); copy2.textContent = 'WordToPDF will stop requesting browser notifications and unsubscribe/unregister its matching push worker.'; }));
      actions2.appendChild(button('Close', '', function () { panel.hidden = true; }));
      panel.append(title2, copy2, actions2); document.body.appendChild(panel);
    }
    var choices = document.getElementById('wtd-ad-choices');
    if (!choices) { choices = button('Ad choices', '', function () { panel.hidden = false; }); choices.id = 'wtd-ad-choices'; document.body.appendChild(choices); }
    banner.hidden = state.ads !== null;
  }

  window.WordToPDFConsent = Object.freeze({
    adsAllowed: function () { return state.ads === 'yes'; },
    analyticsAllowed: function () { return state.analytics === 'yes'; },
    pushAllowed: function () { return state.push === 'yes' && typeof Notification !== 'undefined' && Notification.permission === 'granted'; },
    openSettings: function () { var panel = document.getElementById('wtd-consent-panel'); if (panel) panel.hidden = false; }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render, { once: true }); else render();
  notify();
})();
