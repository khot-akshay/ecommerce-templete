/**
 * Space API Service
 * Handles all space-related API operations
 */
import axiosInstance from "@/config/service/axios";

/**
 * Create space on backend
 * @param {Object} spaceData - Space data { name, type }
 * @returns {Promise<Object|null>} Created space or null
 */
export const createSpaceAPI = async (spaceData) => {
  try {
    const response = await axiosInstance.post(`/v1/spaces/create`, {
      name: spaceData.name,
      type: spaceData.type || "space",
    });
    if (response.data.success) {
      return response.data.data || { id: response.data.data?.id, name: spaceData.name, type: spaceData.type };
    }
    return null;
  } catch (error) {
    console.error("Error creating space API:", error);
    return null;
  }
};

/**
 * Fetch user's spaces from backend
 * @param {string} type - Space type ('space' or 'wishlist')
 * @returns {Promise<Array>} Spaces from backend
 */
export const fetchSpacesAPI = async (type = "space") => {
  try {
    const response = await axiosInstance.get(`/v1/product-spaces/get-all?type=${type}`);
    if (response.data.success) {
      return response.data.data?.spaces || [];
    }
    return [];
  } catch (error) {
    console.error("Error fetching spaces API:", error);
    return [];
  }
};

/**
 * Sync local spaces to backend
 * @param {Array} localSpaces - Local spaces from localStorage
 * @returns {Promise<Object>} { syncedSpaces: Array, spaceIdMapping: Object } - Synced spaces and mapping of old tempId to new backend space ID
 */
export const syncLocalSpacesToBackend = async (localSpaces) => {
  if (!localSpaces || localSpaces.length === 0) {
    return { syncedSpaces: [], spaceIdMapping: {} };
  }

  const syncedSpaces = [];
  const spaceIdMapping = {}; // Maps old tempId/spaceId to new backend space ID
  
  for (const space of localSpaces) {
    try {
      const createdSpace = await createSpaceAPI({
        name: space.name,
        type: space.type || "space",
      });
      
      if (createdSpace && createdSpace.id) {
        syncedSpaces.push(createdSpace);
        
        // Map old space ID (tempId or id) to new backend space ID
        // Map by multiple keys to ensure we can find it
        const oldSpaceId = space.tempId || space.id;
        const spaceName = space.name;
        
        if (oldSpaceId) {
          spaceIdMapping[oldSpaceId] = createdSpace.id;
          // Also map as string in case it's stored as number
          spaceIdMapping[String(oldSpaceId)] = createdSpace.id;
        }
        
        // Map by name (important for cart items that only have spaceName)
        if (spaceName) {
          spaceIdMapping[spaceName] = createdSpace.id;
        }
        
        // If space has both id and tempId, map both
        if (space.id && space.tempId && space.id !== space.tempId) {
          spaceIdMapping[space.id] = createdSpace.id;
          spaceIdMapping[space.tempId] = createdSpace.id;
        }
      }
    } catch (error) {
      console.error(`Error syncing space "${space.name}":`, error);
      // Continue with other spaces even if one fails
    }
  }

  console.log("Space ID Mapping after sync:", spaceIdMapping);
  return { syncedSpaces, spaceIdMapping };
};

/**
 * Add products to a space on backend
 * @param {number} spaceId - Backend space ID
 * @param {Array} productIds - Array of product IDs to add
 * @returns {Promise<boolean>} Success status
 */
export const addProductsToSpaceAPI = async (spaceId, productIds) => {
  try {
    const response = await axiosInstance.post(`/v1/product-spaces/add`, {
      space_id: spaceId,
      product_ids: productIds,
    });
    return response.data.success || false;
  } catch (error) {
    console.error("Error adding products to space:", error);
    return false;
  }
};

