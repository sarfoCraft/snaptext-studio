# Advertising preservation report, v0.6.1

| Placement/provider | v0.6.0 | v0.6.1 | Change |
|---|---:|---:|---|
| Adsterra in-page placements | 24 | 24 | None removed |
| Adsterra option scripts / keys | 24 | 24 | None changed |
| Monetag Push placeholders | 107 | 107 | None removed |
| Hostinger affiliate placements | 32 | 32 | None removed |
| Hostinger referral URL | 32 | 32 | None changed |

`ads.txt`, `sw.js`, `consent.js`, `monetization-config.js`, and `monetization.js` are byte-identical to v0.6.0.

Only presentation/placement safety was changed: the Hostinger banner is no longer fixed/floating on ultra-wide screens, and in-page ad containers reserve their known dimensions after consent to reduce reflow. Existing VIP consent-gated loading is retained.
