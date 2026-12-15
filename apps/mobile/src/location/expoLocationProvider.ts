import * as Location from 'expo-location';
import type { LocationProvider } from './locationController';

export const expoLocationProvider: LocationProvider = {
  async requestForegroundPermission() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === Location.PermissionStatus.GRANTED) return 'granted';
    return status === Location.PermissionStatus.DENIED ? 'denied' : 'undetermined';
  },
  async getCurrentPosition() {
    const { coords } = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { lat: coords.latitude, lng: coords.longitude };
  },
};
