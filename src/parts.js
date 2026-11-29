import {loadLocales} from './loadLocales';
export const partSources = {
  "conversion": [
    "Lilith · Blueprint Conversion",
    "https://forum-global-share.lilithgame.com/warpath/post/71892/?lang=en-us"
  ],
  "workshop": [
    "Lilith · Parts Workshop",
    "https://forum-global-share.lilithgame.com/warpath/post/81359/?lang=en-US"
  ],
  "mechanic": [
    "Lilith · Part Mechanic",
    "https://forum-global-share.lilithgame.com/warpath/post/114723"
  ],
  "modern": [
    "Modern Mechanic",
    "https://www.afuns.cc/wz/warpath/guides/2023-08-28/332.html"
  ],
  "recycling": [
    "OdinGaming · Unit Building",
    "https://www.2vgaming.com/unit-building"
  ],
  "perfect": [
    "Community · Crafting & Conversion",
    "https://www.reddit.com/r/PlayWarpath/comments/1vqt4hy/conversion/"
  ],
  "invasion": [
    "Paratrooper Invasion · Release notes",
    "https://warpath.fandom.com/wiki/Warpath_patch_2.02"
  ]
};

export const parts = loadLocales(import.meta.glob('./features/parts/locales/*.json', {eager:true, import:'default'}));
