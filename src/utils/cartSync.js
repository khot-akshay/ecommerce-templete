/**
 * Cart Sync Utility
 * Handles merging local cart with backend cart
 */

/**
 * Merge local cart with backend cart
 * - Combines items from both sources
 * - Handles duplicates by summing quantities
 * - Returns merged cart array
 * 
 * @param {Array} localCart - Local cart items from Redux
 * @param {Array} backendCart - Cart items from backend API
 * @returns {Array} Merged cart items
 */
export const mergeCarts = (localCart = [], backendCart = []) => {
  // Create a map to track products by ID
  const cartMap = new Map();

  // First, add all backend cart items
  backendCart.forEach((item) => {
    const productId = item.product_id || item.id;
    if (productId) {
      cartMap.set(productId, {
        id: productId,
        name: item.name || item.product_name || "",
        price: item.price || item.price_per_sqft || 0,
        special_price: item.special_price || item.price || 0,
        on_discount: item.on_discount || false,
        primary_image: item.primary_image || item.image || null,
        qty: item.quantity || item.qty || 1,
        // Calculate sum
        sum: (item.on_discount ? (item.special_price || item.price) : (item.price || item.price_per_sqft)) * (item.quantity || item.qty || 1),
      });
    }
  });

  // Then, merge local cart items
  localCart.forEach((item) => {
    const productId = item.id;
    if (productId) {
      if (cartMap.has(productId)) {
        // Product exists in both - combine quantities
        const existing = cartMap.get(productId);
        const combinedQty = existing.qty + (item.qty || 1);
        cartMap.set(productId, {
          ...existing,
          qty: combinedQty,
          sum: (item.on_discount ? item.special_price : item.price) * combinedQty,
        });
      } else {
        // New product from local cart
        cartMap.set(productId, {
          id: item.id,
          name: item.name || "",
          price: item.price || 0,
          special_price: item.special_price || item.price || 0,
          on_discount: item.on_discount || false,
          primary_image: item.primary_image || null,
          qty: item.qty || 1,
          sum: item.sum || (item.on_discount ? item.special_price : item.price) * (item.qty || 1),
        });
      }
    }
  });

  // Convert map to array
  return Array.from(cartMap.values());
};

/**
 * Transform backend cart items to local cart format
 * @param {Array} backendCart - Cart items from backend
 * @returns {Array} Transformed cart items
 */
export const transformBackendCartToLocal = (backendCart = []) => {
  return backendCart.map((item) => ({
    id: item.product_id || item.id,
    name: item.name || item.product_name || "",
    price: item.price || item.price_per_sqft || 0,
    special_price: item.special_price || item.price || 0,
    on_discount: item.on_discount || false,
    primary_image: item.primary_image || item.image || null,
    qty: item.quantity || item.qty || 1,
    sum: (item.on_discount ? (item.special_price || item.price) : (item.price || item.price_per_sqft)) * (item.quantity || item.qty || 1),
  }));
};

/**
 * Calculate total cart count from cart items
 * @param {Array} cartItems - Cart items
 * @returns {number} Total quantity
 */
export const calculateCartCount = (cartItems = []) => {
  return cartItems.reduce((total, item) => total + (item.qty || 1), 0);
};

