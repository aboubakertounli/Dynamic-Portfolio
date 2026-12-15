# Portfolio Template

Adham Al-Rifaie is the original author of this React and Vite portfolio template.

[GitHub](https://github.com/AdhamAl-Rifaie) · [LinkedIn](https://www.linkedin.com/in/adham-elrefai-32a87b217/) · [Instagram](https://www.instagram.com/adhamalrifaie/) · [TikTok](https://www.tiktok.com/@adhamalrifaie)

## Credit the original author

If you use or adapt this template, credit Adham Al-Rifaie and link back to this repository in your README or site footer.

## Run locally

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. Run `npm run build` to generate the static site in `dist/`.

## Customize before publishing

Modify the code and replace the sample content with your own resources and URLs.

- **About Me portrait.** Put your own image in `public/` and set `portrait` in `src/content.js` to its relative path, such as `./my-portrait.webp`. A tightly cropped portrait with a transparent or dark background works well for the dot effect in `src/DotPortrait.jsx`.
- **Identity and contact.** Replace the sample name and description in `index.html`, `src/Artboard.jsx`, `src/main.jsx`, and `src/Dashboard.jsx`. Edit your biography in `src/About.jsx`, links in `src/creatorProfiles.js` and `src/main.jsx`, and email and GitHub in `src/content.js`.
- **Work and documents.** Replace the sample projects, experience, and background in `src/content.js`. Put your own covers, screenshots, papers, certificates, and CV in `public/` and update the corresponding paths. Set `cv` to your own PDF path to show the download button.
- **Services demo.** Update the project keys in `src/Services.jsx` and matching 800 × 450 screenshot coordinates in `src/swarm.js` to fit your own examples.
- **Optional dashboard.** Set `email` in `src/content.js`, then run `npm run admin` to create your own password and `npm start` after building. Open `/dashboard` on the Node server. Keep dashboard data and uploads in a private directory outside the repo. You can set `PORTFOLIO_DATA_DIR` for both commands. The shipped template contains no account or data files.
