/**
 * Custom hook for cart synchronization
 * Handles merging local cart with backend cart on login
 */
import { useDispatch, useSelector } from "react-redux";
import { actions as cartActions } from "@/store/cart";
import { incrementCount, resetCount } from "@/store/cartcount";
import { fetchCart, syncLocalCartToBackend } from "@/services/cartService";
import { calculateCartCount, mergeCarts, transformBackendCartToLocal } from "@/utils/cartSync";

export const useCartSync = () => {
  const dispatch = useDispatch();
  const localCart = useSelector((state) => state.cartlist?.data || []);
  const isLoggedIn = useSelector((state) => state.userAccount?.isLogin || false);
  const accessToken = useSelector((state) => state.userAccount?.accessToken);

  /**
   * Sync cart after login
   * 1. Fetch backend cart
   * 2. Merge local (guest) cart with backend cart
   * 3. Sync merged cart to backend (if local items exist)
   * 4. Update Redux store with merged cart (preserves guest items)
   * 5. Store merged cart in localStorage (via redux-persist)
   */
  const syncCartOnLogin = async () => {
    try {
      // Check if user is logged in (check both Redux and localStorage)
      const token = localStorage.getItem('accessToken');
      if (!token && !isLoggedIn && !accessToken) {
        console.log("User not logged in, skipping cart sync");
        return;
      }

      // Fetch backend cart first
      const backendCart = await fetchCart();
      
      // Transform backend cart to local format
      const transformedBackendCart = transformBackendCartToLocal(backendCart);

      // Merge local (guest) cart with backend cart
      // This preserves guest cart items and merges with server cart
      const mergedCart = mergeCarts(localCart, transformedBackendCart);

      console.log("Merged cart:", {
        localCartCount: localCart.length,
        backendCartCount: transformedBackendCart.length,
        mergedCartCount: mergedCart.length
      });

      // If there are local cart items, sync them to backend
      if (localCart.length > 0) {
        const syncSuccess = await syncLocalCartToBackend(localCart);
        if (syncSuccess) {
          console.log("Local cart items synced to backend successfully");
          // Fetch updated cart from backend after sync to get latest data
          const updatedBackendCart = await fetchCart();
          const updatedTransformedCart = transformBackendCartToLocal(updatedBackendCart);
          
          // Merge again with updated backend cart to ensure we have latest data
          const finalMergedCart = mergeCarts(localCart, updatedTransformedCart);
          
          // Update Redux with merged cart (this will be persisted to localStorage by redux-persist)
          updateReduxCart(finalMergedCart);
          
          return finalMergedCart;
        } else {
          console.warn("Failed to sync local cart to backend, but keeping merged cart");
          // Even if sync fails, update with merged cart so user doesn't lose their items
          updateReduxCart(mergedCart);
          return mergedCart;
        }
      }

      // If no local cart items, just update with backend cart
      // This will be persisted to localStorage by redux-persist
      updateReduxCart(transformedBackendCart);

      return transformedBackendCart;
    } catch (error) {
      console.error("Error syncing cart on login:", error);
      // If sync fails, keep local cart so user doesn't lose their items
      updateReduxCart(localCart);
      return localCart;
    }
  };


  /**
   * Helper function to update Redux cart and count
   */
  const updateReduxCart = (cartItems) => {
    if (cartItems && cartItems.length > 0) {
      dispatch(cartActions.updateCart(cartItems));
      const cartCount = calculateCartCount(cartItems);
      dispatch(resetCount());
      if (cartCount > 0) {
        dispatch(incrementCount(cartCount));
      }
    } else {
      // If server cart is empty, clear Redux cart
      dispatch(cartActions.clearCart());
      dispatch(resetCount());
    }
  };

  /**
   * Check if user has local cart items (guest cart)
   * @returns {boolean}
   */
  const hasLocalCart = () => {
    return localCart && localCart.length > 0;
  };

  return {
    syncCartOnLogin,
    hasLocalCart,
    localCart,
    isLoggedIn,
  };
};

