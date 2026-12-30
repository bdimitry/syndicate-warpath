export const stageHoursUtc = [0, 4, 8, 12, 16, 20];
export const unitArt = type => type === 'artillery' ? ['howitzer', 'rocket'] : [type].filter(Boolean);
export const unitPath = key => 'guides/officers/units/' + key + '.png';
export const officerRoutes = [
  ['tanks','mbt'], ['infantry','infantry'], ['artillery','howitzer'], ['aircraft','fighter'], ['naval','carrier'],
];
