# ScrapSaathi — Data Sources & Assumptions

**Disclaimer:** *Indicative sample prices for this assignment — not live rates or guaranteed offers.* Recykal does not supply, endorse, or verify these figures.

## Dataset Overview
- **File:** `data/scrap_prices.csv` (single source of truth; downloadable via `/api/prices/download` for Google Sheets)
- **Distinct materials:** 25 (paper: 4, plastic: 6, metal: 10, e-waste: 5)
- **Total rows (grade/condition variants):** 39
- **Alias delimiter:** pipe character (`|`)
- **Primary unit:** `INR/kg` (37 rows); `INR/piece` for intact discarded mobile phones & whole desktop CPU units (2 rows)
- **Access date:** `2026-12-23`
- **Source dates:** Public Indian rate pages generally publish rolling/undated live tables (`Not stated on page`).

## Public Sources Referenced

| Source | URL | Coverage / Notes |
| --- | --- | --- |
| The Kabadiwala | https://www.thekabadiwala.com/scrap-rates | Urban retail/doorstep loose cardboard (₹4–₹10/kg), PET bottles (₹8–₹12/kg), HDPE retail (₹10–₹15/kg) |
| IndiaMART | https://www.indiamart.com | Wholesale baled OCC listings across Gujarat/Delhi/UP (mid-range ₹15–₹18/kg, 5–8% moisture) |
| Scrapzone | https://www.scrapzone.in | Newspaper (₹10–₹15/kg), office white paper (₹10–₹12/kg), books/magazines (₹10–₹14/kg), mixed hard plastic (₹5–₹10/kg), iron (₹20–₹30/kg), SS mixed (₹40–₹50/kg), bare copper (₹600–₹800/kg), PVC-insulated copper wire (₹200–₹300/kg), brass (₹400–₹500/kg), mixed consumer PCB (₹150–₹300/kg) |
| Reuze | https://www.reuze.in | Hyderabad & Bengaluru indicative loose newspaper (₹12/kg point rate, paired with RecycleOne ₹10/kg -> ₹10–₹12/kg band) and intact discarded mobile/tab units (₹50–₹250/piece) |
| RecycleOne | https://www.recycleone.in | Hyderabad & Secunderabad HMS iron (₹28–₹32/kg), mild steel (₹22–₹29/kg), SS 304/316 (₹40–₹65/kg), aluminium UBC cans (₹85–₹95/kg), aluminium 6063 extrusion (₹100–₹120/kg) |
| RecyclingInIndia | https://recyclinginindia.com | Unsorted mixed waste paper (₹6–₹10/kg) |
| Scrapo India Price Index | https://scrapo.com | B2B polymer index point rates (see illustrative rounding notes below) |
| National Recycling | https://www.nationalrecycling.in | Industrial/high-recovery insulated copper cable 50–60% Cu (₹380–₹520/kg) and medium-grade computer/IT PCB (₹200–₹350/kg) |
| Adinath Scrap | https://www.adinathscrap.in | Cross-check for Mumbai retail HDPE/plastic upper end (₹15/kg) |

## Illustrative Band Derivation Method (Point-Price Sources)
Where a public source published a single **point index price** instead of a band, an illustrative rounding band of **±5% rounded to the nearest integer INR** was computed and explicitly disclosed in the CSV `notes` column:

| Row ID | Material | Source Point Rate | Derived Band (±5% rounded) |
| --- | --- | --- | --- |
| `ROW_PET_02` | PET Bottle Bales (Index) | ₹45.45/kg | ₹43–₹48/kg |
| `ROW_HDPE_02` | HDPE Industrial (Index) | ₹68.63/kg | ₹65–₹72/kg |
| `ROW_PP_01` | PP Industrial (Index) | ₹60.29/kg | ₹57–₹63/kg |
| `ROW_LDPE_01` | LDPE Film (Index) | ₹46.37/kg | ₹44–₹49/kg |
| `ROW_PVC_01` | PVC Rigid/Pipe (Index) | ₹37.10/kg | ₹35–₹39/kg |
| `ROW_NP_02` | Loose Newspaper | ₹12/kg (Reuze) / ₹10/kg (RecycleOne) | ₹10–₹12/kg |
| `ROW_TIN_01` | Tin Scrap | ₹18/kg (Reuze) | ₹16–₹20/kg (±10% rounded) |

## Known Limitations
1. Retail doorstep rates (e.g., PET ₹8–₹12/kg) differ dramatically from B2B baled/regrind index rates (PET ₹43–₹48/kg). ScrapSaathi keeps these as separate condition rows so the assistant never conflates them.
2. No automatic city-level adjustment multiplier is applied — geography metadata reflects the source region only.
3. No publication/rate dates were printed on the live rate tables; `accessed_date` records when they were retrieved.
4. E-waste rows include mandatory safety warnings advising authorized CPCB/SPCB recyclers only.

