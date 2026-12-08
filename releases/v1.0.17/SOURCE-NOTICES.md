# Bullion Forex v1.0.17

Author: **Aniruddha DuttaChowdhury**. Developer brand: **ADChowdhury**.
Project package identifier: `app.adc.bullionforex`.
Zepp registered application ID: **1130321** (unchanged).

All rates come from one endpoint, the ADChowdhury Bullion Forex rates API
(Supabase edge function `bullion-forex`, shared with the Android app):
`GET https://mbyyesfvbpdttztiopfd.supabase.co/functions/v1/bullion-forex` (no key).
Upstream source fixes are made in that function, not in the watch app.

| Rate | Unit | Original source |
|---|---|---|
| Gold 999 | INR per 10 g | [IBJA](https://www.ibjarates.com/) AM/PM benchmark |
| Silver 999 | INR per 100 g | [IBJA](https://www.ibjarates.com/) |
| Platinum 999 | INR per 10 g | IBJA; when IBJA has no rate, [Gold API](https://gold-api.com/) international spot × USD/INR (date tap shows `EST`) |
| USD, EUR, GBP | INR per unit | [Frankfurter](https://frankfurter.dev/) (ECB daily reference rates) |

IBJA benchmark prices exclude GST and making charges. Original-source terms apply.
Data: Indian Bullion and Jewellers Association, Gold API and Frankfurter; no endorsement implied.

Opening the app reloads only rates over 24 hours old; tapping a rate or the
background always reloads. Each group is validated separately; a missing
group keeps its last saved value. Error codes from the API (E1xx gold, E2xx silver,
E3xx/E31xx platinum, E4xx forex, E5xx database) and the phone side (E901 API
unreachable, E902 invalid API response) appear in the date band, and in place of a
value that has never been loaded.

Tap the clock for on-watch source/author information. Tap the date to cycle the
gold/silver/platinum quote dates with AM/PM (EST for an international platinum
estimate) and the forex quote date.

Identity: Zepp uses a numeric registered app ID; retain 1130321 to upgrade the installed app.
Cache key `rates-api-v1`; v1.0.14–v1.0.16 IBJA gold/silver, platinum and forex values
carry over, and the old keys are removed. Previous release packages are preserved in releases/.

Bundled Zepp sample bridge attribution and existing third-party licence notices remain intact.
