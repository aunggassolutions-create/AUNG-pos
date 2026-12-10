# AUNG POS v24-s59 Development Build

## Purpose

Build from the s56 development baseline to add separate Median LPG new-bottle shell inventory and filled-bottle conversion. Production `main` is not changed.

## Median stock model

- Separate products: `Median ဗူးခွံအလွတ်` and `Median Gas ဗူးသစ်`.
- If `Median Gas ဗူးသစ်` already exists in the local product list, setup adopts the existing product ID rather than creating a duplicate. Before changing its current product cost, legacy sale lines without `buyPriceAtSale` are snapshotted at the exact cost the previous code used. This is intended to preserve historic P&L values.
- Default empty-shell cost: 3,500 MMK per bottle.
- Allocated fill cost: 2,500 MMK per bottle.
- Default filled-bottle cost: 6,000 MMK per bottle (shell cost + fill cost).
- Pack purchase prompt defaults to 28 bottles. The count can be changed.
- Empty-shell purchases are inventory asset acquisitions. Paid purchases create a `cf.type='invbuy'` cash outflow; credit purchases remain in the supplier-payable list until settled. Neither is classified as P&L operating expense.
- Inventory cash outflows are included in account balances, cash movement reporting, and Daily Closing, displayed separately from expenses.
- The empty-shell item is excluded from the sale picker. The filled Median item remains sellable and uses its `buyPriceAtSale` snapshot for COGS.
- The shell-price edit action is available on the empty-shell product row. It is allowed only when both Median stock balances are counted and exactly zero, to avoid retroactively revaluing on-hand inventory. It updates the filled-bottle standard cost to shell price + 2,500 MMK.

## Fill conversion

- Both Median product balances must first be counted (including zero balances).
- The action requires an active `ဗူးဖြည့်အိုး (Can-Refill)` cylinder.
- Conversion rate: 1 viss = 7 bottles; gas usage is recorded to six decimal places.
- For a fill quantity N: empty shells decrease by N, filled bottles increase by N, and the active Can-Refill cylinder balance decreases by N/7 viss.
- The conversion is stored as signed `stk.type='adjust'` stock events and a Can-Refill cylinder `adj`/log update in one IndexedDB transaction.
- Filling itself creates no sale, cash movement, or P&L expense. The filled-bottle COGS is recognized on sale using the unit cost (default 6,000 MMK).
- Additional filling is blocked when it would change the standard cost of already-on-hand filled bottles.

## Preserved contracts

- IndexedDB database name remains `aung-gas-pos-dev`.
- IndexedDB schema remains v4. No store, DB version, or migration changes.
- Existing stores remain: `products`, `sales`, `gasEv`, `pays`, `stk`, `cf`, `meta`.
- Development-only service worker cache prefix remains `aung-gas-pos-dev-`; cache name bumped to `aung-gas-pos-dev-v24-s59`.
- Original s56 baseline files are not modified; this build is a separate development copy.

## Checks performed

- Inline JavaScript syntax compile (`node --check` / `vm.Script`): PASS.
- Service worker syntax (`node --check`): PASS.
- ZIP integrity (`unzip -t`): PASS.
- Stock ledger scenario: 28 shells -> 21 shells; 0 -> 7 filled bottles: PASS.
- Can-Refill usage scenario: 7 bottles consume 1 viss: PASS.
- Standard unit cost scenario: 3,500 + 2,500 = 6,000 MMK: PASS.
- Cash flow / expense separation scenario: 28 shells × 3,500 = 98,000 MMK cash outflow; P&L expense remains zero: PASS.
- Seven filled bottles sold at standard cost scenario: COGS = 42,000 MMK: PASS.
- Development DB name and schema/store contract unchanged: PASS.
- Static integration checks for shell sale exclusion, `invbuy`, and stock `adjust` event wiring: PASS.

## Not tested

- Live Android tablet UI interaction.
- Live IndexedDB persistence on the user's actual tablet.
- Actual account balances / Daily Closing on the user's production dataset.
- Cloud sync or simultaneous multi-device edits.
- Bluetooth receipt printer behavior.
- Production deployment. Do not copy this development build to production `main` without separate review and backup.

## Safe test sequence

1. Export a full POS backup before installing or testing this build.
2. Install only in the Development environment; do not overwrite production `main`.
3. In Products, choose `Median စာရင်း စတင်ပြင်ဆင်မည်`. Check that the existing `Median Gas ဗူးသစ်` item is adopted rather than duplicated.
4. Use `ရေတွက်` on both Median items and enter the actual starting quantities. If there are no bottles yet, count both as zero.
5. Test a cash purchase of 28 empty shells at 3,500 MMK each. Verify 98,000 MMK is shown as Inventory cash outflow, not P&L expense.
6. Confirm the Can-Refill balance is sufficient. Fill 7 bottles. Verify shell stock −7, filled stock +7, and Can-Refill −1 viss.
7. Verify the filled-bottle unit cost is 6,000 MMK and test one filled-bottle sale; confirm sale COGS is 6,000 MMK per bottle.
8. Test credit shell purchase and later supplier settlement; the payment should be Inventory cash outflow, not operating expense.
9. Recheck account balance reports and Daily Closing before accepting the build for routine use.

If any number differs, stop testing, export the Development backup, and do not deploy.


## s59 display and legacy-data compatibility adjustment

- Daily Expense view now presents ordinary operating expenses and inventory purchases together in one daily outflow card.
- Inventory purchases are explicitly labeled as cash outflow and not P&L expense.
- The card shows operating-expense subtotal, inventory-purchase subtotal, and combined cash-outflow total.
- This is display-only: it reuses existing `cf.type='invbuy'` records and does not create a second cash deduction or modify P&L calculations.


## s59 correction: existing linked stock purchases

- Corrected the HTML title and visible App Version to `v24-s59-dev`.
- Daily expense and cash-flow reporting now recognizes older `cf.type='exp'` rows as inventory purchases only when `linkedStkId` points to a non-voided `stk.type='buy'` record.
- Such legacy rows are excluded from operating expenses / P&L expense totals and included in Inventory cash outflow.
- Existing `cf` and `stk` records are read only; no migration, rewrite, deletion, or new cash transaction is performed.
- Deduplication uses `linkedStkId` so an `invbuy` row and legacy `exp` row for the same stock purchase cannot be counted twice.
