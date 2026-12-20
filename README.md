# Materials

[Open Materials](https://chongwugene.github.io/materials/) on a phone or computer. Tap the job name to add a client and business details. Scan one receipt at a time in even light, upload an image or PDF, paste order text, or use manual entry.

Review every field before saving. OCR can miss items and misread prices. Enter actual tax and fees. For partial receipts, remove unused items, adjust amounts and clear both optional receipt checks. Negative quantities record returns. Edit saved purchases under Purchases. Materials groups matching manufacturer and part numbers or supplier-specific SKUs at the same unit and rate.

Use PDF to preview and download a customer cost breakdown. Check the report before sharing. The standard PDF font supports Western European text.

## Data

Recognition and reporting run on-device. The app stores job details in browser local storage and does not archive receipt images. Other sites on the same origin share that storage. Use a trusted device and export backups under Jobs before clearing browser data. Import adds copies, including from the original Mac app’s jobs.json. No automatic device sync.

## Development

Use Node 24 and npm ci, npm test, npm run build, then npx vite preview. The build copies the English recognition model into dist. Pushes to main run tests and publish the production build to GitHub Pages.
