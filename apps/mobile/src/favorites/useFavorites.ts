import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { getFavoritesClient } from '../api/favorites';
import { useAuth, useSession } from '../auth/AuthProvider';
import { FavoritesController, type FavoritesState } from './favoritesController';

/** Loads favorites for a signed-in user; anyone else is a guest and no request is made. */
export function useFavorites(): { state: FavoritesState; controller: FavoritesController } {
  const session = useSession();
  const { state: auth } = useAuth();
  const controller = useMemo(
    () => new FavoritesController(getFavoritesClient(session.getAccessToken)),
    [session],
  );
  const signedIn = auth.status === 'signedIn';
  useEffect(() => {
    if (signedIn) void controller.load();
    else controller.markGuest();
  }, [controller, signedIn]);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  return { state, controller };
}
