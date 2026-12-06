# admin-crud-template

**Live demo:** https://ryadlagdim.github.io/admin-crud-template/

Admin panel starter: searchable, sortable, paginated records table with validated create, edit and delete, summary cards and CSV export.

Style: Ledgerline (slate sidebar, orange accent). Click **Use this template** on GitHub to start a new project from it.

![Desktop](screenshots/desktop.png)

<img src="screenshots/mobile.png" alt="Mobile view" width="260">

## What you get

- Plain HTML, CSS and JavaScript. No build step, no dependencies.
- Full CRUD on a validated store (`store.js`) and a reusable table and form builder (`crud.js`).
- Responsive from 375px phones to wide desktops, keyboard accessible, respects reduced motion.
- Tested with Node: `npm test` checks validation, CRUD, persistence, corrupt or tampered saved data, full or blocked storage and item limits.

## How to reuse it

1. Click **Use this template** and clone your copy.
2. Edit the field definitions (`schema`) in `app.js` and the sample data. Fields support text, textarea, number, email, url and select, with required, min, max and length rules.
3. Change colors and fonts in `styles.css` (variables at the top).
4. Run `npm test`, open `index.html` (or serve the folder), then enable GitHub Pages from the main branch root.

## Security: what this template does and does not do

What it does:

- Everything user-provided is rendered with `textContent`, never `innerHTML`, so stored text cannot run as script.
- All input is validated and cleaned on the way in and again when it is loaded from storage. Links must be http or https.
- A Content-Security-Policy meta tag blocks inline scripts, inline styles and all network requests.
- No secrets, keys or tracking.

What it cannot do:

- **There is no login.** This is a client-side template: data lives in the visitor's own browser (localStorage), so anyone can open the admin or edit view and change their own copy. That is fine for a demo or prototype.
- For real data you need a backend that handles authentication, authorization, server-side validation and a database. Keep the `store.js` interface and swap its storage calls for your API.
- A meta CSP is weaker than a CSP sent as an HTTP header. Set the header when you host it somewhere that allows it.

## License

MIT
