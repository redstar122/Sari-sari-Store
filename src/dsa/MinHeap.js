import HashTable from './HashTable.js';

/**
 * ============================================================
 *  CUSTOM MIN-HEAP  (with a position map for updateKey)
 * ============================================================
 *  Used for: Low-Stock Alerts. The product with the LOWEST stock
 *  is always at index 0, so peek() is O(1).
 *
 *  Storage: a plain array laid out as a complete binary tree.
 *    For the element at index i:
 *      parent      = floor((i - 1) / 2)
 *      left child  = 2i + 1
 *      right child = 2i + 2
 *
 *  Each element looks like: { key: barcode, priority: stockQuantity }
 *
 *  Position map: when a product is sold, its stock (priority) changes
 *  and it must move inside the heap. To find WHERE it is without an
 *  O(n) scan, we keep  barcode → index  in our OWN custom HashTable.
 *  Every time two elements swap, the position map is updated too.
 *  This makes updateKey() O(log n) instead of rebuilding the heap.
 * ============================================================
 */
export default class MinHeap {
  constructor() {
    this.heap = []; // array representation of the tree
    this.positionMap = new HashTable(16); // barcode → index in this.heap
  }

  size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  contains(key) {
    return this.positionMap.has(key);
  }

  parentIndex(i) {
    return Math.floor((i - 1) / 2);
  }

  leftChildIndex(i) {
    return 2 * i + 1;
  }

  rightChildIndex(i) {
    return 2 * i + 2;
  }

  /**
   * Should the element at index i be ABOVE the element at index j?
   * Lower stock wins. If stock is equal, the smaller barcode wins
   * so the order is always predictable (a "tie-breaker").
   */
  isSmaller(i, j) {
    const a = this.heap[i];
    const b = this.heap[j];
    if (a.priority !== b.priority) return a.priority < b.priority;
    return a.key < b.key;
  }

  /** Swap two elements AND keep the position map correct. O(1) average. */
  swap(i, j) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
    this.positionMap.update(this.heap[i].key, i);
    this.positionMap.update(this.heap[j].key, j);
  }

  /**
   * HEAPIFY UP (a.k.a. bubble up / sift up)
   * Moves the element at index i UP while it is smaller than its parent.
   * O(log n) — at most one swap per level of the tree.
   */
  heapifyUp(index) {
    let i = index;
    while (i > 0) {
      const parent = this.parentIndex(i);
      if (this.isSmaller(i, parent)) {
        this.swap(i, parent);
        i = parent;
      } else {
        break; // heap property is satisfied
      }
    }
  }

  /**
   * HEAPIFY DOWN (a.k.a. bubble down / sift down)
   * Moves the element at index i DOWN while one of its children is smaller.
   * Always swaps with the SMALLER child. O(log n).
   */
  heapifyDown(index) {
    let i = index;
    const n = this.heap.length;
    while (true) {
      const left = this.leftChildIndex(i);
      const right = this.rightChildIndex(i);
      let smallest = i;

      if (left < n && this.isSmaller(left, smallest)) smallest = left;
      if (right < n && this.isSmaller(right, smallest)) smallest = right;

      if (smallest === i) break; // both children are bigger — done

      this.swap(i, smallest);
      i = smallest;
    }
  }

  /**
   * INSERT a new product into the heap. O(log n).
   * Put it at the end of the array, then heapifyUp to its correct place.
   * Returns false if the key is already in the heap.
   */
  insert(key, priority) {
    if (this.positionMap.has(key)) return false;

    this.heap.push({ key, priority });
    const lastIndex = this.heap.length - 1;
    this.positionMap.insert(key, lastIndex);
    this.heapifyUp(lastIndex);
    return true;
  }

  /**
   * PEEK at the lowest-stock product without removing it. O(1).
   * Returns null if the heap is empty.
   */
  peek() {
    if (this.isEmpty()) return null;
    return { key: this.heap[0].key, priority: this.heap[0].priority };
  }

  /**
   * EXTRACT MIN: remove and return the lowest-stock product. O(log n).
   *  1. Save the root (the minimum).
   *  2. Move the LAST element to the root.
   *  3. heapifyDown from the root to fix the order.
   */
  extractMin() {
    if (this.isEmpty()) return null;

    const min = this.heap[0];
    const last = this.heap.pop();
    this.positionMap.remove(min.key);

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.positionMap.update(last.key, 0);
      this.heapifyDown(0);
    }
    return { key: min.key, priority: min.priority };
  }

  /**
   * UPDATE KEY: change a product's stock and move it to the right place.
   *  - Uses the position map to find the element in O(1) (average).
   *  - Stock went DOWN  → it may need to move UP   → heapifyUp.
   *  - Stock went UP    → it may need to move DOWN → heapifyDown.
   * Time: O(log n). Returns false if the key is not in the heap.
   */
  updateKey(key, newPriority) {
    const index = this.positionMap.get(key);
    if (index === null) return false;

    const oldPriority = this.heap[index].priority;
    this.heap[index].priority = newPriority;

    if (newPriority < oldPriority) {
      this.heapifyUp(index);
    } else if (newPriority > oldPriority) {
      this.heapifyDown(index);
    }
    return true;
  }

  /**
   * REMOVE any product (e.g. when it is deleted from inventory). O(log n).
   * Swap it with the last element, pop it off, then fix the moved element
   * (it may need to go up OR down).
   */
  remove(key) {
    const index = this.positionMap.get(key);
    if (index === null) return false;

    const lastIndex = this.heap.length - 1;
    if (index !== lastIndex) {
      this.swap(index, lastIndex);
    }
    this.heap.pop();
    this.positionMap.remove(key);

    if (index < this.heap.length) {
      this.heapifyUp(index);
      this.heapifyDown(index);
    }
    return true;
  }

  /** Returns a copy of the internal array (for the DSA Inspector). */
  toArray() {
    const copy = [];
    for (let i = 0; i < this.heap.length; i++) {
      copy.push({ key: this.heap[i].key, priority: this.heap[i].priority });
    }
    return copy;
  }

  /**
   * Returns ALL items from lowest to highest stock WITHOUT changing this heap.
   * It copies the elements into a temporary heap and calls extractMin()
   * repeatedly (this is Heap Sort). O(n log n).
   * Used by the Low-Stock page to list items in "most urgent first" order.
   */
  getSortedItems() {
    const tempHeap = new MinHeap();
    for (let i = 0; i < this.heap.length; i++) {
      tempHeap.insert(this.heap[i].key, this.heap[i].priority);
    }
    const sorted = [];
    while (!tempHeap.isEmpty()) {
      sorted.push(tempHeap.extractMin());
    }
    return sorted;
  }

  clear() {
    this.heap = [];
    this.positionMap = new HashTable(16);
  }
}
