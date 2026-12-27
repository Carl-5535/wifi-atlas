// The same 24-unit drawing follows a topic from the scenario to its walkthrough.
// At small sizes both strokes inherit the control's foreground.
function motif(outline, accent) {
  return `<path d="${outline}"/><path stroke="var(--icon-accent,currentColor)" d="${accent}"/>`;
}
function constellationMark(side) {
  const gap=16/(side-1);
  return Array.from({length:side*side},(_,i)=>{
    const color=i===side-1?'var(--icon-accent,currentColor)':'currentColor';
    return `<circle cx="${4+i%side*gap}" cy="${4+Math.floor(i/side)*gap}" r="${i===side-1?1.85:1.65-side*.1}" stroke="none" fill="${color}"/>`;
  }).join('');
}
const topicIcons = {
  psc: motif('M2 19h20M4 14v-3m4 3V9m8 5V9m4 5v-3','M12 15V4m-3 3 3-3 3 3'),
  rnr: motif('M3 8V4h12v4M3 12V8h9M3 16v-4h7M3 20v-4h6','M13 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0m7 3 2 3'),
  fd: motif('M3 6h11l4 4v2M3 6v13h9M6 10h5m-5 4h2','M18 9l-5 7h4l-1 6 6-8h-5z'),
  upr: motif('M3 9h14v11H3zM3 10l7 5 7-5','M13 3q8 0 8 8m-8-4q4 0 4 4'),
  ftm: motif('M2 7v10m20-10v10M12 2v2m0 16v2','M6 8h12l-3-3m3 11H6l3 3'),
  band6: motif('M2 19h20M4 15V9h3v6m3 0V6h3v9','M16 15V3h5v12'),
  bw320: motif('M2 5h20v9H2zM7 5v9m5-9v9m5-9v9','M2 17v2h20v-2'),
  dfs: motif('M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5','M12 12l8-8m-2 0h2v2M7 15h.1'),
  csa: motif('M3 9V4h7v5m4 6v5h7v-5','M3 15h5l7-6h6m-3-3 3 3-3 3'),
  acs: motif('M2 20h20M4 16v-6h4v6m8 0V8h4v8','M12 16V5m-3 3 3-3 3 3'),
  band5: motif('M2 19h20M5 15V9m14 6V9','M9 15V5h6v10'),
  dual: motif('M2 18h20M3 14V8h7v6','M14 14V5h7v9'),
  bond: motif('M2 8h8v10H2zM14 8h8v10h-8z','M6 5V3h12v2M8 13h8'),
  wide: motif('M2 6v12m20-12v12M5 6h14M5 18h14','M5 12h14M8 9l-3 3 3 3m8-6 3 3-3 3'),
  bss: motif('M2 7q10-9 20 0M5 11q7-6 14 0M8 15q4-3 8 0','M10 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0'),
  mbssid: motif('M3 7q9-8 18 0M7 11q5-5 10 0','M3 16h4v4H3zM10 16h4v4h-4zM17 16h4v4h-4z'),
  legacy: motif('M3 6h18M3 12h14M3 18h7','M14 18l2 2 5-6'),
  compat: motif('M2 9h5v6H2zM17 9h5v6h-5zM7 12h10','M5 6q7-7 14 0M5 18q7 7 14 0'),
  csma: motif('M2 6h6v4h8V6h6M2 18h6v-4h8v4h6','M10 3v4m4-4v4M10 17v4m4-4v4'),
  rts: motif('M3 4v16m18-16v16','M7 8h10l-3-3m3 11H7l3 3'),
  roam: motif('M5 20v-7m14 7v-7M2 12q3-3 6 0m8 0q3-3 6 0','M5 7q7-6 14 0m-1-4 1 4-4 1'),
  wpa2: motif('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3','M12 14v3'),
  wpa3: motif('M12 2 3.5 6v6q0 6 8.5 10 8.5-4 8.5-10V6z','M8 12l3 3 5-6'),
  rsn: motif('M3 4h18v16H3zM3 9h18M7 14h3m-3 3h2','M13 15l2 2 3-4'),
  pmf: motif('M3 18V5h18v4M3 6l9 6 9-6M3 18h6','M17 11l-5 2v2q0 4 5 7 5-3 5-7v-2z'),
  mlo: motif('M3 5h4v14H3zM17 5h4v14h-4z','M7 9h10l-3-3m3 9H7l3 3'),
  siso: motif('M3 16V8m18 8V8M1 19h4m14 0h4','M7 12h10l-3-3'),
  mimo: motif('M3 4v5m0 6v5M21 4v5m0 6v5M6 7l12 10M6 17 18 7','M6 7h12M6 17h12'),
  mu: motif('M3 6v12m-2 2h4M18 3h4v6h-4zm0 12h4v6h-4z','M6 12l9-6m-9 6 9 6'),
  uhr: motif('M3 12a9 9 0 1 1 18 0m-1 4q-8 11-16 0','M2 12h5l3-6 4 12 3-6h5'),
  ofdma: motif('M2 19V8h5v11zm15 0V5h5v14z','M9.5 19V3h5v16z'),
  mru: motif('M2 8h20v8H2zM7 8v8m5-8v8m5-8v8','M4 5h2m7 0h3M5 19v2h10v-2'),
  twt: motif('M10 3a9 9 0 1 0 1 18M10 3q-2 7 5 8','M12 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0m5-3v3l2 1'),
  mapc: motif('M5 16v5m14-5v5M2 14q3-4 6 0m8 0q3-4 6 0','M8 6h8m-6-2L8 6l2 2m4-4 2 2-2 2'),
  dsss: motif('M2 17h3V9h3v8h3V9h3v8h3V9h3v8h2','M2 5h9v16h11'),
  cck: motif('M3 18h3V6h3v12h6V6h6','M2 12h20'),
  ofdm: motif('M2 18Q8-9 14 18M10 18Q16-9 22 18','M6 18Q12-9 18 18'),
  qam64: constellationMark(3), qam256: constellationMark(4),
  qam1024: constellationMark(5), qam4096: constellationMark(6),
  mcs: motif('M2 19h5v-5h5V9h5V4h5','M3 12l8-8M6 4h5v5'),
  gi: motif('M2 17V7h5v10h10V7h5v10','M10 5v14m4-14v14'),
  nss: motif('M3 5h14m-3-3 3 3-3 3M3 19h14m-3-3 3 3-3 3','M7 12h14l-3-3m3 3-3 3'),
  phy: motif('M3 18a10 10 0 1 1 18 0H3zM6 13H4m16 0h-2M12 5v2','M12 15l4-6m-5 6h2'),
  amsdu: motif('M2 6h20v12H2zM6 6v12','M10 10v4m4-4v4m4-4v4'),
  ampdu: motif('M2 6h5v12H2zM10 6h5v12h-5zM18 6h4v12h-4z','M2 3h20M2 21h20'),
  blockack: motif('M2 5h5v5H2zm8 0h4v5h-4zm7 0h5v5h-5z','M6 16l4 4 8-7'),
  throughput: motif('M2 6h20M2 18h20M2 12h3m3 0h2','M13 12h9l-3-3m3 3-3 3')
};
const iconPaths = {
  ...topicIcons,
  router: '<rect x="2" y="13" width="20" height="7" rx="2"/><path d="M5 13 4 5m15 8 1-8M7 16.5h.1m3.4 0h.1M8 6q4-4 8 0m-6 3q2-2 4 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 3q4 1 4 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m-1 0h3m-2-9v.3"/>',
  alert: '<path d="M10.4 4a1.8 1.8 0 0 1 3.2 0l8 14a1.8 1.8 0 0 1-1.6 3H4a1.8 1.8 0 0 1-1.6-3zM12 9v4m0 4v.1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  field: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 5v14m8-14v14"/><path d="M12 9v6" stroke-width="3"/>',
  queue: '<path d="M3 5h13M3 12h9M3 19h13m0-10 4 3-4 3"/>',
  pulse: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  calculate: '<path d="M19 7V4H5l7 8-7 8h14v-3"/>',
  trigger: '<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
  chart: '<path d="M3 3v18h18M8 16v-5m5 5V5m5 11v-8"/>',
  uplink: '<path d="M5 18v3h14v-3M12 16V3m-5 5 5-5 5 5"/>',
  downlink: '<path d="M5 18v3h14v-3M12 3v13m-5-5 5 5 5-5"/>',
  locate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 5h4m-3 14h2"/>',
  shield: '<path d="M12 2 3 6v6c0 4 4 8 9 10 5-2 9-6 9-10V6zM8 12l3 3 5-6"/>',
  tune: '<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  eye: '<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1.6 7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M12 6Q8 3 2 4.5v15Q8 18 12 21q4-3 10-1.5v-15Q16 3 12 6v15"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  play: '<path fill="currentColor" d="M6 4.5v15l13-7.5z"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  compare: '<path d="M9 5H3v14h6M15 5h6v14h-6M12 2v20"/>',
  swap: '<path d="M3 8h18l-5-5M21 16H3l5 5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  speed: '<path d="M3.3 18a10 10 0 1 1 17.4 0H3.3ZM12 14l4-5"/><circle cx="12" cy="14" r="1"/>',
  bandwidth: '<path d="M2 5v14M22 5v14M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/>',
  waves: '<circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  timeline: '<path d="M2 12h3m4 0h6m4 0h3M7 6v4m10 4v4"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/>',
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3M9 9h6v6H9z"/>',
  screen: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M9 21h6m-3-3v3"/>',
  car: '<path d="M3 11h18l-3-6H6zM3 11l-1 2v5h20v-5l-1-2M5 18v2M19 18v2M5 14h2m10 0h2"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>'
};
function icon(id, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[id]}</svg>`;
}
