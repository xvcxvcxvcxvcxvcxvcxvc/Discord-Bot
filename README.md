# Tracelite

A responsive, dark-themed OSINT workspace for responsible public-source research.

## Research modules

- **Username discovery:** public GitHub profile metadata through the GitHub API.
- **Domain intelligence:** A, AAAA, MX, NS and TXT DNS records through Google DNS-over-HTTPS.
- **IP intelligence:** approximate public network metadata through ipwho.is.
- **Registration data:** public domain and IP registration records through RDAP.
- **Certificate transparency:** publicly logged TLS certificate names through crt.sh.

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

Tracelite is designed for public-source research. It does not bypass access controls, access private accounts, perform credential checks, or attempt to locate a person's home. Public registration and certificate records may contain historical or redacted data. Results may be incomplete and should be verified with original sources. Respect applicable laws and service terms.
