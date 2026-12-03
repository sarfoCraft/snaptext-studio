# GitHub upload instructions, v1.0.10

## Recommended method

Use the full `wordtopdf-v1.0.10-github-ready.zip` if you are extracting locally or using Git.

The archive contains the project files at its root. Extract it and copy the contents into the repository root. Do not add an extra `wordtopdf-v1.0.10-github-ready/` folder inside the repository.

## GitHub browser uploader

The companion `wordtopdf-v1.0.10-github-upload-batches.zip` contains numbered ZIP parts. Each part contains no more than 90 project files. The original relative paths are preserved inside every part.

1. Extract the outer batch archive.
2. Extract `part-01.zip` into your local repository root.
3. Extract `part-02.zip` into the same repository root, choosing merge/replace if prompted.
4. Continue with each numbered part.
5. Upload or commit the merged repository contents. Do not upload the ZIP files themselves as website content.

Files from different parts may belong to the same original folder. That is intentional. Extracting every part into the same repository root reconstructs the original folder structure.

## Folder counts

No directory in the project contains more than 90 immediate files. The `assets` directory contains many files spread across child folders; the numbered batches also keep each upload selection below 90 files.

## Deployment check

After uploading, deploy to a preview first. Check `/robots.txt`, `/sitemap.xml`, `/ads.txt`, the homepage, and several tool pages on desktop and mobile. Adsterra creative delivery still depends on the active publisher zone and available inventory.
