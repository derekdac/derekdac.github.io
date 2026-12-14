# derekchristensen.com

Personal website and blog of Derek Christensen, built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

## Site Structure

* `_config.yml` — Site metadata, front matter `defaults`, `_books` collection, SCSS settings, `kramdown` (`auto_ids` + Rouge), plugins (`jekyll-paginate`, `jekyll-sitemap`, `jekyll-redirect-from`), optional zero-cookie analytics (`cloudflare_token` / `goatcounter_code`), and `/contact/` form backend (`contact.formspree_id` or `contact.web3forms_key`).
* `search.json` + `search.html` + `assets/js/search.js` — Native Jekyll JSON search index powering both `/search/` and the global `Cmd/Ctrl + K` search modal.
* `contact.html` — Static contact form at `/contact/` with honeypot spam protection; paste a Formspree ID or Web3Forms access key into `_config.yml` to deliver submissions to your email.
* `_data/` — Structured YAML for `categories.yml`, `navigation.yml`, and `social.yml`.
* `_sass/` — Modular SCSS partials (`_tokens.scss`, `_base.scss`, `_layout.scss`, `_components.scss`, `_prose.scss`) compiled via `assets/css/style.scss`.
* `_posts/` — Blog posts (`layout: post` and `author` are set automatically by `_config.yml` defaults).
* `_books/` — Curated Bookshelf collection rendered at `/books/`.
* `_drafts/` — Work-in-progress posts (ignored in production; previewed with `--drafts`).
* `.github/workflows/pages.yml` — GitHub Actions workflow that builds with Jekyll 4, verifies internal links on PRs, and deploys to GitHub Pages.

## Adding a new post

Copy `_drafts/template-post.md` into `_posts/YYYY-MM-DD-your-slug.md` (or write in `_drafts/` first):

```yaml
---
title: "Your Post Title"
date: 2026-12-14 12:00:00 +0000
categories:
  - books
tags:
  - ideas
description: "Short summary used for previews and SEO."
---

Your Markdown content here.
```

## Local preview

```bash
bundle install
bundle exec jekyll serve --drafts
```
