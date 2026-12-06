# Final Defense Demo Guide (10–12 minutes)

This follows the required presentation flow in the project guidelines: overview → live demo → code walkthrough → Q&A.

## Before the defense

- [ ] Run `npm install` once, then `npm run dev`, and open http://localhost:5173.
- [ ] **Settings → Reset Demo Data** so the stock numbers match this script.
- [ ] Open the code editor with `src/dsa/` expanded. Have `HashTable.js`, `MinHeap.js` and `Stack.js` open in tabs.
- [ ] Run `npm test` once in a terminal so you can show 35 passing tests.
- [ ] Zoom the browser to 110–125% if it will be projected.
- [ ] Backup plan: if Wi-Fi fails, the app still works. It needs no internet after `npm install`.

Suggested roles for 3 members: **Member 1:** HashTable + POS scan. **Member 2:** Stack + Undo. **Member 3:** MinHeap + checkout and low stock.

---

## 1. Problem statement and overview (1 min): Dashboard page

> "Sari-sari stores track sales in a notebook. That leads to slow checkout, wrong prices, and items running out without the owner noticing. Our system fixes these three problems with three data structures that we wrote ourselves: a **HashTable** for barcode lookup, a **MinHeap** for low-stock alerts, and a **Stack** for undo."

Point at the "Most Critical Item" card: *"This card is `MinHeap.peek()`."*

## 2. Live demo (3–4 min): POS / Cashier page

| Step | Do this | Say this |
|---|---|---|
| 1 | Type `4801981116072` → Enter | "When I press Enter, the app calls **`HashTable.get(barcode)`**. It hashes the barcode to one bucket and returns the product in O(1)." Point at the **Behind the Scenes** panel. |
| 2 | Qty `2` → **Add to Cart** | "Adding to the cart **pushes** an ADD record onto our Stack." |
| 3 | Add Lucky Me `4800016644283` ×3, then Kopiko `4800194152303` ×1 | Point at the yellow bar: "`Stack.peek()` shows the next thing Undo will reverse." |
| 4 | Click **Undo** | "Undo **pops** the top record, Add Kopiko ×1, and reverses it. Last in, first out." |
| 5 | **Edge case:** type `9999999999999` → Enter | "`get()` returns null, so we show *Unknown Barcode* instead of crashing." |
| 6 | **Edge case:** select Kopiko, qty `5` → Add | "Only 2 are in stock, so the sale is blocked." Optionally also try `-1` and `abc`. |
| 7 | Cash: click **₱100** → **Checkout** | "Checkout re-checks stock with the HashTable, deducts it, then calls **`MinHeap.updateKey()`** for each item, O(log n)." Show the receipt and change. |
| 8 | Click **Undo** now | "After checkout the stack is cleared, so it says *Nothing to undo*." |
| 9 | Sell the 2 Kopiko, then open **Low Stock Alerts** | "Kopiko's stock went to 0. `updateKey` moved it up the heap, and `peek()` now shows it at the top." |
| 10 | Click **Restock now** → `24` | "Restocking raises the key, so `heapifyDown` moves it down and the next-lowest item takes the top." |

Optional (30 s): open the **DSA Inspector** to show the hash buckets with chains, the load factor and the 2 resizes, the heap tree, and the stack contents.

## 3. Code walkthrough and complexity (3 min): code editor

1. **`HashTable.js`**
   - `hash()`: the polynomial rolling hash `h = (h*31 + charCode) % capacity`.
   - `insert()`: duplicate check, insert at the head of the chain, then `if (loadFactor() > 0.75) resize(capacity * 2)`.
   - `resize()`: why every key must be rehashed. *"The index depends on the capacity."*
   - Big-O: O(1) average, O(n) worst case if every key collides.
2. **`MinHeap.js`**
   - The index formulas: parent ⌊(i−1)/2⌋, children 2i+1 and 2i+2.
   - `swap()` also updates the **position map**, which is our own HashTable.
   - `updateKey()`: find the index in O(1), then `heapifyUp` if stock went down or `heapifyDown` if it went up. O(log n).
   - *"Why not sort after every sale? Sorting is O(n log n). Our update is O(log n)."*
3. **`Stack.js`**: linked nodes; `push` and `pop` just move `top`, O(1). `pop()` on empty returns `null`, so it never crashes.
4. **`src/utils/cartActions.js`**: `reverseCartAction()` shows how each record type is undone.
5. **`StoreContext.jsx` → `checkout()`**: one sale goes through all three structures.
6. Run `npm test`: 35 passing tests.

Big-O cheat sheet: get O(1) · peek O(1) · updateKey O(log n) · insert O(log n) · push/pop O(1) · resize O(n).

## 4. Q&A: likely questions and live tweaks

| Question or request | Answer, or where to change it |
|---|---|
| "How do you handle collisions?" | Separate chaining: a linked list per bucket (`HashNode.next`). Show the DSA Inspector buckets with arrows. |
| "What happens when the table fills up?" | Above load factor 0.75 we double the capacity and rehash. It starts at 8 and has already resized to 32. |
| "Why does the heap need a position map?" | Without it, finding a product to update takes O(n). With it, O(1) to find plus O(log n) to fix. |
| "Make it a MAX-heap" (most stock on top) | In `MinHeap.isSmaller()`, change `a.priority < b.priority` to `a.priority > b.priority`. |
| "Print the stack size on every undo" | In `StoreContext.jsx → undoLastAction()`, add `console.log('Stack size:', cartStack.size());` |
| "Change the resize threshold to 0.5" | `HashTable.js` constructor: `this.MAX_LOAD_FACTOR = 0.5;` |
| "Use a different multiplier in the hash" | `hash()`: change `31` to another prime, e.g. `37`. |
| "Log every bucket index during lookup" | In `findNode()`, add `console.log('bucket', index);` after computing the index. |
| "Trace input X through the code" | POS `selectByBarcode()` → `lookupBarcode()` → `HashTable.get()` → `findNode()` → `hash()` → walk the chain. |
| "Why is name search not using the hash table?" | A hash only finds exact keys. Partial text needs a scan. Exact barcodes always use the HashTable. |
| "Is LocalStorage your data structure?" | No. It only saves data. On start-up `buildDataStructures()` rebuilds the HashTable and MinHeap. |

## Challenges encountered (for Chapter 4.2 of the portfolio)

1. **Updating a product's place in the heap after a sale.** The first idea was to rebuild or sort after every sale, which is O(n log n). We solved it with a barcode → index **position map** that `swap()` keeps up to date, so `updateKey()` is O(log n). The tricky part was index 0: `get()` returns `0` for the root, so we check `=== null` instead of a falsy check.
2. **Undo reversing the right thing.** Storing only "ADD barcode" made it hard to undo "add more of an existing item" or a void. We store `prevQty` and `newQty` (and the row `index` for voids), so `reverseCartAction()` can restore the exact previous cart.
