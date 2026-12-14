# derekchristensen.com

Personal website and blog of Derek Christensen, built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

## Adding a new post

Create a Markdown file in `_posts/` named `YYYY-MM-DD-your-post-slug.md`:

```yaml
---
layout: post
title: "Your Post Title"
date: 2026-12-14 12:00:00 +0000
categories:
  - books
description: "Short summary used for previews and SEO."
image: /assets/images/posts/your-image.jpg
thumb: /assets/images/thumbs/your-image.jpg
image_alt: "Descriptive alt text"
---

Your post content here.
```

## Local preview

```bash
jekyll serve
```
