# APU University Executive Dashboard

A static dashboard for enrolment, sales, and marketing analytics. Open `index.html` in a browser to use the included demo data, or upload `.xlsx` and `.csv` data files in the dashboard. Uploaded files are processed in the browser and are not sent to a server.

## Deploy with GitHub Pages

The included GitHub Actions workflow deploys the site from the `main` branch whenever changes are pushed, or when the workflow is run manually.

1. Push this repository to GitHub.
2. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
3. Open **Actions** and wait for **Deploy to GitHub Pages** to complete.
4. Open the published URL shown in the workflow run or under **Settings → Pages**.

The dashboard uses Chart.js and SheetJS from public CDNs, so those libraries require an internet connection.

## Deploy with Vercel

The project is also connected to Vercel and deploys automatically when changes are pushed to `main`.

Live site: <https://apu-dashboard.vercel.app/>
