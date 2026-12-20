/**
 * Comprehensive directory of Nagpur localities across all zones and surrounding industrial belts.
 * Users can pick any area below or enter a custom Nagpur locality/landmark.
 */
export const NAGPUR_ZONES = [
  { id: 'central', label: 'Central Nagpur' },
  { id: 'west', label: 'West Nagpur' },
  { id: 'east', label: 'East Nagpur' },
  { id: 'north', label: 'North Nagpur' },
  { id: 'south', label: 'South Nagpur' },
  { id: 'industrial', label: 'Industrial Belts & Outskirts' },
];

export const NAGPUR_AREAS = [
  // Central Nagpur (commercial & hardware hubs)
  { id: 'sitabuldi', label: 'Sitabuldi', zone: 'central', lat: '21.147', lng: '79.086', featured: true },
  { id: 'gandhibagh', label: 'Gandhibagh', zone: 'central', lat: '21.151', lng: '79.103', featured: true },
  { id: 'itwari', label: 'Itwari', zone: 'central', lat: '21.153', lng: '79.110', featured: true },
  { id: 'cotton-market', label: 'Cotton Market', zone: 'central', lat: '21.145', lng: '79.092' },
  { id: 'mahal', label: 'Mahal', zone: 'central', lat: '21.142', lng: '79.110' },
  { id: 'ramdaspeth', label: 'Ramdaspeth', zone: 'central', lat: '21.134', lng: '79.070' },

  // West Nagpur
  { id: 'dharampeth', label: 'Dharampeth', zone: 'west', lat: '21.139', lng: '79.062', featured: true },
  { id: 'sadar', label: 'Sadar', zone: 'west', lat: '21.164', lng: '79.075' },
  { id: 'pratap-nagar', label: 'Pratap Nagar', zone: 'west', lat: '21.114', lng: '79.057' },
  { id: 'trimurti-nagar', label: 'Trimurti Nagar', zone: 'west', lat: '21.115', lng: '79.042' },
  { id: 'khamla', label: 'Khamla', zone: 'west', lat: '21.109', lng: '79.060' },
  { id: 'jaitala', label: 'Jaitala', zone: 'west', lat: '21.111', lng: '79.022' },
  { id: 'wadi', label: 'Wadi', zone: 'west', lat: '21.148', lng: '78.975', featured: true },

  // East Nagpur (trade, wholesale & transport corridors)
  { id: 'ca-road', label: 'Central Avenue (CA Road)', zone: 'east', lat: '21.150', lng: '79.118' },
  { id: 'lakadganj', label: 'Lakadganj', zone: 'east', lat: '21.151', lng: '79.126', featured: true },
  { id: 'wardhaman-nagar', label: 'Wardhaman Nagar', zone: 'east', lat: '21.150', lng: '79.134' },
  { id: 'nandanvan', label: 'Nandanvan', zone: 'east', lat: '21.136', lng: '79.125' },
  { id: 'pardi', label: 'Pardi', zone: 'east', lat: '21.148', lng: '79.159' },
  { id: 'kalamna-market', label: 'Kalamna Market', zone: 'east', lat: '21.161', lng: '79.163' },

  // North Nagpur
  { id: 'mankapur', label: 'Mankapur', zone: 'north', lat: '21.186', lng: '79.081', featured: true },
  { id: 'jaripatka', label: 'Jaripatka', zone: 'north', lat: '21.182', lng: '79.086' },
  { id: 'zingabai-takli', label: 'Zingabai Takli', zone: 'north', lat: '21.198', lng: '79.078' },
  { id: 'koradi', label: 'Koradi', zone: 'north', lat: '21.238', lng: '79.113' },
  { id: 'kamptee', label: 'Kamptee', zone: 'north', lat: '21.214', lng: '79.200', featured: true },

  // South Nagpur
  { id: 'ajni', label: 'Ajni', zone: 'south', lat: '21.119', lng: '79.083' },
  { id: 'somalwada', label: 'Somalwada', zone: 'south', lat: '21.085', lng: '79.071' },
  { id: 'manish-nagar', label: 'Manish Nagar', zone: 'south', lat: '21.093', lng: '79.074', featured: true },
  { id: 'besa', label: 'Besa', zone: 'south', lat: '21.086', lng: '79.090' },
  { id: 'hudkeshwar', label: 'Hudkeshwar', zone: 'south', lat: '21.097', lng: '79.123' },

  // Industrial Belts & Outskirts
  { id: 'hingna-midc', label: 'Hingna MIDC', zone: 'industrial', lat: '21.115', lng: '78.981', featured: true },
  { id: 'hingna', label: 'Hingna', zone: 'industrial', lat: '21.074', lng: '78.961' },
  { id: 'mihan', label: 'MIHAN', zone: 'industrial', lat: '21.058', lng: '79.028', featured: true },
  { id: 'butibori-midc', label: 'Butibori MIDC', zone: 'industrial', lat: '20.934', lng: '79.002', featured: true },
  { id: 'kalmeshwar', label: 'Kalmeshwar', zone: 'industrial', lat: '21.232', lng: '78.920', featured: true },
];

export const NAGPUR_QUICK_PRESETS = NAGPUR_AREAS.filter((area) => area.featured);

export const NAGPUR_AREAS_BY_ZONE = NAGPUR_ZONES.map((zone) => ({
  ...zone,
  areas: NAGPUR_AREAS.filter((area) => area.zone === zone.id),
}));

export function findNagpurArea(value) {
  const clean = String(value || '').trim().toLowerCase();
  if (!clean) return null;
  return (
    NAGPUR_AREAS.find(
      (a) => a.label.toLowerCase() === clean || a.id === clean
    ) || null
  );
}
