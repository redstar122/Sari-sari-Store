/**
 * ============================================================
 *  CUSTOM STACK  (Linked-list based, LIFO)
 * ============================================================
 *  Used for: UNDO in the POS cart.
 *  Every cart action (add, +1, -1, remove/void, clear) is pushed
 *  as a record. Undo pops the most recent record and reverses it.
 *
 *  Like a stack of plates: the LAST action added is the FIRST one
 *  removed (Last-In, First-Out).
 *
 *  We use our own linked nodes instead of Array.push()/Array.pop(),
 *  so every operation below is written by hand and is O(1).
 * ============================================================
 */

/** One plate in the stack. */
class StackNode {
  constructor(value) {
    this.value = value; // the cart action record
    this.next = null; // the node BELOW this one
  }
}

export default class Stack {
  constructor() {
    this.top = null; // the most recent item
    this.length = 0;
  }

  /** PUSH: put a new item on top. O(1). */
  push(value) {
    const node = new StackNode(value);
    node.next = this.top; // the old top is now below the new node
    this.top = node;
    this.length++;
  }

  /**
   * POP: remove and return the top item. O(1).
   * Returns null when the stack is empty (no crash on "pop from empty stack").
   */
  pop() {
    if (this.isEmpty()) return null;
    const value = this.top.value;
    this.top = this.top.next; // the item below becomes the new top
    this.length--;
    return value;
  }

  /** PEEK: look at the top item without removing it. O(1). */
  peek() {
    if (this.isEmpty()) return null;
    return this.top.value;
  }

  /** IS EMPTY: true when there is nothing to undo. O(1). */
  isEmpty() {
    return this.top === null;
  }

  size() {
    return this.length;
  }

  /** Remove everything (done after a successful checkout). O(1). */
  clear() {
    this.top = null;
    this.length = 0;
  }

  /** Returns the items from TOP to BOTTOM (for display only). O(k). */
  toArray() {
    const items = [];
    let current = this.top;
    while (current !== null) {
      items.push(current.value);
      current = current.next;
    }
    return items;
  }
}
