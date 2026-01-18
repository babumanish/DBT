# Mushroom Sales App (Local)

Simple local web app to record mushroom sales and view quick analytics. Mobile-friendly UI. Uses SQLite database stored in `data/sales.db`.

## Requirements
- Node.js (14+ recommended)
- npm

## Install
1. cd mushroom-app
2. npm install
3. npm run init-db
4. npm start

The server listens on port 3000 by default. Open http://localhost:3000 in your browser.

To access from your phone on the same network, find your PC IP (Windows: `ipconfig`) and open `http://<PC_IP>:3000` in the phone browser.

## Features
- Mobile-first dashboard (set today's market rate, see today's sales, monthly revenue and net profit)
- Sales record: add sales quickly, list and export CSV
- Expenses tracking and Customers directory
- Simple local storage (data stored in `data/store.json`) and easy export

## Next steps / options
- Add authentication (not included by default)
- Package as Windows service or standalone .exe using tools like `pkg` or `nssm`
- Add offline support or electron wrapper for desktop use

## Troubleshooting
- If you get DB errors, delete `data/sales.db` and re-run `npm run init-db`
