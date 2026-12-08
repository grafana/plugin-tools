// this script is evaluated in the browser context, so we cannot use typescript
export const seedLocalStorage = (items) => {
  for (const [key, value] of Object.entries(items)) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // storage is unavailable on some documents, such as about:blank
    }
  }
};
