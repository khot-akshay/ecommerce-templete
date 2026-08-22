// store/cartSlice.ts
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface CartState {
  quantity: number;
  totalPrice: number;
}

const initialState: CartState = {
  quantity: 1,
  totalPrice: 0,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    increment: (state) => {
      state.quantity += 1;
    },
    decrement: (state) => {
      if (state.quantity > 1) state.quantity -= 1;
    },
    setTotalPrice: (state, action: PayloadAction<number>) => {
      state.totalPrice = action.payload;
    },
    resetCart: () => initialState,
  },
});

export const { increment, decrement, setTotalPrice, resetCart } = cartSlice.actions;
export default cartSlice.reducer;
