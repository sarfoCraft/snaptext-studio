# WordToPDF blog publishing guide

The public blog is a curated collection of PDF conversion and document-workflow guides. Only articles whose `blog/content/<slug>.json` has `"status": "published"` appear in `/blog/`, `/blog/posts.json`, the RSS feed or the blog portion of the XML sitemap. New templates default to `draft`.

## Publish a new article
1. Create `blog/<slug>/index.html` with a self-canonical URL, unique title/description, one descriptive H1, visible article content, relevant internal links and source links.
2. Create `blog/content/<slug>.json` using `_template.json`; set `status` to `published` only after editorial review. Set `url` to `/blog/<slug>/`.
3. Add a relevant 1200x630 image under `assets/blog/` and write accurate alt text that describes the image naturally.
4. Verify factual claims against primary sources. Never invent a source, document, author credential, product specification or publication date.
5. Check that the article satisfies the search intent and is relevant to WordToPDF's PDF/document workflow audience. Do not create a page solely because a keyword contains `filetype:pdf`.
6. Run `python scripts/build_blog.py`, validate the page's JSON-LD and links, and open a pull request. Merge only after review and passing checks.

## Draft and excluded keywords
Set `status` to `draft` for topics that are unrelated, unsupported, duplicate, or awaiting a qualified source review. Draft pages must use `noindex,follow`, must not appear in the blog listing, RSS or sitemap, and should not be linked from published pages. For a duplicate query, use a relevant 301 redirect to the canonical tool or guide instead of creating a competing page.

## Medical, legal, financial, public-record and copyrighted topics
- Do not publish personal medication dosing, reconstitution or treatment instructions. Require qualified medical review for any health content.
- Do not host unauthorized copyrighted books, music, poems, answer keys or exam dumps. Link to lawful publisher/library sources where appropriate.
- For public records, link to the official issuing body and state the record date and status only after verifying the actual source document.
- For financial documents, distinguish an informational export/report from an official bank-issued statement and avoid financial advice.

## SEO and accessibility checklist
- One primary search intent per page; avoid keyword stuffing and near-duplicate pages.
- Use a concise title, accurate description, one H1, meaningful H2/H3 sections and a descriptive canonical.
- Use Article/BlogPosting and BreadcrumbList structured data where accurate; FAQ markup must match visible questions and answers. Do not promise rich results.
- Add contextual internal links to a relevant tool and genuinely related guides. Do not add random sitewide links.
- Use descriptive image alt text, keyboard-accessible controls, readable contrast and responsive layout.
- Use `dateModified` only when the page was materially updated. Do not refresh dates just to appear current.
- The SEMrush export does not contain People Also Ask question-frequency data. Never invent question-volume or frequency figures.

## Automatic blog updates
When a published JSON file, article image or build script changes on `main`, the `WordToPDF Blog Publisher` workflow rebuilds `/blog/`, `/blog/posts.json`, `/sitemap.xml` and `/feed.xml`. Cloudflare Pages must deploy from `main`. The workflow does not write article copy: the HTML page and metadata JSON must both be committed.
