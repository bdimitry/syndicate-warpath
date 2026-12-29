import {loadLocales} from '../../loadLocales';

export const vip = loadLocales(import.meta.glob('./locales/*.json', {eager:true, import:'default'}));

// Total VIP points and changes listed in the supplied level sheets.
export const levels = [
  [0, {funds:'+5%', steel:'+5%', oil:'+5%'}],
  [200, {zone:'', funds:'+10%', energy:'+5%', daily:''}],
  [1500, {steel:'+10%', units:'+30', parts:'+20'}],
  [6000, {oil:'+10%', production:'+2%'}],
  [20000, {universal:3, investments:'', quick:2, funds:'+15%', energy:'+10%', industry:'+5%'}],
  [40000, {steel:'+15%', production:'+4%', queue:'+5', military:'+5%'}],
  [75000, {oil:'+15%', units:'+50', parts:'+100', industry:'+5%', xp:'+5%'}],
  [120000, {funds:'+20%', queue:'+10', military:'+7%', speed:'+7%'}],
  [180000, {quick:5, drops:'+1', chest:'', secret:'', steel:'+20%', energy:'+15%'}],
  [250000, {camp:3, combat:'', energy:'', production:'+8%', industry:'+10%', xp:'+7%'}],
  [350000, {statue:'', funds:'+25%', repair:'+10%', units:'+80', parts:'+150', queue:'+6', military:'+10%'}],
  [500000, {tap:'', steel:'+25%', speed:'+7%', durability:'+5%'}],
  [750000, {oil:'+25%', industry:'+15%', limit:'+4', damage:'+5%', xp:'+10%'}],
  [1000000, {funds:'+30%', units:'+100', troops:'+2 000', queue:'+10', military:'+15%'}],
  [1500000, {steel:'+30%', energy:'+25%', parts:'+200', speed:'+10%', reduction:'+5%'}],
  [2000000, {oil:'+30%', units:'+150', parts:'+250', quick:5, drops:'+2', reserves:'+100%'}],
  [3000000, {military:'+35%', queue:'+80', mission:'+12%', power:'+10%', training:'+10%'}],
  [4000000, {steel:'+35%', units:'+200', base:'+5%', durability:'+10%', teleport:'+1'}],
  [6000000, {oil:'+35%', parts:'+300', limit:6, damage:'+10%', training:'+15%'}],
  [8000000, {energy:'+30%', units:'+250', queue:'+100', reduction:'+10%', recovery:'+150%', teleport:'+2'}],
  [12000000, {parts:'+350', mission:'+15%', drops:'+3', firepower:'+20%', durability:'+20%', training:'+20%'}],
];
export const priorities = [0,0,0,0,1,0,2,3,4,4];
