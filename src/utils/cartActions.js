/**
 * Cart action records that are pushed onto the custom Stack.
 *
 * Every record remembers enough information to be REVERSED later:
 *   ADD / INCREASE / DECREASE → { barcode, prevQty, newQty }
 *   REMOVE (void one item)    → { item, index }
 *   CLEAR (void whole cart)   → { items }
 *
 * reverseCartAction() is a pure function: it receives the current cart
 * and the popped record, and returns the cart as it was BEFORE that action.
 */

export const CART_ACTION = {
  ADD: 'ADD',
  INCREASE: 'INCREASE',
  DECREASE: 'DECREASE',
  REMOVE: 'REMOVE',
  CLEAR: 'CLEAR',
};

export function reverseCartAction(cart, action) {
  switch (action.type) {
    case CART_ACTION.ADD:
    case CART_ACTION.INCREASE:
    case CART_ACTION.DECREASE:
      // The item was not in the cart before → take it out completely.
      if (action.prevQty === 0) {
        return cart.filter((item) => item.barcode !== action.barcode);
      }
      // Otherwise put the old quantity back.
      return cart.map((item) =>
        item.barcode === action.barcode ? { ...item, qty: action.prevQty } : item,
      );

    case CART_ACTION.REMOVE: {
      // Put the removed item back at the same row position.
      const restored = cart.slice();
      restored.splice(action.index, 0, action.item);
      return restored;
    }

    case CART_ACTION.CLEAR:
      return action.items.slice();

    default:
      return cart;
  }
}

/** Human-readable description of an action, e.g. "Added Kopiko ×1". */
export function describeCartAction(action) {
  switch (action.type) {
    case CART_ACTION.ADD:
      return `Added ${action.name} ×${action.newQty - action.prevQty}`;
    case CART_ACTION.INCREASE:
      return `Increased ${action.name} to ×${action.newQty}`;
    case CART_ACTION.DECREASE:
      return `Decreased ${action.name} to ×${action.newQty}`;
    case CART_ACTION.REMOVE:
      return `Removed ${action.item.name} ×${action.item.qty}`;
    case CART_ACTION.CLEAR:
      return `Cleared cart (${action.items.length} item${action.items.length === 1 ? '' : 's'})`;
    default:
      return 'Unknown action';
  }
}

/** Sum of price × qty for all cart rows. */
export function computeCartTotal(cart) {
  let total = 0;
  for (const item of cart) {
    total += item.price * item.qty;
  }
  return Math.round(total * 100) / 100;
}

export function countCartUnits(cart) {
  let units = 0;
  for (const item of cart) units += item.qty;
  return units;
}
