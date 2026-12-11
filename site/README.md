# Aivex site

One static page, no build step: `index.html`, `styles.css`, `script.js` and `assets/`.

## Local preview

```bash
cd site
python -m http.server 5300
```

Then open `http://127.0.0.1:5300/`.

## GitHub Pages

The workflow `.github/workflows/pages.yml` deploys this folder on every push to `main`.

- Settings → Pages → Source: **GitHub Actions**
- URL: `https://aitryhard.github.io/AIVEX/`

## Cloudflare Pages

1. Connect the repository.
2. Framework preset: **None**.
3. Build command: leave empty.
4. Output directory: `site`.

Works the same for **Vercel** (other framework, root `site`) and **Netlify**
(publish directory `site`).

## Custom domain

After connecting a domain, update the absolute URLs in `index.html`:

- `og:url`
- `og:image`

The rest of the site uses relative paths.
