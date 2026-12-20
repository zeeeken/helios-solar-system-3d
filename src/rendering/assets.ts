/** The standalone build embeds the same images used by the web build. */
export function assetUrl(path: string): string {
  const local = (window as Window & { __HELIOS_ASSETS__?: Record<string, string> }).__HELIOS_ASSETS__;
  return local?.[path] ?? './assets/' + path;
}
