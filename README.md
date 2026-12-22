# blog-kit

Turns a folder of Markdown articles into a fast static blog on GitHub Pages, and publishes each article on its own day. It runs the Myind AI blogs listed at https://myind-ai.github.io.

- **One dependency** ([marked](https://marked.js.org)), no framework, no tracking.
- **Daily and scheduled:** an article goes out when its `date` has come and `checked` is `true`. On a day with nothing new, nothing is published.
- **A bad article stops the build** instead of going out: missing sources, raw HTML, unknown links, a description that is too long.
- **Ready for search:** canonical addresses, sitemap, RSS, `llms.txt`, Article, breadcrumb and FAQ data, share pictures, IndexNow.
- **Checked after publishing:** the workflow opens every public page and fails if one does not load.

## Make a blog

```
my-blog/
  blog.json          name, address, colours, links
  articles/*.md      one file per article
  covers/<slug>.svg and .png   1200 x 630, plus _default.svg
  assets/            font.woff2, icon.jpg, theme.css
```

```yaml
# .github/workflows/publish.yml
on:
  push: { branches: [main] }
  schedule: [{ cron: '17 3 * * *' }]
permissions: { contents: read, pages: write, id-token: write, actions: write }
jobs:
  publish:
    uses: myind-ai/blog-kit/.github/workflows/publish.yml@main
```

In the repository settings, set Pages to deploy from GitHub Actions. [drishan-blog](https://github.com/myind-ai/drishan-blog) is a full example.

## On your computer

```sh
npm ci && npm test
node build.mjs ../my-blog                 # what is public today, in ../my-blog/_site
node build.mjs ../my-blog --date 2027-01-15
node schedule.mjs ../blog-a ../blog-b     # give checked drafts the next free days, one a day in total
node check.mjs https://myind-ai.github.io/drishan-blog/
```

MIT licence.
