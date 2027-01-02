# Tracelite

A responsive, dark-themed OSINT workspace for responsible public-source research.

## Research modules

- **Username discovery:** public GitHub profile metadata through the GitHub API.
- **Domain intelligence:** A, AAAA, MX, NS and TXT DNS records through Google DNS-over-HTTPS.
- **IP intelligence:** approximate public network metadata through ipwho.is.
- **Registration data:** public domain and IP registration records through RDAP.
- **Certificate transparency:** publicly logged TLS certificate names through crt.sh.\n- **Phone intelligence:** local numbering-plan analysis for international formatting, country and number-type information using libphonenumber-js. It does not identify subscribers or confirm active service.\n- **Public name search:** links to public professional, business, organization and official-source searches. Search results remain on the source provider; Tracelite does not aggregate private-person records.

## Workspace features

- Responsive research dashboard and module navigation.
- Session-only lookup activity feed and counter.
- Export the current session's activity as a local JSON file.
- Paste Maker for composing research notes, exporting plain-text `.txt` files, and saving pastes in browser-local workspace storage.\n- No account or backend required.

## Run locally

Open `index.html` in a modern browser. No build step is required.

## Deployment

The site is static and can be hosted with GitHub Pages. In repository settings, enable Pages and deploy from the `main` branch, root folder.

## Responsible use

Tracelite is designed for public-source research. It does not bypass access controls, access private accounts, perform credential checks, or attempt to locate a person's home. Public registration and certificate records may contain historical or redacted data. Phone analysis is limited to numbering-plan metadata. Public name search is intended for organizations and intentionally published professional information; it does not expose private addresses, relatives, or personal contact dossiers. Results may be incomplete and should be verified with original sources. Respect applicable laws and service terms.
