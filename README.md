# caremel.in

The Caremel website and the Caremel Life-Readiness Test. Netlify publishes this repository to https://caremel.in on every push to `main`.

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The website (brand page, life quiz, ₹700 offer with the Razorpay button) |
| `test/index.html`, `test/js/paid.js` | The test's sign-up layer: access codes for paid students, school links, required parent phone |
| `test/schools/` | Caremel's school library: 698,189 schools (Grades 6–12) in 728 districts, all states and UTs. Built from the UDISE directory (DataMeet open copy, 2021) with `tools/build_library.py` |
| `paid/` | The thank-you page Razorpay sends buyers to; it opens the test with their access code |
| `_redirects` | Every other test file comes, unchanged, from the original test deploy (caremel-preview, 19 Dec 2026) |
| `old-site/` | The previous site, kept for reference |

The server is a Google Apps Script web app attached to the "Caremel Pilot — Test Data" Google Sheet. Secret keys live in its Script Properties, never in this repository.
