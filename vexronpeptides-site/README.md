# Vexron Peptides website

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
- Only the first workbook sheet is used: peptides, blends, research compounds (AICAR, Melatonin, NAD+, 5-Amino-1MQ, Hyaluronic Acid, Lipo-C with B12, Cerebrolysin) and reconstitution waters. The oil (油剂) and tablet (片剂) sheets, which are anabolic steroids, SARMs, prescription drugs and DNP, are not published. Prescription or controlled items in the first sheet (HCG, HMG, EPO, Insulin, Botulinum toxin, Alprostadil, HGH/Somatropin, Dermorphin) are also not published.
- Retail prices come from the workbook column 'Retail Price($) <10kits' (USD per kit of 10 vials, orders under 10 kits) and are stored per specification as `price` in `source-materials/site-data.json`. Prices are matched by product row, not SKU alone, because TRI2 appears on two products with different prices.
- Medical efficacy copy and unsupported platform payment claims are not imported.
- Shipping screenshots contain partial shipment identifiers and are not published as testimonials. No creator testimonials or certifications were fabricated.
- Supplied COAs name Mai-peptides as client. The site retains this attribution. Report links are exact filename-SKU matches, not verification of Vexron Peptides inventory or the offered batch. Unmatched report SKUs remain in the library only.

## What works

Search/filter/sort products; static product URLs; specification selector; browser-local enquiry shortlist; original report search/open; research quote and distributor enquiry forms; direct enquiry email delivery; responsive navigation; accessible focus states.

## Contact and launch configuration

Business enquiries go to info@vexronpeptides.com. WhatsApp: +852 5438 8042 (`contact.whatsapp` in `source-materials/site-data.json`). It appears in the top bar, a floating chat button, CTA banners, footer, product pages, enquiry/partner forms and the privacy page. Clearing that value removes every WhatsApp link. The enquiry and partnership forms POST to the Cloudflare Worker configured in brand.json. The service sends email to info@vexronpeptides.com with the customer address as Reply-To. Success is shown only after the email service accepts the message; failed submissions keep the form contents. No CRM is connected.

This is an owner-private review deployment, with `noindex` and disallow-all robots. Before a public launch: confirm the legal sales scope and product eligibility for each market, report-to-batch relationships, rights to supplied footage, official contact information and appropriate privacy/sales terms. The enquiry email backend is deployed separately from the static site.

## Architecture

Dependency-free static generation and native browser JavaScript, chosen for the requested five presentation/catalogue page types. Source data, templates and client interactions are separated. It can be migrated into a CMS-backed framework without changing the content model. Deployment metadata lives in `.openai/hosting.json`.

本地预览默认使用 4173；端口占用时自动尝试后续端口，以终端输出的 Local 地址为准。可通过 `PORT=4200 npm run dev` 指定起始端口。

## Sales policy (research use only)

`source-materials/sales-policy.json` holds the Terms of Sale date, the restricted destinations, the accepted organisation types and the free-email domains that trigger extra verification. The site build and the enquiry Worker both read it, so a change there updates the Terms page (`/terms/`), the country list and the server-side checks together. Redeploy the Worker after changing it.

- The quote form asks for name, work email, organisation, shipping country and research requirements (quantity optional) plus privacy consent, and hides restricted destinations. The partnership form also requires the company website and Terms of Sale acceptance. The Worker enforces the same rules and rejects restricted destinations.
- Each enquiry email lists verification flags (currently: free email domain) for manual checking of the organisation before a quotation.
- `legalReviewed` is `false`: the Terms text and the restricted-destination list (currently U.S.-embargoed Cuba, Iran, North Korea, Syria and the Crimea/Donetsk/Luhansk regions) are a starting point and must be reviewed by a U.S. lawyer.

- Creator/influencer collaboration and referral codes (`?ref=`) were removed: the partnership page is for research-sector distributors only, and the site no longer stores or sends referral codes.

- Product images: `python3 scripts/make_vials.py` (needs Pillow) prints each product's Vexron Peptides label onto the AI-generated blank vial photo `source-materials/vial-base.png` and writes `dist/assets/vials/<slug>.webp`. Run it after adding or renaming products; label box and crop are in `source-materials/vial-base.json`.
