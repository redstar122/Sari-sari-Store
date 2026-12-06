# Sari-Sari Store POS & Inventory Management System

A web-based point-of-sale and inventory app for small Filipino sari-sari stores, built for the **Data Structures and Algorithms Final Term Project** (BSIT 2nd Year).

It helps a store owner or *tindera*:

1. **Sell fast**: type or scan a barcode and the product appears instantly (**custom HashTable**).
2. **Know what's running out**: the lowest-stock item is always on top of the alert panel (**custom MinHeap**).
3. **Fix mistakes**: Undo reverses the last cart action (**custom Stack**).

All three data structures are written from scratch in [`src/dsa/`](src/dsa/). No JavaScript `Map`, `Set`, `Array.sort()` or library heap or stack is used anywhere in the project.

---

## 1. Installation and running

**Requirements:** [Node.js](https://nodejs.org/) 18 or newer (tested on Node 24) and npm.

```bash
cd sari-sari-pos
npm install        # install dependencies (only needed once)
npm run dev        # start the app → open http://localhost:5173
```

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the 35 unit tests for the DSA classes (Node's built-in test runner) |
| `npm run build` | Creates a production build in `dist/` |
| `npm run preview` | Serves the production build locally |

The app works offline once it is installed. Data is saved in the browser's LocalStorage.

### Tech stack

React 19 · Vite · JavaScript · Tailwind CSS v4 · Lucide React icons · LocalStorage

---

## 2. Project structure

```
sari-sari-pos/
├── src/
│   ├── dsa/                  ← THE THREE CUSTOM DATA STRUCTURES
│   │   ├── HashTable.js      barcode → product (separate chaining, resize at 0.75)
│   │   ├── MinHeap.js        lowest stock on top (with position map + updateKey)
│   │   └── Stack.js          cart undo (linked-list stack)
│   ├── context/
│   │   └── StoreContext.jsx  connects the UI to the DSA (all business logic)
│   ├── pages/                Dashboard, POS, Inventory, LowStock, SalesHistory,
│   │                         Categories, DSAInspector, Settings
│   ├── components/           Sidebar, Header, Cart, ProductTable, Modal, Notification,
│   │                         StatCard, SalesChart, ReceiptModal, ProductFormModal …
│   ├── utils/                validation, cartActions (undo logic), storage,
│   │                         sampleData, formatCurrency, dateUtils, stockStatus
│   ├── App.jsx               page switching + layout
│   ├── main.jsx              entry point
│   └── index.css             Tailwind theme (emerald / cream / mango colors)
├── tests/dsa.test.js         unit tests
├── docs/TESTING.md           test cases (TC-01 … TC-24) with results
└── docs/DEMO_GUIDE.md        step-by-step script for the oral defense
```

**Separation of concerns:** `src/dsa/` has no React code at all. The UI never touches the data directly: pages call functions in `StoreContext.jsx`, which call the DSA methods.

---

## 3. The three custom data structures

### A. HashTable: fast barcode lookup ([`src/dsa/HashTable.js`](src/dsa/HashTable.js))

| | |
|---|---|
| **Key / Value** | barcode string (e.g. `"4800194152303"`) → product object |
| **Hash function** | Polynomial rolling hash: `h = (h × 31 + charCode) mod capacity` for every character |
| **Collisions** | **Separate chaining.** Each bucket is a singly linked list of `HashNode { key, value, next }` |
| **Resize** | When `count / capacity > 0.75`, capacity **doubles** and every node is **rehashed** |
| **Methods** | `insert()`, `get()`, `update()`, `remove()`, `has()`, `hash()`, `resize()`, `values()`, `traceLookup()` |

**Where it's used:** every barcode scan in the POS (`lookupBarcode → productTable.get`), duplicate-barcode checks when adding a product, stock checks at checkout, the exact-barcode search in Inventory, and translating heap keys back into products.

**Why not a plain array?** Finding a barcode in an array is a linear scan, O(n). The hash table jumps straight to one bucket, O(1) on average, which matters at a busy counter.

*Demo point:* the table starts with only **8 buckets** on purpose. Loading the 23 sample products makes it resize twice (8 → 16 → 32). You can see this on the **DSA Inspector** page.

### B. MinHeap: low-stock alerts ([`src/dsa/MinHeap.js`](src/dsa/MinHeap.js))

| | |
|---|---|
| **Element** | `{ key: barcode, priority: stock }` |
| **Storage** | Array as a complete binary tree: `parent = ⌊(i−1)/2⌋`, `left = 2i+1`, `right = 2i+2` |
| **Order** | Lowest stock at index 0. Ties are broken by barcode so the order is always predictable |
| **Position map** | barcode → array index, stored in **our own HashTable** and updated on every `swap()` |
| **Methods** | `insert()`, `peek()`, `extractMin()`, `heapifyUp()`, `heapifyDown()`, `updateKey()`, `remove()`, `getSortedItems()` |

**Where it's used:**

- Dashboard "Most Critical Item" and the Low Stock page hero card come from `stockHeap.peek()`.
- The Low Stock list comes from `getSortedItems()`: it copies the heap and calls `extractMin()` repeatedly (heap sort), then keeps only items at or below their reorder level.
- Checkout, restock and edit call `updateKey()`. Add calls `insert()`. Delete calls `remove()`.

**Key design point, and our main challenge:** when a sale changes a product's stock, that product must move inside the heap. Searching the array for it would take O(n). The **position map** finds it in O(1), and `heapifyUp` or `heapifyDown` fixes the order in O(log n). Re-sorting the whole list after every sale would cost O(n log n).

### C. Stack: Undo ([`src/dsa/Stack.js`](src/dsa/Stack.js))

| | |
|---|---|
| **Storage** | Linked list of `StackNode { value, next }`. `top` points to the newest node |
| **Methods** | `push()`, `pop()`, `peek()`, `isEmpty()`, `size()`, `clear()`, `toArray()` |
| **Records pushed** | `ADD`, `INCREASE`, `DECREASE` → `{ barcode, prevQty, newQty }`; `REMOVE` (void) → `{ item, index }`; `CLEAR` → `{ items }` |

**Where it's used:** every cart change pushes a record. **Undo** pops the top record and `reverseCartAction()` ([`src/utils/cartActions.js`](src/utils/cartActions.js)) restores the cart to how it was before that action. Voids and Clear Cart are undoable too. An empty stack shows "Nothing to undo". The stack is cleared after a successful checkout.

Example: Add Coca-Cola ×2 → Add Lucky Me ×3 → Add Kopiko ×1 → **Undo** → Kopiko is removed.

### How one sale flows through all three

```
Barcode input → HashTable.get(barcode)
   ├─ not found → "Unknown Barcode" toast (no crash)
   └─ found → validate qty → add to cart → Stack.push(ADD record)
Undo      → Stack.pop() → reverseCartAction()   (empty → "Nothing to undo")
Checkout  → for each item: HashTable.get() (re-check stock)
          → HashTable.update(new stock) + MinHeap.updateKey(barcode, new stock)
          → save sale → Stack.clear()
          → Low-stock panel reads MinHeap.peek()
```

---

## 4. Big-O complexity summary

n = number of products, k = number of actions in the undo stack, L = barcode length (13, a constant)

| Feature / operation | Method | Best | Average | Worst | Space |
|---|---|---|---|---|---|
| Look up product by barcode | `productTable.get(barcode)` | O(1) | O(1) | O(n)¹ | O(n) |
| Add new product | `productTable.insert()` + `stockHeap.insert()` | O(1) | O(log n) | O(n)² | O(n) |
| Check duplicate barcode | `productTable.has()` | O(1) | O(1) | O(n)¹ | O(1) |
| Delete product | `productTable.remove()` + `stockHeap.remove()` | O(1) | O(log n) | O(n)¹ | O(1) |
| Update stock after sale or restock | `productTable.update()` + `stockHeap.updateKey()` | O(1) | O(log n) | O(log n)³ | O(1) |
| Show lowest-stock item | `stockHeap.peek()` | O(1) | O(1) | O(1) | O(1) |
| Remove lowest item | `stockHeap.extractMin()` | O(1) | O(log n) | O(log n) | O(1) |
| List low-stock items in order | `stockHeap.getSortedItems()` (heap sort) | O(n log n) | O(n log n) | O(n log n) | O(n) |
| Resize + rehash | `productTable.resize()` | O(n) | O(n) | O(n) | O(n) |
| Add cart action | `cartStack.push()` | O(1) | O(1) | O(1) | O(k) |
| Undo last cart action | `cartStack.pop()` | O(1) | O(1) | O(1) | O(k) |
| Rebuild structures on app start | `buildDataStructures()` | O(n) | O(n log n) | O(n log n) | O(n) |

¹ Worst case happens only if every barcode collides into the same bucket. Resizing at load factor 0.75 keeps chains short.
² Worst case when an insert triggers a resize, which rehashes all n items (amortized O(1) for the hash table part).
³ Uses the position map (itself our HashTable) to find the item, then at most log n swaps.

**Alternatives we compared:**

- Linear search in an array: O(n) per scan, versus O(1) average with the hash table.
- Sorting all products after every sale: O(n log n), versus O(log n) for `updateKey()`.
- Array `push`/`pop` for undo: also O(1), but the professor requires a hand-written stack, so we used linked nodes.

---

## 5. Features by page

| Page | What it does |
|---|---|
| **Dashboard** | Total products, inventory value, today's sales, transactions today, low-stock count, a 7-day sales chart, recent sales, low-stock alerts, and the most critical item (`MinHeap.peek()`) |
| **POS / Cashier** | Barcode input (Enter = lookup), name search, product details, quantity selector, Add to Cart, cart with + / − / void, Clear, **Undo** (also Ctrl+Z), subtotal and total, cash input with quick-cash buttons, live change, Checkout with receipt, and a "Behind the Scenes" feed of DSA calls |
| **Inventory** | Product table, search (exact barcode → HashTable), category chips, status filter, Add / Edit / Delete / Restock with validation |
| **Low Stock Alerts** | Out / Low / In counts, lowest item from `MinHeap.peek()`, list of items at or below reorder level in heap order, Restock action |
| **Sales History** | Transaction list (ID, date and time, items, total, payment, change), search, from/to date filter, receipt view |
| **Categories** | Food, Beverages, Snacks, Canned Goods, Personal Care, Household, Other. Click a card to open Inventory filtered to that category |
| **DSA Inspector** | Live view of the hash buckets and chains, load factor, a `get()` tracer, the heap tree and array, the stack contents, and an operation log |
| **Settings** | Store name, saved data counts, **Reset Demo Data**, Clear Sales History |

### Validation and edge cases handled

Unknown or empty barcode · negative, zero, non-numeric or decimal quantity · quantity greater than stock (including what's already in the cart) · Undo on an empty stack · checkout with an empty cart · missing or insufficient cash · duplicate barcode · negative price · blank name · invalid restock quantity · deleting or re-barcoding a product that is in the cart. Stock can never go negative: checkout re-checks every item with the HashTable before deducting anything.

---

## 6. Data persistence

- `products`, `sales` and `settings` are saved to LocalStorage whenever they change ([`src/utils/storage.js`](src/utils/storage.js)).
- On start-up, `buildDataStructures()` in `StoreContext.jsx` **rebuilds the HashTable and MinHeap** from the saved product list. LocalStorage only stores data; it is not the data structure.
- Corrupted or missing storage falls back to the demo data without crashing.
- **Settings → Reset Demo Data** restores the 23 sample products and clears sales.

The cart and undo stack are kept in memory for the current session only. A real POS would not keep a half-finished sale after a refresh.

---

## 7. Testing

- **Unit tests:** `npm test` runs 35 tests ([`tests/dsa.test.js`](tests/dsa.test.js)). They cover every HashTable, MinHeap and Stack method, collisions, resizing, heap validity after 200 random updates (including position-map correctness), the project's undo example, a checkout integration test and input validation.
- **Functional test cases:** see [`docs/TESTING.md`](docs/TESTING.md). It has 24 test cases run in the browser, with expected and actual results.

## 8. Defense demo

See [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) for a 10–12 minute script: what to click, what to say at the moment each data structure runs, which edge cases to trigger, and which code to open.

## 9. Decisions we made

- **Display list vs. data structures:** a plain `products` array in React state keeps the table display order and is what gets saved. All barcode lookups use the HashTable, and all "lowest stock" questions use the MinHeap. Every change updates both structures first and then refreshes the array.
- **MinHeap position map uses our own HashTable** instead of a JS object or `Map`, so no built-in hash map is involved anywhere.
- **Name search is linear on purpose.** A hash table can only find exact keys, so partial text search ("kop" → Kopiko) uses a simple filter. Exact barcodes always go through the HashTable.
- **No routing library:** pages switch with React state, and the URL hash (`#pos`) is kept in sync so a refresh stays on the same page.
- Sample barcodes use the Philippine `480` prefix but are **made up for demo purposes**.
