import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/config/service/axios";

export const fetchOrderCount = createAsyncThunk(
  "ordercount/fetchCount",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/v1/orders/get-all`);
      const data = response?.data?.data;
      const orders = Array.isArray(data?.orderData) ? data.orderData : [];

      if (orders.length > 0) {
        return orders.length;
      }

      const totalFromMeta =
        typeof data?.pagination?.total === "number"
          ? data.pagination.total
          : typeof data?.total === "number"
          ? data.total
          : typeof data?.count === "number"
          ? data.count
          : 0;

      return totalFromMeta;
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.message || "Failed to fetch order count"
      );
    }
  }
);

const orderCountSlice = createSlice({
  name: "ordercount",
  initialState: {
    count: 0,
    loading: false,
    error: null,
  },
  reducers: {
    setOrderCount: (state, action) => {
      state.count = action.payload ?? 0;
    },
    incrementOrderCount: (state, action) => {
      state.count += action.payload || 1;
    },
    resetOrderCount: (state) => {
      state.count = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrderCount.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOrderCount.fulfilled, (state, action) => {
        state.loading = false;
        state.count = action.payload ?? 0;
        state.error = null;
      })
      .addCase(fetchOrderCount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setOrderCount, incrementOrderCount, resetOrderCount } =
  orderCountSlice.actions;

export default orderCountSlice.reducer;

