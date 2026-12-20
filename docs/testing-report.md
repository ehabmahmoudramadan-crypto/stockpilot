# StockPilot — level 1 testing report

Date: 20 December 2026. Build: `site.tar.gz` at commit `b3bede6` (live at https://ehabmahmoudramadan-crypto.github.io/stockpilot/).
Method: every action below was performed on the deployed build in a real browser, signed in as `demo@stockpilot.app` (owner). Each write was then read back from the database with a separate authenticated API call, not from the interface.

## 1. What was exercised

| Area | Action taken | Result on screen | Read back from the database |
| --- | --- | --- | --- |
| Auth | Opened `/login`, clicked "Explore the live demo workspace" | Landed on the dashboard as Omar Fathy, owner, Northwind Coffee | Session user `demo@stockpilot.app`, `sp_profiles.role = owner` |
| Wrong account | Loaded the app with a session from another product on the same domain | "This account has no StockPilot workspace" screen with a sign-out action, no data leak | No `sp_profiles` row for that user, so RLS returned nothing |
| Dashboard | Loaded `/` | EGP 527,789 at cost, 3,849 units, 28 products, 3 locations, charts drawn from the ledger | 28 `sp_products`, 34 `sp_variants`, 102 `sp_stock` rows, 306 `sp_movements` |
| Products list | Typed `TST` in search | 1 product, 1 variant, others hidden | — |
| Products list | Clicked "Low stock" filter, sorted by lowest stock | Only items at or below reorder point | — |
| Create product | New product dialog: name, SKU, barcode, category, supplier, cost 250, price 420, reorder 6/12 | Row appeared in the list | `sp_products` row TST-CBK-01 with those exact values, `sp_variants` Default row created |
| Product detail | Opened the new product | 0 pcs, empty history | — |
| Stock in | Dialog: 20 units, Main store, "Purchase order received", reference PO-1004 | On hand 20 pcs, EGP 5,000 at cost, ledger row visible | `sp_stock.quantity = 20`, `sp_movements` row qty 20, balance 20, reference PO-1004 |
| Global search | ⌘K, typed barcode `6990000000011` | 1 match, 20 on hand, opens the product | — |
| Alerts | Loaded `/alerts` | 8 items grouped by supplier with suggested quantities and line values | 8 variants at or below their reorder point |
| Create PO from alerts | "Suggest order" for Cairo Brew Supply, then "Create draft order" | Toast, dialog closed, PO listed | `sp_purchase_orders` PO-1004, status draft, total 28,820 = sum of the 5 lines; 5 `sp_po_lines` |
| Send PO | "Mark sent" on PO-1004 | Status badge changed | `status = sent` |
| Receive PO | "Receive" → Main store → "Receive into stock" | Status "Received", toast | 5 `sp_movements` rows reason `purchase_order`, reference PO-1004, balances updated; `received_at` set; `sp_audit` row `po.received` |
| Stocktake | Started a count at Main store, counted 3 lines (118 / 63 / 51) | 3 of 34 counted, 2 differences | `sp_stocktakes` completed; 2 adjustments: `stocktake_lost` 2 (balance 122) and `stocktake_found` 2 (balance 51) |
| Suppliers | Created "Nile Delta Imports", contact, 9 day lead time | Card appeared with 9 day lead time | `sp_suppliers` row with `lead_time_days = 9` |
| Locations | Created "Alexandria kiosk" / ALX-01 | Card appeared | `sp_locations` row code ALX-01 |
| Team | Changed Nour Hassan from viewer to staff | Select updated, role badge changed | `sp_profiles.role = staff` for that account |
| Settings | Changed industry text and low stock buffer 0 → 1, saved | Toast, values persisted after reload | `sp_organisations.industry`, `low_stock_buffer = 1` |
| Reports | Switched through Movement, Value, Reorder, Dead stock | Charts and tables render; CSV export writes a file | Figures derived from `sp_movements` and `sp_stock` |
| Notifications | Opened the bell | 4 open: 3 low stock lines + PO-1002 awaiting delivery | — |
| Pricing / pilot | Loaded `/pricing/` and `/pilot/` | 3 plans, FAQ, 4-step pilot timeline | — |

## 2. Bugs found on the live build and fixed

1. **Session leak between products on the same domain.** All products in this family are served from `ehabmahmoudramadan-crypto.github.io`, and `localStorage` is shared across that origin. A visitor signed into another product arrived in StockPilot "signed in" as a user with no StockPilot profile and saw an empty workspace. Fixed with a product-specific Supabase `storageKey` (`stockpilot-auth`) plus an explicit "this account has no StockPilot workspace" screen with a sign-out action.
2. **Purchase order receiving failed with `invalid input syntax for type uuid: ""`.** The receiving location was read from state before locations had loaded, so the dialog submitted an empty id. Fixed by choosing a default location once locations arrive; the same fix was applied to the stocktake dialog, which had the identical bug.

## 3. Tenant isolation

Proven with API calls using two real sessions, not by reading the interface:

- Owner session (`demo@stockpilot.app`): 28 products, 306 movements, 5 suppliers.
- Second tenant (`rival-stock@example.com`, its own organisation and product `RIV-SECRET-001`): sees exactly 1 product; a request for the demo SKU `COF-YIR-1K` returns `[]`.
- 29 row-level security policies are active across the `sp_` tables; every policy keys on `org_id = sp_current_org()`, which resolves from the signed-in profile.

## 4. Known limits

- A stocktake records the expected quantity when it starts. If stock moves while the count is open, completing it posts an adjustment against the live balance, which can leave a small residual. The ledger records exactly what was posted.
- "Mark sent" on a purchase order changes status; it does not email the supplier. Sending the order to a supplier by email is not built.
- Team members are created by signing up, not by an in-app invite. The team page manages roles for accounts that exist.
