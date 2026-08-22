"use client";

import React from "react";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { makeStore } from "@/store";
import LogoLoader from "@/components/LogoLoader";

const store = makeStore();
const persistor = store.__persistor as any;

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <PersistGate loading={<LogoLoader />} persistor={persistor}>
        {children}
      </PersistGate>
    </Provider>
  );
}


