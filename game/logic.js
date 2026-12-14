// First Light on Lake Seren — pure game logic, shared by the page and the tests.
// No DOM, no network: species, prices, the fight, and the shape of one day.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// zone: 0 reeds (near), 1 open water, 2 deep channel (far cast)
// hours: [from, to] in lake-clock hours where the species feeds best.
export const SPECIES = [
  { id: 'minnow',  name: 'Reed Minnow',   rarity: 'common',    zones: [0, 1],    kg: [0.08, 0.35], price: 14,  fight: 0.55, hours: [6, 18],  body: '#9fc6d8', belly: '#e8f4f2', fin: '#5e93a8', mark: 'stripe' },
  { id: 'perch',   name: 'Sunperch',      rarity: 'common',    zones: [0, 1, 2], kg: [0.25, 0.9],  price: 22,  fight: 0.8,  hours: [6, 17],  body: '#e8a13c', belly: '#f7dfae', fin: '#c96a2b', mark: 'bars' },
  { id: 'dace',    name: 'Silver Dace',   rarity: 'common',    zones: [1, 2],    kg: [0.2, 0.7],   price: 26,  fight: 0.9,  hours: [7, 18],  body: '#c7d6dd', belly: '#f4f8f7', fin: '#7d9aa8', mark: 'stripe' },
  { id: 'trout',   name: 'Amber Trout',   rarity: 'uncommon',  zones: [1, 2],    kg: [0.6, 2.4],   price: 44,  fight: 1.25, hours: [6, 11],  body: '#b97a45', belly: '#f2d8ae', fin: '#8a5426', mark: 'spots' },
  { id: 'carp',    name: 'Moss Carp',     rarity: 'uncommon',  zones: [0, 1],    kg: [1.2, 4.5],   price: 36,  fight: 1.1,  hours: [9, 18],  body: '#7d9153', belly: '#d9dfae', fin: '#57693a', mark: 'scales' },
  { id: 'pike',    name: 'Lantern Pike',  rarity: 'rare',      zones: [1, 2],    kg: [1.5, 5.5],   price: 68,  fight: 1.6,  hours: [15, 18], body: '#4f7d6a', belly: '#cfe3c8', fin: '#33544a', mark: 'spots' },
  { id: 'catfish', name: 'Moon Catfish',  rarity: 'rare',      zones: [2],       kg: [2.0, 7.0],   price: 82,  fight: 1.45, hours: [16, 18], body: '#5b5f8f', belly: '#c9cbe4', fin: '#3c4066', mark: 'whiskers' },
  { id: 'koi',     name: 'Golden Koi',    rarity: 'legendary', zones: [0, 1, 2], kg: [0.8, 2.0],   price: 240, fight: 1.35, hours: [6, 18],  body: '#f2b53a', belly: '#ffe9b0', fin: '#e07f2e', mark: 'patches' },
  { id: 'sturgeon',name: 'Old Seren Sturgeon', rarity: 'legendary', zones: [2],  kg: [6.0, 14.0],  price: 150, fight: 1.9,  hours: [6, 18],  body: '#6a7d84', belly: '#d3dde0', fin: '#47565e', mark: 'plates' },
];

export const BAITS = [
  { id: 'worm',  name: 'Garden Worm',  price: 0,   luck: 1.0,  note: 'Free forever. Honest work.' },
  { id: 'bread', name: 'Honey Bread',  price: 18,  luck: 1.35, note: 'Carp and perch cannot resist it.' },
  { id: 'grub',  name: 'Glow Grub',    price: 45,  luck: 1.8,  note: 'Draws rare fish up from the deep.' },
  { id: 'lure',  name: 'Royal Spinner',price: 110, luck: 2.5,  note: 'The lake legend notices this one.' },
];

export const UPGRADES = [
  { id: 'rod',  name: 'Willow Rod',    price: 90,  note: '+35% line strength before it snaps' },
  { id: 'reel', name: 'Brass Reel',    price: 80,  note: 'Reel 40% faster, calmer tension' },
  { id: 'creel',name: 'Deep Creel',    price: 60,  note: 'Hold 16 fish instead of 8' },
];

export const DAY = { startHour: 6, endHour: 18, seconds: 360 }; // one day = six real minutes
export const CREEL_BASE = 8;

export function zoneForCast(distance01) {
  if (distance01 < 0.38) return 0;
  if (distance01 < 0.72) return 1;
  return 2;
}

export function clockAt(day01) {
  const hour = DAY.startHour + (DAY.endHour - DAY.startHour) * Math.min(1, Math.max(0, day01));
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return { hour, label: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
}

const RARITY_WEIGHT = { common: 100, uncommon: 46, rare: 16, legendary: 3.2 };

export function speciesWeights(zone, baitId, hour) {
  const bait = BAITS.find((b) => b.id === baitId) ?? BAITS[0];
  return SPECIES.map((s) => {
    if (!s.zones.includes(zone)) return 0;
    let w = RARITY_WEIGHT[s.rarity];
    if (s.rarity !== 'common') w *= bait.luck;
    if (s.rarity === 'legendary') w *= bait.luck;
    const feeding = hour >= s.hours[0] && hour <= s.hours[1];
    if (!feeding) w *= 0.25;
    if (baitId === 'bread' && (s.id === 'carp' || s.id === 'perch')) w *= 1.8;
    if (baitId === 'grub' && zone === 2) w *= 1.5;
    return w;
  });
}

export function pickFish(rng, zone, baitId, hour) {
  const weights = speciesWeights(zone, baitId, hour);
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0 && weights[i] > 0) { species = SPECIES[i]; break; }
  }
  // Weight leans small; a trophy needs a lucky second roll.
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const trophy = t > 0.92;
  const value = Math.max(2, Math.round(species.price * kg * (trophy ? 1.6 : 1)));
  return { species, kg: Math.round(kg * 100) / 100, value, trophy };
}

// One tick of the reel fight. holding = the player keeps the button down.
// Returns the next {progress, tension, state} where state is
// 'fighting' | 'caught' | 'snapped' | 'escaped'.
export function fightTick(f, dt, opts) {
  const { holding, surging, rodLevel = 0, reelLevel = 0, fight = 1 } = opts;
  const tensionCap = 100 * (1 + 0.35 * rodLevel);
  let { progress, tension, stamina } = f;
  stamina = Math.max(0.25, stamina - dt * 0.045); // the fish tires
  if (holding) {
    progress += dt * (13 + 5.2 * reelLevel) * (1.25 - 0.45 * stamina) / fight;
    tension += dt * (surging ? 46 : 19) * fight * (reelLevel ? 0.78 : 1);
  } else {
    progress -= dt * 3.2 * stamina * fight;
    tension -= dt * 34;
  }
  if (surging && !holding) progress -= dt * 5 * stamina;
  progress = Math.max(0, Math.min(100, progress));
  tension = Math.max(0, tension);
  let state = 'fighting';
  if (tension >= tensionCap) state = 'snapped';
  else if (progress >= 100) state = 'caught';
  return { progress, tension, stamina, tensionCap, state };
}

export function dayRank(coinsEarned, caught) {
  if (coinsEarned >= 900) return 'Legend of Lake Seren';
  if (coinsEarned >= 600) return 'Master Angler';
  if (coinsEarned >= 380) return 'Seasoned Fisher';
  if (coinsEarned >= 200) return 'Good Day on the Dock';
  if (caught > 0) return 'A Quiet, Honest Day';
  return 'The Fish Send Their Regards';
}

export function creelValue(creel) {
  return creel.reduce((sum, f) => sum + f.value, 0);
}
