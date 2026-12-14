// Vite generates a separate import graph for each screen. The same routes are
// loaded by the prerenderer so links and the client cannot silently diverge.
const builds = () => import('./features/builds/BuildPages.jsx');
const quickGuide = () => import('./QuickGuide.jsx');
export const loaders = {
  'best-officers': quickGuide,
  'officer-pairs': quickGuide,
  'tank-builds': quickGuide,
  'fast-progress': quickGuide,
  'first-research': quickGuide,
  sitemap: () => import('./SiteMap.jsx'),
  construction: () => import('./ConstructionGuide.jsx'),
  units: () => import('./UnitsGuide.jsx'),
  research: () => import('./ResearchGuide.jsx'),
  parts: () => import('./PartsGuide.jsx'),
  events: () => import('./EventsGuide.jsx'),
  combat: () => import('./CombatGuide.jsx'),
  damage: () => import('./features/damage/DamageGuide.jsx'),
  tanks: () => import('./TankGuide.jsx'),
  infantry: () => import('./InfantryGuide.jsx'),
  artillery: () => import('./ArtilleryGuide.jsx'),
  aircraft: () => import('./AircraftGuide.jsx'),
  naval: () => import('./NavalGuide.jsx'),
  sponsors: () => import('./Sponsors.jsx'),
  quiz: () => import('./features/quiz/Quiz.jsx'),
  admin: () => import('./features/admin/Admin.jsx'),
  officers: () => import('./features/builds/OfficerCatalog.jsx'),
  builds: () => builds().then(m=>({default:m.Community})),
  builder: () => builds().then(m=>({default:m.Builder})),
  'official-builder': () => builds().then(m=>({default:m.OfficialBuilder})),
  'skill-analogs': () => import('./features/builds/AnalogBuilder.jsx'),
  recommendations: () => builds().then(m=>({default:m.Recommendations})),
  traffic: () => import('./features/admin/Admin.jsx'),
};

export async function loadGuide(page) {
  return page && Object.hasOwn(loaders,page) ? (await loaders[page]()).default : null;
}
