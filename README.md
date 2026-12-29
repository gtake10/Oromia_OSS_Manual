# Oromia OSS Interactive User Manual

A complete Vite + React application with two sidebar categories:

- **Front Services** — citizen-facing service instructions.
- **Back Office** — staff-facing workflow steps identified in the supplied manual data.

## Requirements
- Node.js 18 or newer
- npm

## Run on Windows PowerShell
Open PowerShell in this project folder and run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Production build
```powershell
npm run build
npm run preview
```

## Project structure
```text
Oromia_OSS_Manual_Frontback/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── screenshots/       # Put the source manual screenshots here
└── src/
    ├── App.jsx
    ├── App.css
    ├── main.jsx
    ├── components/
    │   ├── Sidebar.jsx
    │   └── Sidebar.css
    └── data/
        └── ossModules.json
```

## Screenshots
The manual data refers to screenshots by filename. Copy the corresponding original image files into `public/screenshots/` without renaming them. The app remains runnable if screenshots are missing; it displays a helpful placeholder instead.

## Notes
The original `ossModules.json` service content is preserved. Back Office pages are derived from staff-facing steps present in that source data; the current data contains only the documented back-office workflow steps. Add further staff workflows to the JSON to expand this section.
=======
# Oromia_OSS_Manual
Both front and back office user manual documentation.
