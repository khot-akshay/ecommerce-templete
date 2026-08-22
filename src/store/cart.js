import { persistReducer } from "redux-persist";
import storage from 'redux-persist/lib/storage';
import { takeEvery } from "redux-saga/effects";
import { toast } from 'react-toastify';

export const actionTypes = {
    addToCart: "ADD_TO_CART",
    removeFromCart: "REMOVE_FROM_CART",
    refreshStore: "REFRESH_STORE",
    updateCart: "UPDATE_CART",
    clearCart: "CLEAR_CART",
    fetchCategories: "FETCH_CATEGORIES",
    updateCartItemQuantity: "UPDATE_CART_ITEM_QUANTITY",

};

const initialState = {
    data: [],
    categories: [],

};


const cartReducer = (state = initialState, action) => {
    switch (action.type) {
        case actionTypes.addToCart:
            var findIndex = state.data.findIndex(item => item.id == action.payload.product.id);
            let qty = action.payload?.qty ? action.payload?.qty : 1;
            if (findIndex !== -1 ) {
                findIndex = state.data.findIndex(item => item.name == action.payload.product.name);
            }

            if (findIndex !== -1) {
                return {
                    data: [
                        ...state.data.reduce((acc, product, index) => {
                            if (findIndex == index) {
                                acc.push({
                                    ...product,
                                    // Preserve space information when updating quantity
                                    spaceId: action.payload.product?.spaceId || product.spaceId,
                                    spaceName: action.payload.product?.spaceName || product.spaceName,
                                    qty: product.qty + qty,
                                    sum: (action.payload.product?.on_discount ? action?.payload.product.special_price : action.payload.product.price) * (product.qty + qty)
                                });
                            } else {
                                acc.push(product);
                            }

                            return acc;
                        }, [])
                    ]
                }
            } else {
                return {
                    data: [
                        ...state.data,
                        {
                            ...action.payload.product,
                            qty: qty,
                            price: action.payload.product.on_discount ? action.payload.product.special_price : action.payload.product.price,
                            sum: qty * (action.payload.product.on_discount ? action.payload.product.special_price : action.payload.product.price),
                            // Preserve space information
                            spaceId: action.payload.product?.spaceId,
                            spaceName: action.payload.product?.spaceName,
                        }
                    ]
                };
            }
        case actionTypes.removeFromCart:
            return {
                data: [
                    ...state.data.filter(item => {
                        if (item.id !== action.payload.product.id) return true;
                        if (item.name !== action.payload.product.name) return true;
                        return false;
                    })
                ]
            }
        case actionTypes.fetchCategories:
            return {
                ...state,
                categories: action.payload,
            };


        case actionTypes.updateCart:
            return {
                data: [
                    ...action.payload.cartItems
                ]
            };
        case actionTypes.clearCart:
            return {
                data: [] 
            };
        case actionTypes.updateCartItemQuantity:
            return {
                data: state.data.map((item) => {
                    if (item.id === action.payload.id) {
                        return {
                            ...item,
                            qty: action.payload.qty,
                            boxes: action.payload.qty, // Also update boxes for products with product_values
                            sum: action.payload.sum || (item.on_discount ? item.special_price : item.price) * action.payload.qty
                        };
                    }
                    return item;
                })
            };
        case actionTypes.refreshStore:
            return initialState;

        default:
            return state;
    }
}

export const actions = {
    addToCart: (product, qty = 1) => ({
        type: actionTypes.addToCart,
        payload: {
            product: product,
            qty: qty
        }
    }),

    removeFromCart: (product) => ({
        type: actionTypes.removeFromCart,
        payload: {
            product: product
        }
    }),

    updateCart: (cartItems) => ({
        type: actionTypes.updateCart,
        payload: {
            cartItems: cartItems
        }
    }),
    fetchCategories: (categories) => ({
        type: actionTypes.fetchCategories,
        payload: categories,
    }),
    clearCart: () => ({
        type: actionTypes.clearCart 
    }),
    updateCartItemQuantity: (payload) => ({
        type: actionTypes.updateCartItemQuantity,
        payload: payload
    }),

}

export function* cartSaga() {
    yield takeEvery(actionTypes.addToCart, function* saga(e) {
        // toast.success("Product added to Cart");
    });

    yield takeEvery(actionTypes.removeFromCart, function* saga(e) {
        // toast.success("Product removed from Cart");
    });

    yield takeEvery(actionTypes.updateCart, function* saga(e) {
        // toast.success("Cart updated successfully");
    });
}

const persistConfig = {
    keyPrefix: "molla-",
    key: "cart",
    storage
}

export default persistReducer(persistConfig, cartReducer);