/**
 * Space Storage Utility
 * Handles storing and retrieving spaces from localStorage
 * 
 * WHY SPACES ARE STORED IN LOCALSTORAGE:
 * - When users create spaces WITHOUT logging in (guest mode), they are stored locally
 * - This allows users to create and use spaces immediately without requiring authentication
 * - When the user logs in, these guest spaces are automatically synced to the backend
 * - After successful sync, localStorage is cleared and spaces are fetched from the backend
 * - This provides a seamless experience: create spaces → add products → login → everything syncs
 */

const LOCAL_STORAGE_KEY = "guest_spaces";

/**
 * Get guest spaces from localStorage
 * @returns {Array} Guest spaces
 */
export const getGuestSpaces = () => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return [];
  } catch (error) {
    console.error("Error reading guest spaces from localStorage:", error);
    return [];
  }
};

/**
 * Save guest space to localStorage
 * @param {Object} space - Space object { name, type, tempId, id? }
 * @returns {Array} Updated spaces array
 */
export const saveGuestSpace = (space) => {
  try {
    const spaces = getGuestSpaces();
    // If space already has an id (from backend), use it, otherwise create tempId
    const spaceId = space.id || `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newSpace = {
      ...space,
      id: spaceId,
      tempId: space.tempId || spaceId,
      createdAt: space.createdAt || new Date().toISOString(),
    };
    // Check if space already exists (by id or name)
    const exists = spaces.some(s => s.id === spaceId || (s.name === space.name && s.type === space.type));
    if (!exists) {
      spaces.push(newSpace);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(spaces));
    }
    return spaces;
  } catch (error) {
    console.error("Error saving guest space to localStorage:", error);
    return [];
  }
};

/**
 * Save space to localStorage (works for both guest and logged-in users)
 * @param {Object} space - Space object { name, type, id? }
 * @returns {Array} Updated spaces array
 */
export const saveSpace = (space) => {
  return saveGuestSpace(space);
};

/**
 * Remove guest space from localStorage
 * @param {string} tempId - Temporary ID of the space
 * @returns {Array} Updated spaces array
 */
export const removeGuestSpace = (tempId) => {
  try {
    const spaces = getGuestSpaces();
    const filtered = spaces.filter((space) => space.tempId !== tempId);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
    return filtered;
  } catch (error) {
    console.error("Error removing guest space from localStorage:", error);
    return [];
  }
};

/**
 * Clear all guest spaces from localStorage
 */
export const clearGuestSpaces = () => {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch (error) {
    console.error("Error clearing guest spaces from localStorage:", error);
  }
};

/**
 * Merge guest spaces with backend spaces
 * @param {Array} guestSpaces - Guest spaces from localStorage
 * @param {Array} backendSpaces - Spaces from backend
 * @returns {Array} Merged spaces array
 */
export const mergeSpaces = (guestSpaces = [], backendSpaces = []) => {
  // Combine both arrays, backend spaces first
  const merged = [...backendSpaces];
  
  // Add guest spaces that don't exist in backend (by name and type)
  guestSpaces.forEach((guestSpace) => {
    const exists = backendSpaces.some(
      (backendSpace) =>
        backendSpace.name === guestSpace.name &&
        (backendSpace.type || "space") === (guestSpace.type || "space")
    );
    
    if (!exists) {
      // Add guest space with tempId for reference
      merged.push({
        ...guestSpace,
        isGuest: true,
      });
    }
  });

  return merged;
};

/**
 * Dedupe spaces by name (case-insensitive) and type.
 * Prefer backend spaces (with numeric id) over guest/temp spaces.
 * @param {Array} spaces
 * @returns {Array}
 */
export const dedupeSpacesByName = (spaces = []) => {
  const map = new Map();
  spaces.forEach((space) => {
    const key = `${(space.name || "").trim().toLowerCase()}::${(space.type || "space").toLowerCase()}`;
    const existing = map.get(key);

    const isBackend = typeof space.id === 'number' || (space.id && !String(space.id).startsWith('temp_'));
    const existingIsBackend = existing && (typeof existing.id === 'number' || (existing.id && !String(existing.id).startsWith('temp_')));

    if (!existing) {
      map.set(key, space);
      return;
    }

    // Prefer backend space
    if (isBackend && !existingIsBackend) {
      map.set(key, space);
      return;
    }

    // If both guest or both backend, keep the one with products/product_count
    const existingCount = existing?.product_count || (existing?.products?.length || 0);
    const incomingCount = space?.product_count || (space?.products?.length || 0);
    if (incomingCount > existingCount) {
      map.set(key, space);
    }
  });

  return Array.from(map.values());
};

