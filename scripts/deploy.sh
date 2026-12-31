#!/usr/bin/env bash
# Uploads dist/ (already built + pre-compressed by scripts/compress-dist.mjs)
# with per-category Cache-Control and Content-Encoding, then invalidates
# CloudFront. Split into multiple sync calls because aws s3 sync applies
# one set of --cache-control/--content-encoding flags per invocation, and
# these files need three different Cache-Control lifetimes crossed with
# whether they were pre-gzipped.
set -euo pipefail

BUCKET="s3://pragya-kumari-portfolio-91f561f4"
DIST_ID="E1WR599BU3HA0G"

# How long each kind of file is kept. "s-maxage" is for CloudFront's delivery
# locations: they keep a ready copy for a year, so nobody waits for the bucket
# in Sydney, and the invalidation at the end of this script replaces it on
# every deploy. "max-age=0" is for browsers: they ask whether the file changed
# on every visit, so a new page, resume or icon shows straight away.
FRESH="public,max-age=0,s-maxage=31536000,must-revalidate"

# Root-level static files, not content-hashed. Left uncompressed on
# purpose — index.html, robots.txt, sitemap.xml, and the SVGs can all be
# fetched directly by non-browser tools (crawlers, link unfurlers,
# monitoring) that may not declare gzip support, unlike the hashed JS/CSS
# bundles below which are only ever loaded from inside a real browser page.
aws s3 sync dist/ "$BUCKET/" --delete \
  --cache-control "$FRESH" --exclude "assets/*" --exclude "index.html" --exclude "*.webp"

# The photo rarely changes, so browsers may keep it for a day.
aws s3 sync dist/ "$BUCKET/" --delete \
  --cache-control "public,max-age=86400" --exclude "*" --include "*.webp" --exclude "assets/*"

# Hashed assets — content-addressed filenames, safe to cache forever.
aws s3 sync dist/assets/ "$BUCKET/assets/" --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude "*.js" --exclude "*.css"

aws s3 sync dist/assets/ "$BUCKET/assets/" --delete \
  --cache-control "public,max-age=31536000,immutable" --content-encoding gzip \
  --exclude "*" --include "*.js" --include "*.css"

# Entry point, uploaded last so it never points at assets that aren't there yet.
aws s3 cp dist/index.html "$BUCKET/index.html" --cache-control "$FRESH"

aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths '/*'
