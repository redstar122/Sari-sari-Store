import { createContext, useContext, useEffect, useRef, useState } from 'react';
import HashTable from '../dsa/HashTable.js';
import MinHeap from '../dsa/MinHeap.js';
import Stack from '../dsa/Stack.js';
import { createSampleProducts, DEFAULT_SETTINGS } from '../utils/sampleData.js';
import {
  loadProducts,
  saveProducts,
  loadSales,
  saveSales,
  loadSettings,
  saveSettings,
} from '../utils/storage.js';
import { parseMoney, parseWholeQuantity, validateProductForm } from '../utils/validation.js';
import {
  CART_ACTION,
  computeCartTotal,
  countCartUnits,
  describeCartAction,
  reverseCartAction,
} from '../utils/cartActions.js';
import { formatCurrency, roundMoney } from '../utils/formatCurrency.js';
import { toDateKey } from '../utils/dateUtils.js';

/**
 * ============================================================
 *  STORE CONTEXT — the "brain" of the app.
 * ============================================================
 *  This file connects the UI to our three custom data structures:
 *
 *   productTable (HashTable) : barcode → product   (fast lookup)
 *   stockHeap    (MinHeap)   : lowest stock on top (low-stock alerts)
 *   cartStack    (Stack)     : cart actions        (undo)
 *
 *  `products` (a plain array in React state) is only used to DISPLAY
 *  tables in insertion order and to SAVE to LocalStorage. Every lookup
 *  by barcode goes through the HashTable, and every "which item is
 *  lowest?" question goes through the MinHeap.
 *
 *  RULE: every product change (sale, restock, add, edit, delete)
 *  updates BOTH the HashTable and the MinHeap, so they never go stale.
 * ============================================================
 */

const StoreContext = createContext(null);

/**
 * Rebuilds the HashTable and MinHeap from a saved product list.
 * Called once when the app starts and after "Reset Demo Data".
 * Time: O(n log n) — n inserts into the heap.
 */
export function buildDataStructures(products) {
  const productTable = new HashTable(8); // small on purpose so you can SEE it resize
  const stockHeap = new MinHeap();
  for (const product of products) {
    productTable.insert(product.barcode, product);
    stockHeap.insert(product.barcode, product.stock);
  }
  return { productTable, stockHeap };
}

/** TXN-20261203-0001 style IDs, numbered per day. */
function createTransactionId(sales) {
  const dateKey = toDateKey(new Date()).replaceAll('-', '');
  let countToday = 0;
  for (const sale of sales) {
    if (sale.id.includes(dateKey)) countToday++;
  }
  return `TXN-${dateKey}-${String(countToday + 1).padStart(4, '0')}`;
}

