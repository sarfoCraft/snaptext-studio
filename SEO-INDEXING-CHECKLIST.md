# WordToPDF.fun — Search indexing verification

The checked-in source has 298 unique sitemap URLs. All entries resolve to local HTML files, use the canonical `https://wordtopdf.fun/` host, match their page canonical URL, and are not marked `noindex`. The sitemap contains 217 canonical tool pages, 70 articles and 11 other indexable pages. Twelve legacy `/tools/` aliases are intentionally excluded from the sitemap and use `noindex, follow` with canonicals to their replacement pages. The 404 page is also intentionally `noindex`.

`robots.txt` allows public crawling, blocks only `/api/`, explicitly allows OAI-SearchBot and declares `https://wordtopdf.fun/sitemap.xml`. Do not add a site-wide `Disallow: /` or `noindex` directive.

## Google Search Console

1. Open the **Domain property** for `wordtopdf.fun` in Google Search Console. Use the Domain property if DNS verification is available; otherwise confirm the URL-prefix property covers the canonical HTTPS origin.
2. Open **Indexing → Sitemaps** and submit `https://wordtopdf.fun/sitemap.xml`. Confirm the status is **Success** and review the discovered URL count. A successful sitemap fetch does not guarantee that all URLs will be indexed.
3. Open **Indexing → Pages**. Export or record the counts and examples for: Indexed; Discovered – currently not indexed; Crawled – currently not indexed; Duplicate, Google chose different canonical; Alternate page with proper canonical; Page with redirect; Excluded by `noindex`; and Blocked by robots.txt.
4. Treat the 12 legacy `/tools/` aliases and the 404 page as intentional exclusions. They should not be submitted as canonical sitemap URLs.
5. Inspect the homepage, `/tools/`, `/word-to-pdf/`, `/pdf-to-word/`, `/invoice-generator/`, one image tool and one article with URL Inspection. Check **Page fetch**, **Indexing allowed?**, **User-declared canonical** and **Google-selected canonical**.
6. If a canonical page is **Discovered – currently not indexed**, check internal links, crawl demand and content usefulness. If it is **Crawled – currently not indexed**, review originality, usefulness, overlap and whether the page adds a distinct reason to exist. Do not add repetitive copy just to increase word count.
7. If Google selected a different canonical, compare the rendered page, internal links, redirects, sitemap entry and canonical tag. Fix conflicting signals before requesting indexing.
8. After correcting a material issue, use **Test Live URL** and request indexing for a small set of priority pages. Do not repeatedly request indexing for all 298 URLs.

## Important boundary

The repository audit proves technical crawlability and source-level canonical consistency. It cannot reveal Google's actual indexed/not-indexed decisions, crawl dates, impressions or manual actions. Those require the live Search Console property.
