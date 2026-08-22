/**
 * Custom hook for space synchronization
 * Handles merging local spaces with backend spaces on login
 */
import { useSelector, useDispatch } from "react-redux";
import { syncLocalSpacesToBackend, addProductsToSpaceAPI } from "@/services/spaceService";
import { getGuestSpaces, clearGuestSpaces } from "@/utils/spaceStorage";
import { actions as cartActions } from "@/store/cart";

export const useSpaceSync = () => {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => state.userAccount?.isLogin || false);
  const accessToken = useSelector((state) => state.userAccount?.accessToken);
  const localCart = useSelector((state) => state.cartlist?.data || []);

  /**
   * Sync spaces after login
   * 1. Get guest spaces from localStorage
   * 2. Sync them to backend
   * 3. Update cart items with new space IDs
   * 4. Sync products to backend spaces
   * 5. Clear localStorage after successful sync
   * @returns {Promise<Object>} { syncedSpaces, spaceIdMapping }
   */
  const syncSpacesOnLogin = async () => {
    try {
      // Check if user is logged in (check both Redux and localStorage)
      const token = localStorage.getItem('accessToken');
      if (!token && !isLoggedIn && !accessToken) {
        console.log("User not logged in, skipping space sync");
        return { syncedSpaces: [], spaceIdMapping: {} };
      }

      // Get guest spaces from localStorage
      const guestSpaces = getGuestSpaces();
      
      if (guestSpaces.length === 0) {
        console.log("No guest spaces to sync");
        return { syncedSpaces: [], spaceIdMapping: {} };
      }

      // Sync guest spaces to backend
      const { syncedSpaces, spaceIdMapping } = await syncLocalSpacesToBackend(guestSpaces);
      
      if (syncedSpaces.length > 0) {
        console.log(`Successfully synced ${syncedSpaces.length} spaces to backend`, spaceIdMapping);
        
        // Update Redux cart items with new space IDs
        updateCartItemsWithNewSpaceIds(spaceIdMapping);
        
        // Sync products to backend spaces
        await syncProductsToSpaces(spaceIdMapping);
        
        // Clear guest spaces from localStorage after successful sync
        clearGuestSpaces();
      }

      return { syncedSpaces, spaceIdMapping };
    } catch (error) {
      console.error("Error syncing spaces on login:", error);
      // Don't clear localStorage if sync fails - user can try again
      return { syncedSpaces: [], spaceIdMapping: {} };
    }
  };

  /**
   * Update cart items with new backend space IDs
   * @param {Object} spaceIdMapping - Mapping of old space ID to new backend space ID
   */
  const updateCartItemsWithNewSpaceIds = (spaceIdMapping) => {
    if (!localCart || localCart.length === 0 || !spaceIdMapping || Object.keys(spaceIdMapping).length === 0) {
      return;
    }

    const updatedCart = localCart.map((item) => {
      let newSpaceId = null;
      
      // Try to find new space ID by old spaceId
      if (item.spaceId && spaceIdMapping[item.spaceId]) {
        newSpaceId = spaceIdMapping[item.spaceId];
      }
      // Try to find new space ID by spaceName
      else if (item.spaceName && spaceIdMapping[item.spaceName]) {
        newSpaceId = spaceIdMapping[item.spaceName];
      }
      // Try to find by tempId format (temp_xxx)
      else if (item.spaceId && item.spaceId.toString().startsWith('temp_')) {
        // Check if any mapping key matches this tempId
        const matchingKey = Object.keys(spaceIdMapping).find(key => 
          key === item.spaceId || key === item.spaceName
        );
        if (matchingKey) {
          newSpaceId = spaceIdMapping[matchingKey];
        }
      }
      
      if (newSpaceId) {
        return {
          ...item,
          spaceId: newSpaceId,
          spaceName: item.spaceName, // Keep space name for reference
        };
      }
      
      return item;
    });

    // Update Redux cart with new space IDs
    if (JSON.stringify(updatedCart) !== JSON.stringify(localCart)) {
      dispatch(cartActions.updateCart(updatedCart));
      console.log("Updated cart items with new space IDs", spaceIdMapping);
    }
  };

  /**
   * Sync products to backend spaces
   * Groups products by space and adds them to the backend space
   * @param {Object} spaceIdMapping - Mapping of old space ID to new backend space ID
   */
  const syncProductsToSpaces = async (spaceIdMapping) => {
    if (!localCart || localCart.length === 0 || !spaceIdMapping || Object.keys(spaceIdMapping).length === 0) {
      return;
    }

    // Group products by space ID
    const productsBySpace = {};
    
    localCart.forEach((item) => {
      let spaceId = null;
      
      // Find the new backend space ID for this item
      if (item.spaceId && spaceIdMapping[item.spaceId]) {
        spaceId = spaceIdMapping[item.spaceId];
      } else if (item.spaceName && spaceIdMapping[item.spaceName]) {
        spaceId = spaceIdMapping[item.spaceName];
      }
      
      if (spaceId && item.id) {
        if (!productsBySpace[spaceId]) {
          productsBySpace[spaceId] = [];
        }
        // Add product ID if not already in the array
        if (!productsBySpace[spaceId].includes(item.id)) {
          productsBySpace[spaceId].push(item.id);
        }
      }
    });

    // Sync products to each space
    const syncPromises = Object.entries(productsBySpace).map(async ([spaceId, productIds]) => {
      if (productIds.length > 0) {
        try {
          const success = await addProductsToSpaceAPI(Number(spaceId), productIds);
          if (success) {
            console.log(`Synced ${productIds.length} products to space ${spaceId}`);
          } else {
            console.warn(`Failed to sync products to space ${spaceId}`);
          }
        } catch (error) {
          console.error(`Error syncing products to space ${spaceId}:`, error);
        }
      }
    });

    await Promise.all(syncPromises);
  };

  /**
   * Check if user has guest spaces
   * @returns {boolean}
   */
  const hasGuestSpaces = () => {
    const guestSpaces = getGuestSpaces();
    return guestSpaces && guestSpaces.length > 0;
  };

  return {
    syncSpacesOnLogin,
    hasGuestSpaces,
  };
};

