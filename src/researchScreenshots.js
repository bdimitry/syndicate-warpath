import {loadLocales} from './loadLocales';
export const researchScreenshots = {
  industry: {file: 'industry.webp', marks: [[44.8, 45.8]]},
  advanced: {file: 'advanced-industry.webp', marks: [[60.3, 49.7]]},
  city: {file: 'city-honors.webp', marks: [[76.5, 47.2]]},
  military: {file: 'military-120.webp', marks: [[61.5, 23.7]]},
  level200: {file: 'military-200.webp', marks: [[64, 37.2], [64, 53.5], [79.2, 47]]},
};

// Each screenshot has a caption, alt text and one legend entry per marker.
export const researchVisuals = loadLocales(import.meta.glob('./features/research-screenshots/locales/*.json', {eager:true, import:'default'}));
