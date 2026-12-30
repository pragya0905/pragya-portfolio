#!/usr/bin/env bash
# Builds and publishes the chatbot explainer site (demo-site/), which is
# separate from the portfolio. Pass --build-only to assemble dist-demo/
# without uploading.
set -euo pipefail
cd "$(dirname "$0")/.."

BUCKET="s3://pj-chatbot-demo-site-593110023904"
DIST_ID="E2PBLULB6ULSV4"

rm -rf dist-demo
cp -R demo-site dist-demo
# Ship the portfolio's real word rules rather than a second copy of them.
cp src/data/chatbotFaq.js dist-demo/chatbotFaq.js
cp src/lib/visit.js dist-demo/visit.js
node scripts/prerender-demo.mjs dist-demo

if [[ "${1:-}" == "--build-only" ]]; then exit 0; fi

aws s3 sync dist-demo/fonts/ "$BUCKET/fonts/" --delete --cache-control "public,max-age=31536000,immutable"
aws s3 sync dist-demo/ "$BUCKET/" --delete --exclude "fonts/*" --exclude ".DS_Store" --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths '/*'
