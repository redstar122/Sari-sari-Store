/**
 * ============================================================
 *  CUSTOM HASH TABLE  (Separate Chaining)
 * ============================================================
 *  Used for: barcode → product lookup in the POS and Inventory.
 *
 *  How it works:
 *   1. hash(key) turns a barcode string into a bucket index.
 *   2. Every bucket holds a singly LINKED LIST of HashNode objects.
 *      If two barcodes land in the same bucket (a "collision"),
 *      they are simply chained together in that bucket's list.
 *   3. When the load factor (count / capacity) goes above 0.75,
 *      the table DOUBLES its capacity and RE-HASHES every node,
 *      so chains stay short and lookups stay O(1) on average.
 *
 *  We do NOT use JavaScript's Map, Set or plain objects as the
 *  storage. The only built-in used is a plain array of buckets.
 * ============================================================
 */

/** One entry in a bucket's linked list. */
class HashNode {
  constructor(key, value) {
    this.key = key; // the barcode (string)
    this.value = value; // the product object
    this.next = null; // pointer to the next node in the same bucket
  }
}

export default class HashTable {
  /**
   * @param {number} initialCapacity number of buckets to start with
   */
  constructor(initialCapacity = 8) {
    this.capacity = initialCapacity; // number of buckets
    this.count = 0; // number of stored key/value pairs
    this.buckets = this.createEmptyBuckets(initialCapacity);
    this.MAX_LOAD_FACTOR = 0.75;
    this.resizeCount = 0; // how many times we have resized (for the DSA Inspector)
  }

  /** Creates an array of `size` empty buckets (null = empty linked list). */
  createEmptyBuckets(size) {
    const buckets = [];
    for (let i = 0; i < size; i++) {
      buckets[i] = null;
    }
    return buckets;
  }

  /**
   * HASH FUNCTION — polynomial rolling hash.
   *   h = (h * 31 + charCode) mod capacity, for every character.
   * Taking the modulo at every step keeps the number small (no overflow).
   * 31 is a small prime, which spreads similar barcodes across buckets.
   * Time: O(L) where L = length of the barcode (13 digits → constant).
   */
  hash(key) {
    const text = String(key);
    let hashValue = 0;
    for (let i = 0; i < text.length; i++) {
      hashValue = (hashValue * 31 + text.charCodeAt(i)) % this.capacity;
    }
    return hashValue;
  }

  /** Load factor = how full the table is. */
  loadFactor() {
    return this.count / this.capacity;
  }

  /** Number of stored items. */
  size() {
    return this.count;
  }

  /**
   * Walks the linked list of the key's bucket and returns the node, or null.
   * Average O(1) because chains are short; worst O(n) if every key collides.
   */
  findNode(key) {
    const index = this.hash(key);
    let current = this.buckets[index];
    while (current !== null) {
      if (current.key === key) return current;
      current = current.next;
    }
    return null;
  }

  /**
   * INSERT a new key/value pair.
   * Returns false (and changes nothing) if the key already exists,
   * which is how the app prevents DUPLICATE BARCODES.
   * Average O(1). Occasionally O(n) when a resize happens.
   */
  insert(key, value) {
    if (this.findNode(key) !== null) {
      return false; // duplicate key
    }

    const index = this.hash(key);
    const newNode = new HashNode(key, value);

    // Insert at the HEAD of the bucket's linked list — O(1).
    newNode.next = this.buckets[index];
    this.buckets[index] = newNode;
    this.count++;

    // Too full? Grow and rehash so chains stay short.
    if (this.loadFactor() > this.MAX_LOAD_FACTOR) {
      this.resize(this.capacity * 2);
    }
    return true;
  }

  /**
   * GET the value stored for a key, or null if the key is not found.
   * This is what the POS uses when the cashier scans a barcode.
   * Average O(1).
   */
  get(key) {
    const node = this.findNode(key);
    return node === null ? null : node.value;
  }

  /** True if the key exists. Average O(1). */
  has(key) {
    return this.findNode(key) !== null;
  }

  /**
   * UPDATE the value of an existing key (e.g. new stock or price).
   * Returns false if the key does not exist. Average O(1).
   */
  update(key, newValue) {
    const node = this.findNode(key);
    if (node === null) return false;
    node.value = newValue;
    return true;
  }

  /**
   * REMOVE a key from the table by unlinking its node from the chain.
   * Returns true if something was removed. Average O(1).
   */
  remove(key) {
    const index = this.hash(key);
    let previous = null;
    let current = this.buckets[index];

    while (current !== null) {
      if (current.key === key) {
        if (previous === null) {
          // Removing the first node: the bucket now starts at the next node.
          this.buckets[index] = current.next;
        } else {
          // Skip over the current node.
          previous.next = current.next;
        }
        this.count--;
        return true;
      }
      previous = current;
      current = current.next;
    }
    return false; // key was not in the table
  }

  /**
   * RESIZE + REHASH.
   * The bucket index depends on the capacity (hash uses "mod capacity"),
   * so after changing the capacity EVERY node must be placed again.
   * Time: O(n).
   */
  resize(newCapacity) {
    const oldBuckets = this.buckets;
    this.capacity = newCapacity;
    this.buckets = this.createEmptyBuckets(newCapacity);
    this.count = 0;

    for (let i = 0; i < oldBuckets.length; i++) {
      let current = oldBuckets[i];
      while (current !== null) {
        const index = this.hash(current.key); // new index with new capacity
        const node = new HashNode(current.key, current.value);
        node.next = this.buckets[index];
        this.buckets[index] = node;
        this.count++;
        current = current.next;
      }
    }
    this.resizeCount++;
  }

  /** Returns all values by walking every bucket and chain. O(n + capacity). */
  values() {
    const result = [];
    for (let i = 0; i < this.buckets.length; i++) {
      let current = this.buckets[i];
      while (current !== null) {
        result.push(current.value);
        current = current.next;
      }
    }
    return result;
  }

  /** Returns all keys. O(n + capacity). */
  keys() {
    const result = [];
    for (let i = 0; i < this.buckets.length; i++) {
      let current = this.buckets[i];
      while (current !== null) {
        result.push(current.key);
        current = current.next;
      }
    }
    return result;
  }

  /** Removes everything and goes back to the starting capacity. */
  clear(initialCapacity = 8) {
    this.capacity = initialCapacity;
    this.count = 0;
    this.buckets = this.createEmptyBuckets(initialCapacity);
  }

  // ----------------------------------------------------------
  //  Helpers for the DSA Inspector page (visualisation only)
  // ----------------------------------------------------------

  /**
   * Explains, step by step, what get(key) does:
   * which bucket it hashed to and which keys it compared along the chain.
   */
  traceLookup(key) {
    const index = this.hash(key);
    const comparedKeys = [];
    let current = this.buckets[index];
    while (current !== null) {
      comparedKeys.push(current.key);
      if (current.key === key) {
        return { bucketIndex: index, comparedKeys, found: true, value: current.value };
      }
      current = current.next;
    }
    return { bucketIndex: index, comparedKeys, found: false, value: null };
  }

  /** Returns each bucket as a list of { key, value } (head → tail). */
  getBucketSnapshot() {
    const snapshot = [];
    for (let i = 0; i < this.buckets.length; i++) {
      const chain = [];
      let current = this.buckets[i];
      while (current !== null) {
        chain.push({ key: current.key, value: current.value });
        current = current.next;
      }
      snapshot.push(chain);
    }
    return snapshot;
  }
}
