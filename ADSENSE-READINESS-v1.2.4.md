# AdSense readiness checklist — WordToPDF v1.2.4

## Current source status
- Publisher verification meta tag is present: `ca-pub-9682768266403432`.
- `ads.txt` contains `google.com, pub-9682768266403432, DIRECT, f08c47fec0942fa0`.
- `assets/js/monetization-config.js` intentionally keeps `enabled: false`.
- No active `adsbygoogle.js` tag or AdSense ad units are enabled in this release.
- The site's first-party preference panel is not a Google-certified CMP and does not implement IAB TCF.

## Required account-side steps
1. Sign in to the AdSense account that owns publisher ID `pub-9682768266403432`.
2. Open **Sites** and check `wordtopdf.fun` status: Ready, Getting ready, Requires review, or Needs attention. Do not infer approval from the meta tag.
3. Open the ads.txt status. Visit `https://wordtopdf.fun/ads.txt` after deployment and confirm the exact publisher record is served as plain text. In AdSense, use **Check for updates** if the status has not refreshed after a few days.
4. Open **Privacy & messaging**. Configure the appropriate European regulations message and US state privacy messages for the traffic and jurisdictions relevant to the site.
5. For personalized ads to users in the EEA, UK or Switzerland, use a Google-certified CMP integrated with the IAB Transparency and Consent Framework. Google's own Privacy & messaging CMP is an available route; follow the current account UI and current Google documentation.
6. Verify that the CMP message appears in a clean browser session, that consent can be changed later, and that tags respect the visitor's choice.
7. Only after site approval and consent configuration, generate the AdSense code and add it through the intended deployment workflow. Do not manually invent an ad-client or slot ID.
8. Place ads away from calculator controls, file upload buttons, navigation and download actions. Label ads clearly and avoid accidental-click layouts.
9. Update the Privacy Policy and Terms to match the actual vendors, consent mechanisms and ad formats before enabling ads.
10. After activation, test the live site and review AdSense Policy Center for warnings.

## Official Google references
- Certified CMP requirements: https://support.google.com/adsense/answer/13554116
- Connect and review a site: https://support.google.com/adsense/answer/7584263
- ads.txt setup: https://support.google.com/adsense/answer/12171612
- Site status: https://support.google.com/adsense/answer/12170222

## Do not do these things
- Do not set `enabled: true` before the account and CMP steps are complete.
- Do not assume `ads.txt` in the ZIP proves the live file is accessible or authorized.
- Do not claim the site is approved based on a source-code check.
- Do not add made-up CMP IDs, consent strings, ad unit IDs or business identity details.
