import { persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { takeEvery } from "redux-saga/effects";

export const actionTypes = {
  setLoginStatus: 'SET_LOGIN_STATUS',
  setAccessToken: 'SET_ACCESS_TOKEN',
};

const initialState = {
  isLogin: false,
  accessToken: null,
};

const userReducer = (state = initialState, action) => {
  switch (action.type) {
    case actionTypes.setLoginStatus:
      return {
        ...state,
        isLogin: action.payload.isLogin,
      };

    case actionTypes.setAccessToken:
      return {
        ...state,
        accessToken: action.payload.accessToken,
      };

    default:
      return state;
  }
};

export const actions = {
  setLoginStatus: isLogin => ({
    type: actionTypes.setLoginStatus,
    payload: {
      isLogin,
    },
  }),

  setAccessToken: accessToken => ({
    type: actionTypes.setAccessToken,
    payload: {
      accessToken,
    },
  }),
};



const persistConfig = {
  key: 'user',
  storage,
};

export default persistReducer(persistConfig, userReducer);
