(function () {
  'use strict';
  var config = window.WordToPDFMonetizationConfig || {};
  var enabled = config.enabled === true;
  var loaded = new WeakMap();
  var activeScripts = new Set();

  function consent() { return window.WordToPDFConsent || null; }
  function removeInjectedAdFrames() {
    document.querySelectorAll('.wtd-ad-placement iframe').forEach(function (frame) { frame.remove(); });
  }
  function unregisterMonetagWorker() {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistrations) return;
    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) {
        var workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
        var isMonetagWorker = workers.some(function (worker) {
          try { var url = new URL(worker.scriptURL, window.location.href); return url.origin === window.location.origin && url.pathname === '/sw.js'; }
          catch (error) { return false; }
        });
        if (!isMonetagWorker) return;
        var unsubscribe = Promise.resolve();
        if (registration.pushManager && registration.pushManager.getSubscription) {
          unsubscribe = registration.pushManager.getSubscription().then(function (subscription) {
            return subscription ? subscription.unsubscribe() : undefined;
          }).catch(function () {});
        }
        unsubscribe.then(function () { return registration.unregister(); }).catch(function () {});
      });
    }).catch(function () {});
  }
  function restorePlaceholder(placeholder, script) {
    if (script && script.parentNode) script.remove();
    if (placeholder && placeholder.isConnected) {
      loaded.delete(placeholder);
      placeholder.removeAttribute('data-wtd-loaded');
    }
  }
  function unloadOptionalTags() {
    activeScripts.forEach(function (record) { restorePlaceholder(record.placeholder, record.script); });
    activeScripts.clear();
    removeInjectedAdFrames();
    unregisterMonetagWorker();
  }
  function loadPlaceholder(placeholder) {
    if (!placeholder.isConnected || loaded.has(placeholder)) return;
    var src = placeholder.getAttribute('data-monetization-src');
    if (!src) return;
    var script = document.createElement('script');
    script.async = placeholder.getAttribute('data-monetization-async') !== 'false';
    script.referrerPolicy = 'no-referrer';
    if (placeholder.hasAttribute('data-cfasync')) script.setAttribute('data-cfasync', placeholder.getAttribute('data-cfasync'));
    if (placeholder.hasAttribute('data-zone')) script.dataset.zone = placeholder.getAttribute('data-zone');
    script.src = src;
    placeholder.insertAdjacentElement('afterend', script);
    placeholder.setAttribute('data-wtd-loaded', 'true');
    loaded.set(placeholder, script);
    activeScripts.add({ placeholder: placeholder, script: script });
  }
  function applyConsent() {
    var choices = consent();
    var adsAllowed = !!(enabled && choices && choices.adsAllowed());
    var pushAllowed = !!(adsAllowed && config.monetagPush === true && typeof choices.pushAllowed === 'function' && choices.pushAllowed());
    document.documentElement.setAttribute('data-monetization', adsAllowed ? 'on' : 'off');
    document.documentElement.setAttribute('data-push-consent', pushAllowed ? 'on' : 'off');

    if (!adsAllowed) {
      unloadOptionalTags();
      document.querySelectorAll('.wtd-ad-placement').forEach(function (placement) {
        placement.classList.remove('is-ad-loaded');
        var slot = placement.querySelector('.wtd-ad-slot');
        if (slot) slot.hidden = true;
      });
      return;
    }

    if (!pushAllowed) unregisterMonetagWorker();
    document.querySelectorAll('script[data-adsterra-options]').forEach(function (node) {
      try { window.atOptions = JSON.parse(node.textContent || '{}'); }
      catch (error) { node.dataset.adConfigStatus = 'invalid'; }
    });
    document.querySelectorAll('script[data-monetization-src]').forEach(function (placeholder) {
      var format = placeholder.getAttribute('data-monetization-format') || '';
      if (format === 'monetag-in-page-push') return;
      if (format === 'monetag-push') {
        if (pushAllowed) loadPlaceholder(placeholder);
        return;
      }
      loadPlaceholder(placeholder);
    });
  }

  // Never delete ad slots or their provider placeholders. The enabled switch
  // controls execution, while user consent controls optional network requests.
  applyConsent();
  window.addEventListener('wordtopdf:consent-change', applyConsent);
  if (window.MutationObserver && document.documentElement) {
    var revokeGuard = new MutationObserver(function () {
      var choices = consent();
      if (!enabled || !choices || !choices.adsAllowed()) removeInjectedAdFrames();
    });
    revokeGuard.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
