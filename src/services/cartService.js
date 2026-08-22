/**
 * Cart API Service
 * Handles all cart-related API operations
 */
import axiosInstance from "@/config/service/axios";

/**
 * Fetch user's cart from backend
 * @returns {Promise<Array>} Cart items from backend
 */
export const fetchCart = async () => {
  try {
    // Current backend returns cart items grouped by 'spaces'
    const response = await axiosInstance.get(`/v1/product-spaces/get-all?type=space`);
    if (response.data.success) {
      // Flatten products from all spaces into a single list
      const apiSpaces = response?.data?.data?.spaces || [];
      const allCartProducts = apiSpaces.reduce((acc, space) => {
        const spaceProducts = (space.products || []).map(p => ({
          ...p,
          spaceId: space.id,
          spaceName: space.name
        }));
        return [...acc, ...spaceProducts];
      }, []);
      
      return allCartProducts;
    }
    return [];
  } catch (error) {
    console.error("Error fetching cart from backend:", error);
    // Return empty array if API fails
    return [];
  }
};

/**
 * Add item to backend cart
 * @param {Object} product - Product to add
 * @param {number} quantity - Quantity to add
 * @returns {Promise<boolean>} Success status
 */
export const addToCartAPI = async (product, quantity = 1) => {
  try {
    const response = await axiosInstance.post(`/v1/product-spaces/add`, {
      product_ids: Array.isArray(product?.id) ? product.id : [product.id],
      quantity: quantity,
      space_id: product.spaceId || null,
    });
    return response.data.success || false;
  } catch (error) {
    console.error("Error adding to cart API:", error);
    return false;
  }
};

/**
 * Update cart item quantity in backend
 * @param {number} productId - Product ID
 * @param {number} quantity - New quantity
 * @returns {Promise<boolean>} Success status
 */
export const updateCartAPI = async (productId, quantity) => {
  try {
    const response = await axiosInstance.put(`/v1/cart/update`, {
      product_id: productId,
      quantity: quantity,
    });
    return response.data.success || false;
  } catch (error) {
    console.error("Error updating cart API:", error);
    return false;
  }
};

/**
 * Remove item from backend cart
 * @param {number} productId - Product ID to remove
 * @returns {Promise<boolean>} Success status
 */
export const removeFromCartAPI = async (productId) => {
  try {
    const response = await axiosInstance.delete(`/v1/cart/remove`, {
      data: { product_id: productId },
    });
    return response.data.success || false;
  } catch (error) {
    console.error("Error removing from cart API:", error);
    return false;
  }
};

/**
 * Sync local cart items to backend
 * @param {Array} localCartItems - Local cart items from Redux
 * @returns {Promise<boolean>} Success status
 */
export const syncLocalCartToBackend = async (localCartItems) => {
  try {
    // If no local items, nothing to sync
    if (!localCartItems || localCartItems.length === 0) {
      return true;
    }

    // Prepare items for sync
    const itemsToSync = localCartItems.map((item) => ({
      product_id: item.id,
      quantity: item.qty || 1,
    }));

    const response = await axiosInstance.post(`/v1/cart/sync`, {
      items: itemsToSync,
    });

    return response.data.success || false;
  } catch (error) {
    console.error("Error syncing cart to backend:", error);
    return false;
  }
};

/**
 * Get cart count from backend
 * @returns {Promise<number>} Cart count
 */
export const getCartCount = async () => {
  try {
    const response = await axiosInstance.get(`/v1/cart/count`);
    if (response.data.success) {
      return response.data.data?.count || 0;
    }
    return 0;
  } catch (error) {
    console.error("Error fetching cart count:", error);
    return 0;
  }
};

