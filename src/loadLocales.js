export function loadLocales(modules) {
  return Object.fromEntries(Object.entries(modules).map(([path, translations]) => {
    const filename = path.split('/').pop();
    return [filename.slice(0, -'.json'.length), translations];
  }));
}
