import React, { useEffect, useState } from 'react';
import RootNavigator from './src/navigation/RootNavigator';
import { useAdventureStore } from './src/store/useAdventureStore';

export default function App() {
  const load = useAdventureStore((s) => s.load);
  const save = useAdventureStore((s) => s.save);
  const state = useAdventureStore();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      await load();
      setHydrated(true);
    })();
  }, [load]);

  useEffect(() => {
    if (!hydrated) return;
    save();
  }, [state, hydrated, save]);

  return <RootNavigator />;
}
