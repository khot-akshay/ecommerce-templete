import { persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";

// ✅ Action Types
export const actionTypes = {
  fetchCategories: "FETCH_CATEGORIES",
} as const;

// ✅ Category Type (adjust fields as needed)
export interface Category {
  id: number;
  name: string;
  primary_photo?: string | null;
  display_order?: number;
  children?: Category[] | null;
}

// ✅ State Type
export interface CategoryState {
  categories: Category[];
}

// ✅ Initial State
const initialState: CategoryState = {
  categories: [],
};

// ✅ Action Type Inference
interface FetchCategoriesAction {
  type: typeof actionTypes.fetchCategories;
  payload: Category[];
}

type CategoryAction = FetchCategoriesAction;

// ✅ Reducer
const categoryReducer = (
  state: CategoryState = initialState,
  action: CategoryAction
): CategoryState => {
  switch (action.type) {
    case actionTypes.fetchCategories:
      return { ...state, categories: action.payload };
    default:
      return state;
  }
};

// ✅ Action Creators
export const actions = {
  fetchCategories: (categories: Category[]): FetchCategoriesAction => ({
    type: actionTypes.fetchCategories,
    payload: categories,
  }),
};

// ✅ Persist Config
const persistConfig = {
  key: "category",
  storage,
};

// ✅ Export persisted reducer
export default persistReducer(persistConfig, categoryReducer);
