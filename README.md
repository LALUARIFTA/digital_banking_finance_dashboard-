# Velora — Digital Banking Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

Velora is a responsive, frontend-only finance dashboard template. Explore an account overview, charts, transaction history, cards, bills, recipients, and settings without signing in.

[Open the live demo](https://laluarifta.github.io/digital_banking_finance_dashboard-/)

![Velora dashboard preview showing the balance, earnings chart, payment list, transfer form, and credit card](docs/images/dashboard-preview.png)

> **Demo only.** Balances, cards, and transfers are illustrative. The template does not connect to a bank or move money. Demo changes are saved in your browser. Do not enter real financial or personal information.

## Run locally

Requirements: Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To build and preview the production site:

```sh
npm run build
npm run preview
```

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Dashboard shell and navigation |
| `src/app.js` | Dashboard views, charts, and interactions |
| `src/data/demo-data.js` | Initial balances, transactions, cards, and other sample data |
| `src/styles/dashboard.css` | Tailwind entry point and custom styles |
| `public/avatars/` | Local avatar images for the sample data |
| `docs/images/` | README preview |
| `.github/workflows/pages.yml` | GitHub Pages build and deployment |

Built with vanilla JavaScript, Vite, Tailwind CSS, Chart.js, and Lucide. No backend, API key, or environment variables are required.

## Customize and publish

1. On GitHub, select **Use this template** to create your own copy.
2. Edit `src/data/demo-data.js` for the sample data, and `src/styles/dashboard.css` or `tailwind.config.cjs` for the theme. If your browser still shows old data, use the dashboard’s reset option to reload the defaults.
3. In the new repository, set **Settings → Pages → Source** to **GitHub Actions**. Push to `main` or run the **Deploy to GitHub Pages** workflow manually.
4. Update the README demo link for your repository. You can also publish `dist/` to any static host.
