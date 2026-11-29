(function () {
  'use strict';
  var measurementId = 'G-Y6F5KECSWV';
  var loaded = false;
  function apply() {
    var consent = window.WordToPDFConsent;
    var allowed = !!(consent && consent.analyticsAllowed());
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' });
    }
    if (!allowed || loaded) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { anonymize_ip: true });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    script.referrerPolicy = 'no-referrer';
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
    loaded = true;
  }
  apply();
  window.addEventListener('wordtopdf:consent-change', apply);
})();
