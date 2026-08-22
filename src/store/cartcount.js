// src/store/slices/cartSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/config/service/axios";

// --- Async Thunk to fetch the count ---
export const fetchCartCount = createAsyncThunk(
  "cart/fetchCount",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/v1/home-page/count`);
      return response.data.data.cart_count;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to fetch count");
    }
  }
);

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    count: 0,
    loading: false,
    error: null,
  },
  reducers: {
    // to manually increase count instantly
    incrementCount: (state, action) => {
      state.count += action.payload || 1;
    },
    resetCount: (state) => {
      state.count = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCartCount.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCartCount.fulfilled, (state, action) => {
        state.loading = false;
        state.count = action.payload;
      })
      .addCase(fetchCartCount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { incrementCount, resetCount } = cartSlice.actions;
export default cartSlice.reducer;
