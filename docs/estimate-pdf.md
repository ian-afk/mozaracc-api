# Estimate PDF generation

**View Generated Estimate** fetches the PDF from the authenticated
`GET /api/estimate/:id/pdf` endpoint. The preview and **Download PDF** use the
same response bytes.

The API loads the saved estimate, calculates pricing using
`estimate-pricing.ts`, and falls back to the saved price when pricing data is
incomplete. PDFKit draws the A4 document with the bundled logo and fonts. Nest
copies the assets into `dist` at build time.

## Deployment and verification

Use Node 24 and the standard `npm run build` deployment command. PDF generation
requires no external browser or browser system libraries.

1. Open a saved estimate and select **View Generated Estimate**.
2. Check the plan, price, and service lists, then download the same PDF.
3. Verify that a PDF request without a session returns 401 and that an
   authenticated request for an unknown estimate UUID returns 404.
