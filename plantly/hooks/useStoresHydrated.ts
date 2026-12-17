import { useEffect, useState } from "react";
import { usePlantStore } from "@/store/plantsStore";
import { useUserStore } from "@/store/userStore";

const stores = [usePlantStore, useUserStore];

const allHydrated = () => stores.every((store) => store.persist.hasHydrated());

/**
 * True once every persisted store has loaded from AsyncStorage. Until then the
 * stores hold their defaults (e.g. hasFinishedOnboarding = false), so screens
 * must not render or redirect based on them.
 */
export function useStoresHydrated() {
  const [hydrated, setHydrated] = useState(allHydrated);

  useEffect(() => {
    const update = () => setHydrated(allHydrated());
    const unsubscribes = stores.map((store) =>
      store.persist.onFinishHydration(update),
    );
    update();
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, []);

  return hydrated;
}
