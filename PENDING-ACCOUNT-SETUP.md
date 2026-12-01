# WordToPDF owner-side setup still required, v1.0.6

The source package can be prepared and statically tested here, but these items require access to the relevant accounts or the live deployment.

1. Confirm that `info@wordtopdf.fun` is monitored and that messages can be received and answered.
2. Open the Adsterra publisher dashboard and copy the exact authorised seller record into `ads.txt`. Do not invent an ID.
3. Review active Adsterra campaigns and confirm there are no pop-unders, forced redirects, unsolicited tabs, deceptive click areas or disruptive refresh behaviour.
4. Select and configure a Google-certified CMP with IAB TCF support where required. The site's custom first-party preference panel is not certified.
5. Deploy the v1.0.6 package to the HTTPS preview/production environment and test the real advertising creatives and consent choices.
6. Revisit the site in browsers that previously granted push permission so the legacy worker cleanup can run. Users can also revoke notification permission in browser settings.
7. Verify Search Console, sitemap processing, indexed URLs, traffic and Core Web Vitals. These cannot be confirmed from the ZIP.
8. Complete Google AdSense account setup and apply only when the live site is ready.

The v1.0.6 source disables Monetag browser-push tags. Existing Adsterra banner placements and Hostinger affiliate placements are preserved and remain consent-gated.