export function StoreProvider({ children }) {
  // ---------- Persistent state (saved to LocalStorage) ----------
  const [products, setProducts] = useState(() => loadProducts() ?? createSampleProducts());
  const [sales, setSales] = useState(() => loadSales());
  const [settings, setSettings] = useState(() => loadSettings(DEFAULT_SETTINGS));

  // ---------- Session state ----------
  const [cart, setCart] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dsaLog, setDsaLog] = useState([]);

  // ---------- Our custom data structures ----------
  // useRef keeps the SAME object between renders (it is not re-created).
  const dataRef = useRef(null);
  if (dataRef.current === null) {
    dataRef.current = buildDataStructures(products);
  }
  const cartStackRef = useRef(new Stack());

  const idCounter = useRef(1);

  // ---------- Save to LocalStorage whenever data changes ----------
  useEffect(() => saveProducts(products), [products]);
  useEffect(() => saveSales(sales), [sales]);
  useEffect(() => saveSettings(settings), [settings]);

  // Shortcuts (always read the CURRENT structures from the ref)
  const productTable = () => dataRef.current.productTable;
  const stockHeap = () => dataRef.current.stockHeap;
  const cartStack = cartStackRef.current;

  // =============================================================
  //  Notifications + DSA activity log
  // =============================================================

  function dismissNotification(id) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  function notify(type, title, message = '') {
    const id = idCounter.current++;
    setNotifications((prev) => [...prev.slice(-3), { id, type, title, message }]);
    setTimeout(() => dismissNotification(id), type === 'error' ? 4500 : 3000);
  }

  /** Records a DSA operation so the demo can show what happened "behind the scenes". */
  function logDSA(structure, operation, result) {
    const id = idCounter.current++;
    setDsaLog((prev) => [{ id, time: Date.now(), structure, operation, result }, ...prev].slice(0, 40));
  }

  // =============================================================
  //  Read helpers (used while rendering pages)
  // =============================================================

  /** Lowest-stock product = MinHeap.peek() → HashTable.get(). Both O(1). */
  function getLowestStockProduct() {
    const top = stockHeap().peek();
    return top === null ? null : productTable().get(top.key);
  }

  /** All products from lowest to highest stock, using the heap (heap sort). */
  function getProductsByUrgency() {
    const ordered = stockHeap().getSortedItems();
    const result = [];
    for (const entry of ordered) {
      const product = productTable().get(entry.key);
      if (product) result.push(product);
    }
    return result;
  }

  /** Products at or below their reorder level, most urgent first. */
  function getLowStockProducts() {
    return getProductsByUrgency().filter((p) => p.stock <= p.reorderLevel);
  }

  /** Exact barcode lookup with NO notification (used by search boxes). */
  function peekProduct(barcode) {
    return productTable().get(String(barcode ?? '').trim());
  }

  // =============================================================
  //  POS: barcode lookup
  // =============================================================

  /**
   * Called when the cashier presses Enter / "Find" in the barcode box.
   * Uses HashTable.get() — average O(1).
   */
  function lookupBarcode(input) {
    const code = String(input ?? '').trim();
    if (code === '') {
      notify('warning', 'Enter a barcode', 'Type or scan a barcode first.');
      return null;
    }
    const product = productTable().get(code);
    logDSA('HashTable', `get("${code}")`, product ? `found → ${product.name}` : 'null → Unknown barcode');
    if (product === null) {
      notify('error', 'Unknown Barcode', `No product is registered with barcode ${code}.`);
      return null;
    }
    return product;
  }

  // =============================================================
  //  POS: cart actions (each one is pushed onto the Stack)
  // =============================================================

  function pushCartAction(action) {
    cartStack.push(action);
    logDSA('Stack', `push(${action.type})`, `${describeCartAction(action)} · size ${cartStack.size()}`);
  }

  function addToCart(barcode, qtyInput) {
    const qtyResult = parseWholeQuantity(qtyInput, 'Quantity');
    if (!qtyResult.ok) {
      notify('error', 'Invalid quantity', qtyResult.error);
      return false;
    }
    const qty = qtyResult.value;

    const product = productTable().get(barcode);
    if (product === null) {
      notify('error', 'Unknown Barcode', 'Please scan the product again.');
      return false;
    }
    if (product.stock === 0) {
      notify('error', 'Out of stock', `${product.name} has no stock left.`);
      return false;
    }

    const existing = cart.find((item) => item.barcode === barcode);
    const prevQty = existing ? existing.qty : 0;
    const newQty = prevQty + qty;

    if (newQty > product.stock) {
      const inCart = prevQty > 0 ? ` (${prevQty} already in cart)` : '';
      notify('error', 'Not enough stock', `Only ${product.stock} of ${product.name} available${inCart}.`);
      return false;
    }

    if (existing) {
      setCart((prev) => prev.map((item) => (item.barcode === barcode ? { ...item, qty: newQty } : item)));
    } else {
      const newItem = { barcode, name: product.name, price: product.price, qty: newQty };
      setCart((prev) => [...prev, newItem]);
    }
    pushCartAction({ type: CART_ACTION.ADD, barcode, name: product.name, prevQty, newQty });
    notify('success', 'Added to cart', `${product.name} ×${qty}`);
    return true;
  }

  function changeCartQty(barcode, delta) {
    const item = cart.find((row) => row.barcode === barcode);
    if (!item) return;

    // Decreasing from 1 means removing the row (a "void").
    if (delta < 0 && item.qty === 1) {
      removeFromCart(barcode);
      return;
    }

    const newQty = item.qty + delta;
    if (delta > 0) {
      const product = productTable().get(barcode);
      if (product === null || newQty > product.stock) {
        notify('error', 'Not enough stock', `Only ${product ? product.stock : 0} of ${item.name} available.`);
        return;
      }
    }

    setCart((prev) => prev.map((row) => (row.barcode === barcode ? { ...row, qty: newQty } : row)));
    pushCartAction({
      type: delta > 0 ? CART_ACTION.INCREASE : CART_ACTION.DECREASE,
      barcode,
      name: item.name,
      prevQty: item.qty,
      newQty,
    });
  }

  function removeFromCart(barcode) {
    const index = cart.findIndex((row) => row.barcode === barcode);
    if (index === -1) return;
    const item = cart[index];
    setCart((prev) => prev.filter((row) => row.barcode !== barcode));
    pushCartAction({ type: CART_ACTION.REMOVE, item, index });
    notify('info', 'Item voided', `${item.name} removed. Press Undo to bring it back.`);
  }

  function clearCart() {
    if (cart.length === 0) {
      notify('warning', 'Cart is already empty');
      return;
    }
    pushCartAction({ type: CART_ACTION.CLEAR, items: cart });
    setCart([]);
    notify('info', 'Cart cleared', 'Press Undo to restore the items.');
  }

  /**
   * UNDO: pop the most recent action from the Stack and reverse it. O(1).
   * Empty stack → friendly "Nothing to undo" message (no crash).
   */
  function undoLastAction() {
    if (cartStack.isEmpty()) {
      logDSA('Stack', 'pop()', 'stack is empty → nothing to undo');
      notify('warning', 'Nothing to undo', 'There are no cart actions to undo.');
      return;
    }
    const action = cartStack.pop();
    logDSA('Stack', 'pop()', `${describeCartAction(action)} · size ${cartStack.size()}`);
    setCart((prev) => reverseCartAction(prev, action));
    notify('info', 'Undo', `Reversed: ${describeCartAction(action)}`);
  }

  // =============================================================
  //  POS: checkout
  // =============================================================

  /**
   * CHECKOUT
   *  1. Validate cart and cash.
   *  2. Re-check stock for every item through HashTable.get().
   *  3. Deduct stock → HashTable.update() + MinHeap.updateKey().
   *  4. Save the transaction and clear the cart + undo Stack.
   * Returns the saved sale, or null if something was invalid.
   */
  function checkout(cashInput) {
    if (cart.length === 0) {
      notify('error', 'Cart is empty', 'Add at least one item before checking out.');
      return null;
    }

    const total = computeCartTotal(cart);
    const cashResult = parseMoney(cashInput, 'Cash received');
    if (!cashResult.ok) {
      notify('error', 'Invalid cash amount', cashResult.error);
      return null;
    }
    const cash = cashResult.value;
    if (cash < total) {
      notify('error', 'Insufficient cash', `Total is ${formatCurrency(total)} but only ${formatCurrency(cash)} was received.`);
      return null;
    }

    // Step 2: validate stock for every item BEFORE changing anything.
    for (const item of cart) {
      const product = productTable().get(item.barcode);
      if (product === null) {
        notify('error', 'Product missing', `${item.name} is no longer in the inventory.`);
        return null;
      }
      if (product.stock < item.qty) {
        notify('error', 'Not enough stock', `Only ${product.stock} of ${product.name} left.`);
        return null;
      }
    }

    // Step 3: deduct stock and re-position each product in the heap.
    for (const item of cart) {
      const product = productTable().get(item.barcode);
      const updated = { ...product, stock: product.stock - item.qty };
      productTable().update(item.barcode, updated);
      stockHeap().updateKey(item.barcode, updated.stock);
      logDSA('MinHeap', `updateKey("${item.barcode}", ${updated.stock})`, `${product.name}: ${product.stock} → ${updated.stock}`);
    }
    const newTop = stockHeap().peek();
    if (newTop) {
      logDSA('MinHeap', 'peek()', `lowest now: ${productTable().get(newTop.key).name} (${newTop.priority} left)`);
    }

    // Sync the display array with the HashTable (the source of the new values).
    setProducts((prev) => prev.map((p) => productTable().get(p.barcode) ?? p));

    // Step 4: record the sale.
    const sale = {
      id: createTransactionId(sales),
      date: new Date().toISOString(),
      items: cart.map((item) => ({ ...item, subtotal: roundMoney(item.price * item.qty) })),
      itemCount: countCartUnits(cart),
      total,
      cash: roundMoney(cash),
      change: roundMoney(cash - total),
    };
    setSales((prev) => [sale, ...prev]);

    cartStack.clear();
    logDSA('Stack', 'clear()', 'checkout complete · undo history cleared');
    setCart([]);
    notify('success', 'Sale completed', `${sale.id} · ${formatCurrency(total)}`);
    return sale;
  }

  // =============================================================
  //  INVENTORY: add / edit / delete / restock
  // =============================================================

  function isInCart(barcode) {
    return cart.some((item) => item.barcode === barcode);
  }

  /** Returns { ok, errors } so the form can show messages under each field. */
  function addProduct(form) {
    const result = validateProductForm(form);
    if (!result.ok) return { ok: false, errors: result.errors };
    const product = result.product;

    // Duplicate check uses the HashTable — O(1) average.
    const existing = productTable().get(product.barcode);
    if (existing !== null) {
      return { ok: false, errors: { barcode: `Barcode already used by "${existing.name}".` } };
    }

    productTable().insert(product.barcode, product);
    stockHeap().insert(product.barcode, product.stock);
    logDSA('HashTable', `insert("${product.barcode}")`, `${product.name} · load ${productTable().loadFactor().toFixed(2)}`);
    logDSA('MinHeap', `insert("${product.barcode}", ${product.stock})`, `heap size ${stockHeap().size()}`);

    setProducts((prev) => [...prev, product]);
    notify('success', 'Product added', product.name);
    return { ok: true };
  }

  function editProduct(originalBarcode, form) {
    const result = validateProductForm(form);
    if (!result.ok) return { ok: false, errors: result.errors };
    const updated = result.product;

    const original = productTable().get(originalBarcode);
    if (original === null) {
      return { ok: false, errors: { name: 'This product no longer exists.' } };
    }

    if (updated.barcode !== originalBarcode) {
      if (productTable().has(updated.barcode)) {
        return { ok: false, errors: { barcode: `Barcode already used by "${productTable().get(updated.barcode).name}".` } };
      }
      if (isInCart(originalBarcode)) {
        return { ok: false, errors: { barcode: 'Remove this item from the POS cart before changing its barcode.' } };
      }
      // Barcode changed: the key changed, so remove the old entry and insert a new one.
      productTable().remove(originalBarcode);
      stockHeap().remove(originalBarcode);
      productTable().insert(updated.barcode, updated);
      stockHeap().insert(updated.barcode, updated.stock);
      logDSA('HashTable', `remove("${originalBarcode}") + insert("${updated.barcode}")`, updated.name);
      logDSA('MinHeap', `remove + insert("${updated.barcode}", ${updated.stock})`, 'barcode changed');
    } else {
      productTable().update(originalBarcode, updated);
      stockHeap().updateKey(originalBarcode, updated.stock);
      logDSA('HashTable', `update("${originalBarcode}")`, updated.name);
      logDSA('MinHeap', `updateKey("${originalBarcode}", ${updated.stock})`, `stock ${original.stock} → ${updated.stock}`);
    }

    setProducts((prev) => prev.map((p) => (p.barcode === originalBarcode ? updated : p)));
    notify('success', 'Product updated', updated.name);
    return { ok: true };
  }

  function deleteProduct(barcode) {
    const product = productTable().get(barcode);
    if (product === null) return false;
    if (isInCart(barcode)) {
      notify('error', 'Item is in the cart', 'Remove it from the POS cart before deleting it.');
      return false;
    }
    productTable().remove(barcode);
    stockHeap().remove(barcode);
    logDSA('HashTable', `remove("${barcode}")`, product.name);
    logDSA('MinHeap', `remove("${barcode}")`, `heap size ${stockHeap().size()}`);

    setProducts((prev) => prev.filter((p) => p.barcode !== barcode));
    notify('success', 'Product deleted', product.name);
    return true;
  }

  /** Returns { ok, error }. */
  function restockProduct(barcode, qtyInput) {
    const qtyResult = parseWholeQuantity(qtyInput, 'Restock quantity');
    if (!qtyResult.ok) return { ok: false, error: qtyResult.error };

    const product = productTable().get(barcode);
    if (product === null) return { ok: false, error: 'Product not found.' };

    const updated = { ...product, stock: product.stock + qtyResult.value };
    productTable().update(barcode, updated);
    stockHeap().updateKey(barcode, updated.stock);
    logDSA('MinHeap', `updateKey("${barcode}", ${updated.stock})`, `${product.name}: ${product.stock} → ${updated.stock} (restock)`);

    setProducts((prev) => prev.map((p) => (p.barcode === barcode ? updated : p)));
    notify('success', 'Restocked', `${product.name}: now ${updated.stock} in stock`);
    return { ok: true };
  }

  // =============================================================
  //  SETTINGS
  // =============================================================

  function resetDemoData() {
    const fresh = createSampleProducts();
    dataRef.current = buildDataStructures(fresh);
    cartStack.clear();
    setProducts(fresh);
    setSales([]);
    setCart([]);
    logDSA('HashTable', 'rebuild', `${fresh.length} products · capacity ${dataRef.current.productTable.capacity}`);
    logDSA('MinHeap', 'rebuild', `lowest: ${getNameSafe(dataRef.current)}`);
    notify('success', 'Demo data restored', 'Products reset and sales history cleared.');
  }

  function getNameSafe(structures) {
    const top = structures.stockHeap.peek();
    return top ? structures.productTable.get(top.key).name : 'none';
  }

  function clearSalesHistory() {
    setSales([]);
    notify('success', 'Sales history cleared');
  }

  function updateStoreName(name) {
    const trimmed = String(name ?? '').trim();
    if (trimmed === '') {
      notify('error', 'Store name cannot be blank');
      return false;
    }
    setSettings((prev) => ({ ...prev, storeName: trimmed.slice(0, 50) }));
    notify('success', 'Store name saved');
    return true;
  }

  const value = {
    // data
    products,
    sales,
    settings,
    cart,
    notifications,
    dsaLog,
    // data structures (exposed for the DSA Inspector page)
    productTable: dataRef.current.productTable,
    stockHeap: dataRef.current.stockHeap,
    cartStack,
    // read helpers
    getLowestStockProduct,
    getProductsByUrgency,
    getLowStockProducts,
    peekProduct,
    // POS
    lookupBarcode,
    addToCart,
    changeCartQty,
    removeFromCart,
    clearCart,
    undoLastAction,
    checkout,
    // inventory
    addProduct,
    editProduct,
    deleteProduct,
    restockProduct,
    // settings & misc
    resetDemoData,
    clearSalesHistory,
    updateStoreName,
    notify,
    dismissNotification,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Hook used by pages/components: const { products } = useStore(); */
export function useStore() {
  const context = useContext(StoreContext);
  if (context === null) {
    throw new Error('useStore must be used inside <StoreProvider>');
  }
  return context;
}
