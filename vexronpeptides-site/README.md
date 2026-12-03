# VexronPeptides website

English B2B website with home, searchable catalogue, generated product details, quality document library, partnership page and email enquiry workflow.

## Run

`npm run build` generates HTML from `source-materials/site-data.json` using `scripts/build.mjs`.

`npm run dev` serves the site at http://127.0.0.1:4173.

`npm test` checks page structure, local links, PDF files and SKU/report associations. No external dependencies are required to build or serve.

## Content sources

Google Drive folder: https://drive.google.com/drive/folders/1SJjZkF0KWDBId54uQVlWImdhpyP8Mo_5 (actual folder name: peptides独立站信息).

- Drive business sheet read through connector; business contact updated by the owner to info@vexronpeptides.com.
- Logo retrieved through authenticated Drive download.
- Catalogue, report PDFs and video copied from the matching user-provided Downloads material. Report filenames and byte sizes checked against the Drive folder metadata. Remote XLS streaming was incomplete, so the supplied local XLS of the matching name and size was used.
- Exact Drive report references: `source-materials/drive-coa-index.json`.
- Only the first workbook sheet's peptide-related catalogue is used. Steroid oil/tablet sheets, ancillary non-peptide chemicals, hormones, toxins and reconstitution products are excluded from this initial website.
- Medical efficacy copy, retail prices and unsupported platform payment claims are not imported.
- Shipping screenshots contain partial shipment identifiers and are not published as testimonials. No creator testimonials or certifications were fabricated.
- Supplied COAs name Mai-peptides as client. The site retains this attribution. Report links are exact filename-SKU matches, not verification of VexronPeptides inventory or the offered batch. Unmatched report SKUs remain in the library only.

## What works

Search/filter/sort products; static product URLs; specification selector; browser-local enquiry shortlist; original report search/open; creator/distributor enquiry forms; email draft generation; referral capture (`?ref=creator-code`); responsive navigation; accessible focus states.

## Contact and launch configuration

Business enquiries go to info@vexronpeptides.com. WhatsApp is blank per user instruction. No dummy number or disabled contact button is shown. Email enquiries prepare a mailto draft; no submission is sent or saved to a server. Forms label this explicitly and provide a copyable fallback.

This is an owner-private review deployment, with `noindex` and disallow-all robots. Before a public launch: confirm the legal sales scope and product eligibility for each market, report-to-batch relationships, rights to supplied footage, official contact information and appropriate privacy/sales terms. Configure an actual enquiry backend/CRM separately if desired; this website does not claim that integration exists.

## Architecture

Dependency-free static generation and native browser JavaScript, chosen for the requested five presentation/catalogue page types. Source data, templates and client interactions are separated. It can be migrated into a CMS-backed framework without changing the content model. Deployment metadata lives in `.openai/hosting.json`.
