# WordToPDF multilingual SEO implementation plan, v1.0.6

## Current state
- The existing source package is English-language (`lang="en"`).
- No translated page set or reciprocal `hreflang` implementation is included in v1.0.6.
- OCR language choices in the Image to Text tool are product functionality, not translated website content.

## Rollout rule
Do not add `hreflang` links to language versions that do not exist as complete, useful pages. Do not publish machine-translated copies with English tool interfaces and untranslated support text.

## Recommended launch order
1. Spanish (`/es/`) and Portuguese (`/pt/`) for the five proven pages: Word to PDF, PDF to Word, Merge PDF, Images to PDF and Image to Text.
2. French (`/fr/`) and German (`/de/`) after measuring country-level impressions and confirming translation capacity.
3. Arabic (`/ar/`) with right-to-left layout testing.
4. Hindi (`/hi/`) and Urdu (`/ur/`) with native review and OCR sample testing.

## Requirements for each language version
- Translate the actual tool UI, buttons, errors, file limits, instructions, FAQs, title, description, navigation, privacy and terms copy.
- Keep a separate, stable URL for each language.
- Add self-referencing and reciprocal `hreflang` annotations only when both pages are live and equivalent.
- Include only canonical, indexable, translated URLs in the sitemap.
- Provide a visible language switcher and avoid forced IP-based redirects.
- Use native-language review for OCR, technical and legal wording.
- Verify the translated tool interface and downloadable output, not just the translated marketing copy.
