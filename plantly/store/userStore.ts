import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type UserState = {
  hasFinishedOnboarding: boolean;
  setHasFinishedOnboarding: (value: boolean) => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      hasFinishedOnboarding: false,
      setHasFinishedOnboarding: (value) => set({ hasFinishedOnboarding: value }),
    }),
    {
      name: "plantly-user-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasFinishedOnboarding: state.hasFinishedOnboarding,
      }),
    },
  ),
);
