# caremel.in

The Caremel website and the Caremel Life-Readiness Test. Netlify publishes this repository to https://caremel.in on every push to `main`.

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The website (brand page, life quiz, plans: ₹499 test, ₹1,499 test + counselling, ₹299 retake) |
| `js/checkout.js` | The checkout for every plan. `buy()` is one tap: Razorpay opens straight away and asks for the phone and email itself; the server copies them from the payment. Retake and counselling use a short form (they need the student's login email). Preview sites (*.netlify.app) use Razorpay test mode |
| `next/` | For students who took Caremel already: ₹299 retake, ₹1,000 counselling call |
| `test/index.html`, `test/js/paid.js` | The test's sign-up layer: access codes for paid students, school links, required parent phone |
| `test/schools/` | Caremel's school library: 698,189 schools (Grades 6–12) in 728 districts, all states and UTs. Built from the UDISE directory (DataMeet open copy, 2021) with `tools/build_library.py` |
| `paid/` | The thank-you page after a payment: the access code (test plans), retake ready, or counselling booked |
| `_redirects` | Every other test file (question screens, calculator, sketch pad, question banks) comes from the **caremel-test-app** Netlify site. Readable copies are on the laptop in `04 Website and test code / caremel website / test` |
| `old-site/` | The previous site, kept for reference |

The server is a Google Apps Script web app attached to the "Caremel Pilot — Test Data" Google Sheet. Secret keys live in its Script Properties, never in this repository.

## Links to share

- `caremel.in/?buy=test` and `caremel.in/?buy=plus` open the checkout straight away
- `caremel.in/next/?buy=retake` and `caremel.in/next/?buy=counsel` for students who took the test
- Add `&ref=REF-XXXXXX` (or `?ref=` on its own) to pass on a friend's referral code: it is kept for 60 days and applied at checkout
