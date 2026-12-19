import { Redirect } from 'expo-router';

/** The search form is the start tab now. Kept so existing `/search` links (offer screen) still resolve. */
export default function SearchRedirect() {
  return <Redirect href="/" />;
}
