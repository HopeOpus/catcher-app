import * as WebBrowser from 'expo-web-browser';

const DEFAULT_WEB_URL = 'https://www.catchersecurities.com';

export const WEB_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || DEFAULT_WEB_URL)
  .replace(/\/+$/, '')
  .replace(/^https:\/\/catchersecurities\.com$/i, DEFAULT_WEB_URL);

/** Opens a catchersecurities.com page in the in-app browser. */
export function openWebPage(path: string) {
  return WebBrowser.openBrowserAsync(`${WEB_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    controlsColor: '#36689E',
  });
}
