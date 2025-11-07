import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

export default function AdminLayout() {
  const router = useRouter();
  // Read sync source (web) to avoid initial flash
  const initialAuthed = useMemo(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('currentUser');
        return !!raw;
      }
    } catch {}
    return false;
  }, []);
  const [checked, setChecked] = useState(false);
  const [authed, setAuthed] = useState(initialAuthed);

  useEffect(() => {
    (async () => {
      try {
        let raw = null;
        try { raw = await AsyncStorage.getItem('currentUser'); } catch {}
        if (!raw && typeof localStorage !== 'undefined') {
          try { raw = localStorage.getItem('currentUser'); } catch {}
        }
        const user = raw ? JSON.parse(raw) : null;
        setAuthed(!!user);
        if (!user) router.replace('/');
      } catch {}
      setChecked(true);
    })();
  }, []);

  // While checking, render nothing to prevent a flash of admin UI
  if (!checked && !authed) return null;
  if (checked && !authed) return <Redirect href="/" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}


