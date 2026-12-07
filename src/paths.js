// Vite supplies the base for the web build. Native and root web builds use "/".
export const basePath = import.meta.env?.BASE_URL ?? '/';
export const appPath = path => basePath + path.replace(/^\/+/, '');
