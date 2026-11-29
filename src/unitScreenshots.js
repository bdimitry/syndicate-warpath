import {loadLocales} from './loadLocales';
export const unitScreenshots = {
  assembly: {file: 'assembly.webp', marks: [[85.7, 10.6], [74.8, 46.2]]},
  faction: {file: 'faction-crate.webp', marks: [[15.2, 63], [45, 81.7]]},
  progress: {file: 'crate-progress.webp', marks: [[52, 78.4], [84.9, 10.7]]},
  prototypes: {file: 'prototype-research.webp', marks: [[72.6, 65.1], [46.3, 89.8]]},
  disassembly: {file: 'advanced-disassembly.webp', marks: [[14.2, 39], [19.8, 43.7]]},
};

// Each entry supplies the caption, image description and numbered legend.
const localized = loadLocales(import.meta.glob('./features/unit-screenshots/locales/*.json', {eager:true, import:'default'}));

export function unitScreenshotCopy(lang, id) {
  const [title, alt, ...points] = localized[lang][id];
  return {title, alt, points};
}
