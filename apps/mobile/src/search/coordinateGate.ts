/** Raw latitude/longitude inputs exist only for local runs without a Maps key. */
export const canOfferManualCoordinates = (isDev: boolean): boolean => isDev;

export function showManualCoordinates(state: { isDev: boolean; enabled: boolean }): boolean {
  return canOfferManualCoordinates(state.isDev) && state.enabled;
}
