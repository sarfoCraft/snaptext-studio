(function () {
  'use strict';

  var config = window.WordToPDFMonetizationConfig || {};
  var enabled = config.enabled === true;

  document.documentElement.setAttribute('data-monetization', enabled ? 'on' : 'off');

  function removeMonetizationElements() {
    document.querySelectorAll('.wtd-ad-placement, .wtd-hostinger-placement, [data-monetization-src], [data-adsterra-options]')
      .forEach(function (node) { node.remove(); });
  }

  function unregisterMonetagWorker() {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistrations) return;

    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) {
        var workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
        var isMonetagWorker = workers.some(function (worker) {
          try {
            var scriptUrl = new URL(worker.scriptURL, window.location.href);
            return scriptUrl.origin === window.location.origin && scriptUrl.pathname === '/sw.js';
          } catch (error) {
            return false;
          }
        });
        if (!isMonetagWorker) return;

        var unsubscribe = Promise.resolve();
        if (registration.pushManager && registration.pushManager.getSubscription) {
          unsubscribe = registration.pushManager.getSubscription().then(function (subscription) {
            return subscription ? subscription.unsubscribe() : undefined;
          }).catch(function () {});
        }
        unsubscribe.then(function () {
          return registration.unregister();
        }).catch(function () {});
      });
    }).catch(function () {});
  }

  // Unsubscribe and unregister the matching root-level worker when push or all ads are disabled.
  if (!enabled || config.monetagPush !== true) unregisterMonetagWorker();

  if (!enabled) {
    removeMonetizationElements();
    return;
  }

  // Publish the provider options only in the enabled mode.
  document.querySelectorAll('script[data-adsterra-options]').forEach(function (node) {
    try {
      window.atOptions = JSON.parse(node.textContent || '{}');
    } catch (error) {
      node.remove();
    }
  });

  // Load provider scripts only when the central switch is enabled.
  document.querySelectorAll('script[data-monetization-src]').forEach(function (placeholder) {
    var format = placeholder.getAttribute('data-monetization-format');
    if ((format === 'monetag-push' && config.monetagPush !== true) ||
        format === 'monetag-in-page-push') {
      placeholder.remove();
      return;
    }
    var src = placeholder.getAttribute('data-monetization-src');
    if (!src) return;

    var script = document.createElement('script');
    script.src = src;
    script.async = placeholder.getAttribute('data-monetization-async') !== 'false';
    if (placeholder.hasAttribute('data-cfasync')) {
      script.setAttribute('data-cfasync', placeholder.getAttribute('data-cfasync'));
    }
    if (placeholder.hasAttribute('data-zone')) {
      script.dataset.zone = placeholder.getAttribute('data-zone');
    }
    placeholder.replaceWith(script);
  });
})();
