import { combineReducers, createStore, applyMiddleware, Store, Middleware, Reducer, AnyAction } from "redux";
import { thunk, ThunkDispatch } from "redux-thunk";
import { createWrapper } from "next-redux-wrapper";
import createSagaMiddleware, { Task } from "redux-saga";
import { persistStore, persistReducer, Persistor } from "redux-persist";
import storage from "redux-persist/lib/storage";
import rootSaga from "./root-saga";

// Reducers
import cartReducer from "./cart";
import cartcountReducer from "./cartcount";
import wishlistReducer from "./wishlist";
import compareReducer from "./compare";
import demoReducer from "./demo";
import userReducer from "./userAccount";
import categoryReducer from "./categories";
import wishlistcountReducer from "./wishlistcount";
import ordercountReducer from "./ordercount";

// ✅ Combine reducers
const rootReducers = combineReducers({
  cartlist: cartReducer,
  wishlist: wishlistReducer,
  comparelist: compareReducer,
  demo: demoReducer,
  categories: categoryReducer,
  userAccount: userReducer,
  cartcount: cartcountReducer,
  wishlistcount: wishlistcountReducer,
  ordercount: ordercountReducer,

});

// ✅ Persist config
const persistConfig = {
  key: "root",
  storage,
  whitelist: ["categories", "cartlist", "wishlist","userAccount"], // reducers to persist
};

// ✅ Persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducers as unknown as Reducer);

// ✅ Saga middleware
const sagaMiddleware = createSagaMiddleware();

// ✅ Extend store for TS
export interface SagaStore extends Store {
  sagaTask?: Task;
  __persistor?: Persistor;
}

// ✅ Make store
export const makeStore = () => {
  const store: SagaStore = createStore(
    persistedReducer,
    applyMiddleware(sagaMiddleware, thunk as unknown as Middleware)
  );

  store.sagaTask = sagaMiddleware.run(rootSaga);
  store.__persistor = persistStore(store);

  return store;
};

// ✅ Wrapper
export const wrapper = createWrapper<SagaStore>(makeStore, { debug: true });

// ✅ Types for hooks
export type RootState = ReturnType<typeof rootReducers>;
export type AppDispatch = ThunkDispatch<RootState, undefined, AnyAction>;
