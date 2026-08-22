# Add to Cart Implementation Plan

## Current Implementation Analysis

### ✅ What's Already Working

1. **Local Cart Storage (Guest Mode)**
   - Cart is stored in Redux with `redux-persist` (localStorage)
   - Key: `"molla-cart"` (from `src/store/cart.js`)
   - Cart items are persisted automatically
   - Cart count is managed separately in `cartcount` reducer

2. **Add to Cart Flow**
   - Currently works for both guest and logged-in users
   - Stores items locally in Redux (persisted to localStorage)
   - Updates cart count immediately

3. **Authentication**
   - Token stored in localStorage as `accessToken`
   - Login status tracked in Redux (`userAccount` reducer)

### ❌ What's Missing

1. **Backend Cart API Integration**
   - No API calls to sync cart with backend
   - No cart fetch on login
   - No cart merge logic

2. **Cart Sync on Login**
   - No automatic merge of local cart with backend cart
   - No cart sync after successful login

3. **Guest vs Authenticated User Handling**
   - No distinction in addToCart between guest and logged-in users
   - No backend sync for authenticated users

## Implementation Plan

### Step 1: Create Cart API Service

Create a service to handle all cart API operations:
- `fetchCart()` - Get cart from backend
- `addToCartAPI()` - Add item to backend cart
- `updateCartAPI()` - Update cart item quantity
- `removeFromCartAPI()` - Remove item from backend cart
- `syncLocalCartToBackend()` - Sync local cart items to backend

### Step 2: Create Cart Sync Utility

Create a utility function to:
- Merge local cart with backend cart
- Handle duplicate products (combine quantities)
- Update Redux store with merged cart
- Update cart count

### Step 3: Modify Login Handlers

Update login success handlers to:
- Check for local cart items
- Fetch backend cart
- Merge carts
- Sync merged cart to backend

### Step 4: Update Add to Cart Function

Modify `handleAddToCart` to:
- Check if user is logged in
- If logged in: Add to backend cart via API + update local Redux
- If guest: Only update local Redux (current behavior)

### Step 5: Update Cart Count

Ensure cart count reflects merged cart data from both sources.

## API Endpoints (Assumed - Verify with Backend)

Based on common patterns, you'll likely need:
- `GET /v1/cart` - Fetch user's cart
- `POST /v1/product-spaces/add` - Add item to cart
- `PUT /v1/cart/update` - Update cart item
- `DELETE /v1/cart/remove` - Remove cart item
- `POST /v1/cart/sync` - Sync local cart to backend

**Note:** Verify these endpoints with your backend team.

## Data Structure

### Local Cart Item (Current)
```javascript
{
  id: number,
  name: string,
  price: number,
  special_price: number,
  on_discount: boolean,
  primary_image: string,
  qty: number,
  sum: number
}
```

### Backend Cart Item (Expected)
```javascript
{
  product_id: number,
  quantity: number,
  // ... other fields
}
```

## Implementation Files to Create/Modify

1. **Create:** `src/services/cartService.js` - Cart API service
2. **Create:** `src/utils/cartSync.js` - Cart merge utility
3. **Modify:** `src/components/auth/Login.tsx` - Add cart sync on login
4. **Modify:** `src/components/auth/LoginWithOTP.tsx` - Add cart sync on login
5. **Modify:** `src/app/ProductList/product/page.tsx` - Update handleAddToCart
6. **Modify:** `src/store/cart.js` - Add sync actions if needed

