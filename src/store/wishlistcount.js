import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/config/service/axios";

// Fetch wishlist count from backend
export const fetchWishlistCount = createAsyncThunk(
  "wishlist/fetchCount",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/v1/home-page/count`);
      // expecting response.data.data.wishlist_count
      return response?.data?.data?.wishlist_count ?? 0;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to fetch wishlist count");
    }
  }
);

const wishlistCountSlice = createSlice({
  name: "wishlistcount",
  initialState: {
    count: 0,
    loading: false,
    error: null,
  },
  reducers: {
    // optional local adjusters if needed
    incrementWishlistCount: (state, action) => {
      state.count += action.payload || 1;
    },
    decrementWishlistCount: (state, action) => {
      const dec = action.payload || 1;
      state.count = Math.max(0, state.count - dec);
    },
    resetWishlistCount: (state) => {
      state.count = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlistCount.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchWishlistCount.fulfilled, (state, action) => {
        state.loading = false;
        state.count = action.payload ?? 0;
      })
      .addCase(fetchWishlistCount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { incrementWishlistCount, decrementWishlistCount, resetWishlistCount } = wishlistCountSlice.actions;
export default wishlistCountSlice.reducer;


