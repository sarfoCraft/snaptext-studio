# WordToPDF Blog + v1.2.4 Integrated Patch

This patch is based on the owner-uploaded `snaptext-studio-main_2.zip` source and includes the corrected v1.2.4 release changes plus the 200-keyword blog integration.

## What is included
- Corrected v1.2.4 release files and the two GitHub Actions workflows.
- `/blog/` hub with 200 new keyword articles and 69 existing guides.
- 200 article pages under `/blog/<slug>/`.
- 200 custom WebP hero images and descriptive alt text.
- SEO metadata, structured data, FAQs, internal links and copy-ready AI website prompts.
- Blog publishing workflow, builder script, sitemap and RSS updates.
- Keyword plan workbook is provided separately.

## Safe GitHub upload
1. Back up the repository.
2. Work only on `fix/v1.2.4-production-seo`, not `main`.
3. Extract each patch batch and upload its contents to the repository root, preserving paths.
4. Commit each batch to the feature branch.
5. Upload the infrastructure batch last so the blog hub and sitemap are added after the article batches.
6. Run GitHub Actions and review the pull request. Do not merge until checks pass.

Existing `/articles/` URLs are preserved and shown in the new `/blog/` hub. They are not redirected, so existing links and canonicals remain stable.

## Future article publishing
Add an article HTML page at `blog/<slug>/index.html`, its metadata JSON at `blog/content/<slug>.json`, and a unique image under `assets/blog/`. After the change is merged into `main`, `WordToPDF Blog Publisher` rebuilds the blog listing, `posts.json`, sitemap and RSS feed. See `BLOG-PUBLISHING-GUIDE.md`.

## Safety / SEO notes
No explicit sexual/adult keyword was found in the 200-row export. Health-sensitive and copyright-sensitive topics are handled with safety restrictions and lawful-access guidance. The export does not include PAA question-frequency data; FAQ frequency values are not fabricated.
