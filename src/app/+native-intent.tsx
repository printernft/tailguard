// expo-share-intent opens the app with an internal "dataUrl=" link when something is shared to Tailguard.
// Send that to the home screen; ShareRouter in the root layout reads the shared text and opens the token.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes('dataUrl=')) return '/'
    return path
  } catch {
    return '/'
  }
}
