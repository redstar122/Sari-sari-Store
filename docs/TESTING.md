# Testing Documentation

Two kinds of testing were done:

1. **Automated unit tests** for the three custom data structures (`npm test`).
2. **Functional test cases** run by hand in the browser against the live app. The results below were recorded on Dec 3, 2026 with fresh demo data.

---

## 1. Automated unit tests: `npm test`

File: [`tests/dsa.test.js`](../tests/dsa.test.js). Uses Node's built-in `node:test` runner, so no extra libraries are needed.

**Result: 35 / 35 passed.**

| Suite | Tests | What is checked |
|---|---|---|
| HashTable | 10 | insert/get, unknown key → `null`, duplicate rejected, update, remove, hash range and determinism, **collision chaining** (incl. removing a chain head), **resize at load > 0.75** keeps all keys, all 23 sample products (8 → 16 → 32 buckets), `traceLookup()` |
| MinHeap | 11 | `peek()` = min, empty heap → `null`, `extractMin()` gives ascending order, duplicate rejected, `updateKey()` up (sale) and down (restock), unknown key, `remove()` middle and root, tie-breaking, `getSortedItems()` does not mutate, **stress test: 200 random updates** with the heap property and position map checked after every step |
| Stack | 5 | LIFO order, pop/peek on empty → `null`, peek doesn't remove, `clear()`, `toArray()` |
| Cart undo | 4 | Project example (Coke ×2, Lucky Me ×3, Kopiko ×1 → Undo removes Kopiko), undo of adding to an existing row, undo of REMOVE restores the position, undo of CLEAR |
| Checkout flow | 1 | HashTable + MinHeap together: restock moves an item off the top, a sale moves an item to the top |
| Validation | 4 | Quantity (empty, letters, negative, zero, decimal), money, product form (blank name, negative price), valid product |

`assertValidHeap()` in the test file checks two things for every node: (a) each parent ≤ its children, and (b) `positionMap.get(key)` equals the node's real index.

---

## 2. Functional test cases (browser)

| Test ID | Scenario | Input | Expected output | Actual output | Status |
|---|---|---|---|---|---|
| TC-01 | Normal barcode lookup | `4801981116072` + Enter | Coca-Cola Mismo 290ml details appear (₱20.00, 24 available) | Product shown; log: `HashTable get("4801981116072") → found` | Passed |
| TC-02 | Unknown barcode | `9999999999999` + Enter | "Unknown Barcode" alert, no crash | Toast "Unknown Barcode"; log `→ null → Unknown barcode` | Passed |
| TC-03 | Empty barcode | Click **Find** with an empty box | Warning, no crash | Toast "Enter a barcode" | Passed |
| TC-04 | Add to cart + Stack push | Coke ×2, Lucky Me ×3, Kopiko ×1 | 3 cart lines; Undo counter = 3 | 3 lines; `Next undo → Added Kopiko… ×1` | Passed |
| TC-05 | Undo last action | Click **Undo** | Kopiko removed; Coke ×2 and Lucky Me ×3 remain | Cart = Coke ×2, Lucky Me ×3; counter 2 | Passed |
| TC-06 | Negative quantity | `-1` | Error message, cart unchanged | "Quantity cannot be negative." | Passed |
| TC-07 | Zero quantity | `0` | Error | "Quantity must be at least 1." | Passed |
| TC-08 | Non-numeric quantity | `abc` | Error | "Quantity must be a number (letters are not allowed)." | Passed |
| TC-09 | Decimal quantity | `1.5` | Error | "Quantity must be a whole number (no decimals)." | Passed |
| TC-10 | Quantity > stock | Kopiko (2 left), qty `5` | Error, nothing added | "Only 2 of Kopiko Brown Coffee 3-in-1 25g available." | Passed |
| TC-11 | Missing cash | Checkout with an empty cash box | Error | "Cash received is required." | Passed |
| TC-12 | Insufficient cash | Total ₱88, cash ₱50 | Error, no sale saved | "Total is ₱88.00 but only ₱50.00 was received." | Passed |
| TC-13 | Successful checkout | Cash ₱100 for ₱88 cart | Receipt, change ₱12.00, stock deducted | Receipt TXN-20261203-0001, change ₱12.00; Coke 24→22, Lucky Me 48→45 | Passed |
| TC-14 | Undo on empty stack | Click **Undo** right after checkout | "Nothing to undo" | Toast "Nothing to undo"; log `pop() → stack is empty` | Passed |
| TC-15 | Checkout with empty cart | Click **Checkout** | Error | "Cart is empty. Add at least one item before checking out." | Passed |
| TC-16 | MinHeap update after sale | Sell all 2 Kopiko | Kopiko (0) becomes `MinHeap.peek()` | Low Stock hero: "Kopiko… 0 left"; list order 0, 0, 3, 4, 5, 6, 9 | Passed |
| TC-17 | Persistence + rebuild | Reload the browser | Products, stock and sales kept; heap rebuilt | After reload: Kopiko 0, 2 sales, heap order correct | Passed |
| TC-18 | Invalid restock | `-5`, `0`, `abc`, `2.5` | Error for each, stock unchanged | Four different error messages shown | Passed |
| TC-19 | Valid restock | Kopiko +24 | Stock 24; heap top changes | "now 24 in stock"; top became Safeguard (0) | Passed |
| TC-20 | Invalid product | Blank name, price `-5`, stock `abc`, reorder empty | Field errors, not saved | 4 field-level errors shown | Passed |
| TC-21 | Duplicate barcode | New product with barcode `4800194152303` | Rejected | "Barcode already used by "Kopiko Brown Coffee 3-in-1 25g"." | Passed |
| TC-22 | Add / edit / delete | Add Pandesal, edit price and stock, delete | Table, HashTable and MinHeap all updated | 23 → 24 → 23 rows; exact search found it via `HashTable.get`; log shows insert, update, remove | Passed |
| TC-23 | Delete item in the cart | Piattos in cart → Delete | Blocked with a message | "Item is in the cart. Remove it from the POS cart before deleting it." | Passed |
| TC-24 | Reset demo data | Settings → Reset Demo Data → Reset | 23 products restored, sales cleared, cart emptied | 23 products, Kopiko back to 2, 0 sales | Passed |

Also checked: Sales History search ("kopiko" → 1 result), a future date filter (no results message), View receipt, Category card → filtered Inventory (Snacks → 3 products), mobile layout (375 px), and **no browser console errors**.

---

## 3. How to re-run the manual tests quickly

1. **Settings → Reset Demo Data** so you start from known stock.
2. Use the barcodes below (all also visible in Inventory):

| Product | Barcode | Stock |
|---|---|---|
| Kopiko Brown Coffee 3-in-1 | `4800194152303` | 2 (low) |
| Coca-Cola Mismo 290ml | `4801981116072` | 24 |
| Lucky Me! Pancit Canton Original | `4800016644283` | 48 |
| Safeguard Pure White Soap | `4800888147012` | 0 (out) |
| Unknown (for TC-02) | `9999999999999` | n/a |

3. Open the **DSA Inspector** page in between steps to see the buckets, heap and stack change.
