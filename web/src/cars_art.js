// ===== ARTE DE LOS COCHES: siluetas + decoraciones dibujadas a mano (vista cenital) =====
// Perfiles: [x (-0.5 cola .. 0.5 morro), semiancho 0..1]. L/W en metros a escala 1:32.
var ARCH = {
  mini:    { L: 0.096, W: 0.047, h: 0.024, prof: [[-.5, .84], [-.46, .96], [-.2, 1], [.3, 1], [.46, .93], [.5, .74]], cab: { t: 'closed', x0: -.38, x1: .1, w: .84, ws: .12, rw: .07 }, wf: .33, wr: -.32 },
  fiat:    { L: 0.088, W: 0.043, h: 0.024, prof: [[-.5, .7], [-.42, .93], [-.1, 1], [.25, .98], [.43, .84], [.5, .5]], cab: { t: 'closed', x0: -.3, x1: .12, w: .8, ws: .13, rw: .08 }, wf: .3, wr: -.3 },
  alpine:  { L: 0.12, W: 0.05, h: 0.02, prof: [[-.5, .62], [-.4, .9], [-.1, 1], [.2, .92], [.4, .74], [.5, .42]], cab: { t: 'closed', x0: -.24, x1: .08, w: .74, ws: .11, rw: .08 }, wf: .3, wr: -.3, lights: 'quad' },
  coupe:   { L: 0.13, W: 0.052, h: 0.022, prof: [[-.5, .86], [-.42, .97], [0, 1], [.38, .98], [.47, .92], [.5, .8]], cab: { t: 'closed', x0: -.22, x1: .1, w: .82, ws: .1, rw: .08 }, wf: .32, wr: -.3 },
  hatch:   { L: 0.118, W: 0.052, h: 0.023, prof: [[-.5, .86], [-.45, .97], [0, 1], [.35, .99], [.47, .9], [.5, .72]], cab: { t: 'closed', x0: -.42, x1: .06, w: .84, ws: .12, rw: .06 }, wf: .33, wr: -.32 },
  r5:      { L: 0.115, W: 0.058, h: 0.023, prof: [[-.5, .86], [-.38, 1], [-.14, 1], [0, .86], [.3, .86], [.47, .8], [.5, .66]], cab: { t: 'closed', x0: -.3, x1: .1, w: .72, ws: .12, rw: .06 }, wf: .32, wr: -.3, vents: 'side' },
  p911:    { L: 0.13, W: 0.054, h: 0.021, prof: [[-.5, .6], [-.42, .88], [-.25, 1], [0, .95], [.25, .92], [.4, .86], [.5, .52]], cab: { t: 'closed', x0: -.26, x1: .08, w: .72, ws: .11, rw: .12 }, wf: .3, wr: -.3, lights: 'round' },
  tcr:     { L: 0.14, W: 0.058, h: 0.022, prof: [[-.5, .88], [-.44, 1], [0, 1], [.35, 1], [.46, .92], [.5, .7]], cab: { t: 'closed', x0: -.34, x1: .08, w: .78, ws: .11, rw: .06 }, wf: .32, wr: -.32, wing: { x: -.47, d: .05, w: .96 }, splitter: true },
  dtm:     { L: 0.145, W: 0.058, h: 0.021, prof: [[-.5, .9], [-.42, 1], [-.28, 1], [-.15, .94], [.2, .94], [.32, 1], [.44, .98], [.5, .82]], cab: { t: 'closed', x0: -.26, x1: .08, w: .78, ws: .1, rw: .08 }, wf: .32, wr: -.3, wing: { x: -.46, d: .05, w: .94 }, splitter: true },
  estate:  { L: 0.15, W: 0.056, h: 0.023, prof: [[-.5, .9], [-.44, 1], [0, 1], [.38, 1], [.47, .92], [.5, .8]], cab: { t: 'closed', x0: -.44, x1: .08, w: .82, ws: .1, rw: .04 }, wf: .32, wr: -.3, wing: { x: -.48, d: .03, w: .8 } },
  groupb:  { L: 0.125, W: 0.058, h: 0.023, prof: [[-.5, .8], [-.4, 1], [-.2, 1], [0, .92], [.3, .95], [.45, .88], [.5, .6]], cab: { t: 'closed', x0: -.24, x1: .1, w: .74, ws: .12, rw: .07 }, wf: .32, wr: -.3, wing: { x: -.47, d: .05, w: .9 }, lights: 'pod' },
  stratos: { L: 0.115, W: 0.06, h: 0.02, prof: [[-.5, .9], [-.35, 1], [0, .96], [.3, .82], [.45, .55], [.5, .3]], cab: { t: 'canopy', x0: -.16, x1: .2, w: .72 }, wf: .3, wr: -.3, wing: { x: -.47, d: .04, w: .8 }, lights: 'pod' },
  wrc:     { L: 0.13, W: 0.06, h: 0.023, prof: [[-.5, .86], [-.42, 1], [-.2, .97], [.2, .97], [.38, 1], [.47, .9], [.5, .64]], cab: { t: 'closed', x0: -.3, x1: .1, w: .76, ws: .12, rw: .06 }, wf: .33, wr: -.32, wing: { x: -.46, d: .07, w: 1.0 }, splitter: true },
  gtf:     { L: 0.15, W: 0.064, h: 0.019, prof: [[-.5, .82], [-.42, 1], [-.2, .94], [0, .9], [.25, .97], [.4, .93], [.5, .6]], cab: { t: 'closed', x0: -.24, x1: .02, w: .7, ws: .11, rw: .1 }, wf: .3, wr: -.3, wing: { x: -.46, d: .06, w: 1.04 }, splitter: true, vents: 'hood' },
  gtm:     { L: 0.145, W: 0.065, h: 0.018, prof: [[-.5, .86], [-.4, 1], [-.18, .98], [.05, .84], [.3, .93], [.45, .82], [.5, .44]], cab: { t: 'closed', x0: -.1, x1: .2, w: .66, ws: .1, rw: .07 }, wf: .32, wr: -.3, wing: { x: -.46, d: .06, w: 1.04 }, splitter: true, vents: 'engine' },
  wedge:   { L: 0.145, W: 0.066, h: 0.018, prof: [[-.5, .92], [-.38, 1], [-.1, .96], [.2, .86], [.42, .72], [.5, .4]], cab: { t: 'closed', x0: -.08, x1: .2, w: .64, ws: .1, rw: .06 }, wf: .32, wr: -.3, wing: { x: -.46, d: .06, w: 1.04 }, splitter: true, vents: 'engine' },
  p911gt:  { L: 0.14, W: 0.062, h: 0.02, prof: [[-.5, .64], [-.42, .9], [-.25, 1], [0, .94], [.25, .9], [.4, .86], [.5, .54]], cab: { t: 'closed', x0: -.26, x1: .06, w: .68, ws: .11, rw: .12 }, wf: .3, wr: -.3, wing: { x: -.47, d: .06, w: 1.02 }, splitter: true, lights: 'round' },
  proto:   { L: 0.15, W: 0.064, h: 0.017, prof: [[-.5, .85], [-.38, 1], [-.1, .86], [.1, .8], [.32, 1], [.45, .94], [.5, .58]], cab: { t: 'canopy', x0: -.12, x1: .2, w: .6 }, wf: .32, wr: -.3, vents: 'engine' },
  p917:    { L: 0.155, W: 0.064, h: 0.017, prof: [[-.5, .52], [-.38, .95], [-.15, 1], [.05, .84], [.3, 1], [.44, .9], [.5, .44]], cab: { t: 'canopy', x0: -.06, x1: .22, w: .56 }, wf: .32, wr: -.28, vents: 'engine' },
  lmp:     { L: 0.155, W: 0.064, h: 0.017, prof: [[-.5, .95], [-.42, 1], [-.2, .9], [0, .66], [.2, .95], [.38, 1], [.47, .8], [.5, .44]], cab: { t: 'canopy', x0: -.04, x1: .24, w: .48 }, wf: .33, wr: -.3, wing: { x: -.47, d: .06, w: 1.0 }, fin: true },
  lmh:     { L: 0.16, W: 0.064, h: 0.018, prof: [[-.5, .96], [-.42, 1], [-.2, .92], [0, .7], [.2, .95], [.38, 1], [.47, .82], [.5, .5]], cab: { t: 'canopy', x0: -.06, x1: .22, w: .5 }, wf: .33, wr: -.3, wing: { x: -.47, d: .06, w: 1.0 }, fin: true, lights: 'slim' },
  lmhnw:   { L: 0.16, W: 0.064, h: 0.018, prof: [[-.5, .96], [-.42, 1], [-.2, .92], [0, .7], [.2, .95], [.38, 1], [.47, .82], [.5, .5]], cab: { t: 'canopy', x0: -.06, x1: .22, w: .5 }, wf: .33, wr: -.3, fin: true, lights: 'slim' },
  f70:     { L: 0.14, W: 0.064, h: 0.012, prof: [[-.5, .32], [-.36, .5], [-.12, .74], [.06, .4], [.3, .2], [.5, .14]], cab: { t: 'open', x: .02 }, wf: .34, wr: -.32, open: true, fwing: { x: .47, d: .05, w: .9 }, wing: { x: -.47, d: .07, w: .78 } },
  f80:     { L: 0.15, W: 0.064, h: 0.012, prof: [[-.5, .26], [-.38, .52], [-.12, .7], [.06, .34], [.32, .18], [.5, .1]], cab: { t: 'open', x: .04 }, wf: .36, wr: -.32, open: true, fwing: { x: .47, d: .05, w: .96 }, wing: { x: -.47, d: .06, w: .76 } },
  kart:    { L: 0.06, W: 0.045, h: 0.009, prof: [[-.5, .5], [-.35, .66], [0, .7], [.32, .6], [.5, .42]], cab: { t: 'open', x: -0.08 }, wf: .34, wr: -.34, open: true },
  truck:   { L: 0.19, W: 0.08, h: 0.042, prof: [[-.5, .9], [-.47, 1], [.42, 1], [.5, .94]], cab: { t: 'closed', x0: .12, x1: .36, w: .96, ws: .1, rw: .01 }, wf: .36, wr: -.3, wing: { x: .1, d: .03, w: .96 }, vents: 'truck' },
  raid:    { L: 0.15, W: 0.07, h: 0.03, prof: [[-.5, .86], [-.43, 1], [.38, 1], [.47, .9], [.5, .72]], cab: { t: 'closed', x0: -.28, x1: .12, w: .8, ws: .12, rw: .04 }, wf: .32, wr: -.3, vents: 'rack' },
  raidtrk: { L: 0.2, W: 0.08, h: 0.046, prof: [[-.5, .92], [-.46, 1], [.44, 1], [.5, .9]], cab: { t: 'closed', x0: .16, x1: .38, w: .94, ws: .09, rw: .01 }, wf: .34, wr: -.3, vents: 'cargo' },
  roadster:{ L: 0.125, W: 0.052, h: 0.02, prof: [[-.5, .6], [-.4, .9], [-.1, 1], [.2, .95], [.42, .76], [.5, .45]], cab: { t: 'open', x: -0.06, screen: true }, wf: .3, wr: -.3 },
  gto:     { L: 0.135, W: 0.054, h: 0.021, prof: [[-.5, .72], [-.4, .95], [-.1, 1], [.25, .9], [.45, .68], [.5, .42]], cab: { t: 'closed', x0: -.26, x1: .02, w: .72, ws: .11, rw: .08 }, wf: .3, wr: -.3, vents: 'hood' },
  fmod:    { L: 0.17, W: 0.064, h: 0.012, prof: [[-.5, .2], [-.38, .5], [-.12, .66], [.08, .3], [.32, .14], [.5, .1]], cab: { t: 'open', x: .04, halo: true }, wf: .36, wr: -.33, open: true, fwing: { x: .47, d: .06, w: 1.02 }, wing: { x: -.48, d: .06, w: .76 } }
};

// [arquetipo, patrón, c1 (carrocería), c2, c3, dorsal]
// v6.15: dragster — cuerpo larguísimo y fino, ruedas delanteras de bici y traseras gigantes, alerón muy alto
ARCH.dragster = { L: 0.26, W: 0.066, h: 0.011, prof: [[-.5, .34], [-.44, .46], [-.3, .4], [-.18, .2], [.1, .12], [.5, .07]], cab: { t: 'open', x: -.28 }, wf: .45, wr: -.37, open: true, drag: true, wing: { x: -.5, d: .08, w: .86 } };
ARCH.altered = { L: 0.18, W: 0.066, h: 0.013, prof: [[-.5, .5], [-.4, .62], [-.2, .56], [0, .34], [.3, .26], [.5, .18]], cab: { t: 'open', x: -.2 }, wf: .4, wr: -.33, open: true, drag: true, wing: { x: -.48, d: .07, w: .8 } };
var LIVERY = [
  ['mini', 'roof', '#c8102e', '#f4f4f4', '#f4f4f4', 37], ['fiat', 'stripes', '#f2f2f2', '#d71920', '#d71920', 7],
  ['alpine', 'plain', '#2457c5', '#f5c400', '#e8e8e8', 18], ['coupe', 'hood', '#c62828', '#f5f5f5', '#111111', 14],
  ['coupe', 'side', '#f5f5f5', '#1e4fa3', '#1e4fa3', 5], ['coupe', 'stripes', '#f3c300', '#c0392b', '#c0392b', 3],
  ['coupe', 'tri', '#f3f3f3', '#69b3e7', '#2a3d8f', 21], ['p911', 'side', '#f6f6f6', '#2e7d32', '#2e7d32', 27],
  ['r5', 'diag', '#1d3f8a', '#e53935', '#f2f2f2', 9], ['hatch', 'side', '#e8e8e8', '#c62828', '#111111', 12],
  ['hatch', 'roof', '#b71c1c', '#222222', '#f2f2f2', 16], ['coupe', 'nose', '#b0141c', '#f0f0f0', '#2e7d32', 41],

  ['tcr', 'split', '#f7d000', '#1b1b1b', '#1b1b1b', 22], ['tcr', 'diag', '#e5e5e5', '#d4202c', '#1b1b1b', 33],
  ['tcr', 'side', '#3b3b3b', '#c8813a', '#c8813a', 4], ['tcr', 'chevron', '#f2f2f2', '#d10f1f', '#111111', 12],
  ['tcr', 'split', '#1c3f94', '#f2f2f2', '#f2f2f2', 30], ['tcr', 'diag', '#f1f1f1', '#cc0000', '#222222', 8],
  ['tcr', 'side', '#1a1a1a', '#2f6fd6', '#f2f2f2', 6], ['tcr', 'diag', '#0e7ac4', '#f2f2f2', '#111111', 68],
  ['dtm', 'side', '#f2f2f2', '#1d4ea3', '#e53935', 7], ['dtm', 'tri', '#f2f2f2', '#69b3e7', '#2a3d8f', 15],
  ['dtm', 'stripes', '#c0c4c8', '#d32f2f', '#222222', 3], ['dtm', 'tri', '#c8102e', '#2e7d32', '#f2f2f2', 8],
  ['estate', 'split', '#f2f2f2', '#1f5bb3', '#f5c400', 5], ['dtm', 'diag', '#f2f2f2', '#f0b400', '#111111', 1],

  ['stratos', 'tri', '#f2f2f2', '#00843d', '#c8102e', 1], ['groupb', 'diag', '#f2f2f2', '#d6001c', '#f5c400', 2],
  ['groupb', 'tri', '#f2f2f2', '#1e57b8', '#f5c400', 1], ['groupb', 'martini', '#f2f2f2', '#2a3d8f', '#c8102e', 7],
  ['groupb', 'side', '#f2f2f2', '#1d3f8a', '#1d3f8a', 4], ['wrc', 'martini', '#f2f2f2', '#2a3d8f', '#c8102e', 5],
  ['wrc', 'diag', '#f2f2f2', '#e30613', '#111111', 2], ['wrc', 'stars', '#1f3fa8', '#f5c400', '#f5c400', 3],
  ['wrc', 'diag', '#f2f2f2', '#c8102e', '#111111', 7], ['wrc', 'split', '#c8102e', '#f2f2f2', '#1d3f8a', 1],
  ['wrc', 'side', '#3a9f3a', '#f2f2f2', '#111111', 23], ['wrc', 'tri', '#f2f2f2', '#d32f2f', '#111111', 69],
  ['wrc', 'diag', '#0b2a5c', '#e53935', '#f2f2f2', 11], ['wrc', 'chevron', '#1a1a1a', '#1a73e8', '#f2f2f2', 16],

  ['p911gt', 'side', '#f2f2f2', '#c8102e', '#111111', 911], ['gtm', 'stripes', '#d40000', '#f5d400', '#111111', 488],
  ['wedge', 'split', '#9ccc00', '#1a1a1a', '#1a1a1a', 63], ['gtm', 'side', '#cc0000', '#f2f2f2', '#111111', 71],
  ['p911gt', 'diag', '#f2f2f2', '#2b2b2b', '#c8102e', 92], ['gtf', 'split', '#c0c4c8', '#00a19b', '#111111', 48],
  ['gtf', 'tri', '#1a1a1a', '#1c69d4', '#69b3e7', 98], ['gtm', 'diag', '#f2f2f2', '#bb0a30', '#111111', 25],
  ['gtf', 'split', '#00665e', '#c6ff00', '#111111', 95], ['gtm', 'side', '#ff8000', '#1a1a1a', '#1a1a1a', 59],
  ['wedge', 'stripes', '#f2b300', '#1a1a1a', '#1a1a1a', 19], ['gtm', 'side', '#f5c400', '#1a1a1a', '#111111', 3],
  ['gtm', 'stripes', '#1d4ea3', '#f2f2f2', '#f2f2f2', 66], ['gtf', 'nose', '#f2f2f2', '#c3002f', '#111111', 23],
  ['gtf', 'split', '#0f5132', '#f2f2f2', '#f5c400', 7],

  ['proto', 'stripes', '#1a1a1a', '#e8e8e8', '#e8e8e8', 2], ['p917', 'gulf', '#7fb2e5', '#ff7a00', '#1a1a1a', 23],
  ['proto', 'nose', '#d40000', '#f2f2f2', '#111111', 5], ['lmp', 'tri', '#f2f2f2', '#1d3f8a', '#f5c400', 1],
  ['lmp', 'split', '#5a2a82', '#f2f2f2', '#c8102e', 2], ['lmp', 'plain', '#c0c4c8', '#1a1a1a', '#1a1a1a', 63],
  ['lmp', 'checker', '#1fa34a', '#ff7a00', '#ff7a00', 55], ['lmp', 'split', '#1d3f8a', '#f2f2f2', '#c8102e', 1],
  ['lmh', 'diag', '#f2f2f2', '#d6001c', '#111111', 7], ['lmh', 'side', '#f2f2f2', '#d6001c', '#111111', 2],
  ['lmh', 'diag', '#1a1a1a', '#d32f2f', '#f2f2f2', 8], ['lmh', 'stripes', '#d40000', '#f5d400', '#111111', 51],
  ['lmhnw', 'chevron', '#2b2b2b', '#9ccc00', '#f2f2f2', 93], ['lmh', 'side', '#f2f2f2', '#1a1a1a', '#c8102e', 2],

  ['f70', 'stripes', '#d40000', '#f2f2f2', '#f2f2f2', 12], ['f70', 'pin', '#111111', '#c9a227', '#c9a227', 5],
  ['f80', 'chevron', '#f2f2f2', '#d6001c', '#d6001c', 12], ['f80', 'split', '#1d3f8a', '#f5c400', '#f2f2f2', 5],
  ['f80', 'nose', '#d40000', '#f2f2f2', '#111111', 1], ['fmod', 'split', '#1b2a52', '#d6001c', '#f5c400', 1],
  ['coupe', 'plain', '#c0c4c8', '#1a1a1a', '#d32f2f', 4], ['roadster', 'stripes', '#e8e8e8', '#c8102e', '#c8102e', 34],
  ['roadster', 'plain', '#1b5e20', '#f2f2f2', '#f2f2f2', 7], ['gto', 'nose', '#d40000', '#f2f2f2', '#f5c400', 24],
  ['kart', 'split', '#ff7a00', '#1a1a1a', '#f2f2f2', 11], ['kart', 'side', '#1e88e5', '#f2f2f2', '#f5c400', 23],
  ['kart', 'chevron', '#c8102e', '#f5c400', '#f2f2f2', 5], ['kart', 'stripes', '#111111', '#9ccc00', '#9ccc00', 77],
  ['truck', 'side', '#f2f2f2', '#c8102e', '#1a1a1a', 1], ['truck', 'split', '#1a1a1a', '#c0c4c8', '#00a19b', 3],
  ['truck', 'diag', '#1e57b8', '#f2f2f2', '#f5c400', 2], ['truck', 'stripes', '#f5c400', '#1a1a1a', '#1a1a1a', 5],
  ['truck', 'chevron', '#2e7d32', '#f2f2f2', '#f2f2f2', 7],
  ['raid', 'diag', '#f2f2f2', '#d32f2f', '#111111', 201], ['raid', 'split', '#c0c4c8', '#bb0a30', '#111111', 202],
  ['raid', 'side', '#1a1a1a', '#e53935', '#f2f2f2', 300], ['raid', 'tri', '#f2f2f2', '#1e57b8', '#f5c400', 302],
  ['raid', 'chevron', '#1a1a1a', '#1a73e8', '#f2f2f2', 211], ['raidtrk', 'split', '#1e57b8', '#e53935', '#f2f2f2', 500],
  ['raidtrk', 'side', '#f2f2f2', '#1e57b8', '#c8102e', 501],
  ['roadster', 'stripes', '#0d47a1', '#f2f2f2', '#f2f2f2', 33],
  ['gto', 'nose', '#1b5e20', '#f2f2f2', '#f2f2f2', 15],
  ['roadster', 'stripes', '#1d3f8a', '#f2f2f2', '#f2f2f2', 98],
  ['alpine', 'stripes', '#f5c400', '#1b5e20', '#1b5e20', 6],
  ['coupe', 'side', '#f2f2f2', '#1b5e20', '#1b5e20', 7],
  ['coupe', 'stripes', '#c8102e', '#f2f2f2', '#f2f2f2', 19],
  ['alpine', 'nose', '#b0141c', '#f2f2f2', '#f2f2f2', 61],
  ['hatch', 'stripes', '#1e57b8', '#f2f2f2', '#f2f2f2', 12],
  ['hatch', 'stripes', '#f5c400', '#1a1a1a', '#1a1a1a', 47],
  ['coupe', 'hood', '#c8102e', '#f2f2f2', '#1a1a1a', 46],
  ['coupe', 'split', '#f5c400', '#1a1a1a', '#1a1a1a', 11],
  ['coupe', 'plain', '#f2f2f2', '#1a1a1a', '#c8102e', 21],
  ['hatch', 'stripes', '#f2f2f2', '#d32f2f', '#d32f2f', 23],
  ['alpine', 'plain', '#ff7a00', '#1a1a1a', '#1a1a1a', 31],
  ['p911', 'plain', '#c0c4c8', '#c8102e', '#c8102e', 56],
  ['coupe', 'plain', '#1b5e20', '#f2f2f2', '#f2f2f2', 42],
  ['gto', 'plain', '#f2f2f2', '#1d3f8a', '#1d3f8a', 20],
  ['coupe', 'stripes', '#f2f2f2', '#1e57b8', '#c8102e', 25],
  ['coupe', 'split', '#f2f2f2', '#1a1a1a', '#d32f2f', 86],
  ['dtm', 'side', '#1d3f8a', '#f2f2f2', '#c8102e', 2],
  ['dtm', 'diag', '#1d3f8a', '#f2f2f2', '#c8102e', 1],
  ['dtm', 'stripes', '#c0c4c8', '#c8102e', '#1a1a1a', 44],
  ['tcr', 'stripes', '#f2f2f2', '#1e57b8', '#c8102e', 8],
  ['tcr', 'split', '#c0c4c8', '#c8102e', '#1a1a1a', 9],
  ['tcr', 'side', '#f2f2f2', '#d32f2f', '#1a1a1a', 22],
  ['tcr', 'plain', '#f2f2f2', '#1a1a1a', '#d32f2f', 17],
  ['tcr', 'diag', '#1e57b8', '#f2f2f2', '#f2f2f2', 3],
  ['tcr', 'stripes', '#1d3f8a', '#f2f2f2', '#f5c400', 14],
  ['tcr', 'tri', '#b0141c', '#f2f2f2', '#1b5e20', 27],
  ['tcr', 'stripes', '#f2f2f2', '#f5c400', '#1a1a1a', 4],
  ['tcr', 'split', '#f2f2f2', '#e53935', '#1d3f8a', 37],
  ['tcr', 'diag', '#1e57b8', '#f2f2f2', '#f2f2f2', 10],
  ['dtm', 'split', '#c0c4c8', '#1a1a1a', '#00a19b', 6],
  ['dtm', 'side', '#f2f2f2', '#c8102e', '#1a1a1a', 33],
  ['wrc', 'tri', '#1e57b8', '#f5c400', '#f2f2f2', 1],
  ['wrc', 'split', '#f5c400', '#1a1a1a', '#1a1a1a', 2],
  ['wrc', 'stripes', '#f2f2f2', '#c8102e', '#f5c400', 3],
  ['groupb', 'split', '#f2f2f2', '#1d3f8a', '#c8102e', 8],
  ['groupb', 'stripes', '#f2f2f2', '#d32f2f', '#1d3f8a', 14],
  ['wrc', 'stripes', '#f2f2f2', '#1e57b8', '#c8102e', 5],
  ['wrc', 'diag', '#1d3f8a', '#f2f2f2', '#c8102e', 4],
  ['wrc', 'split', '#f2f2f2', '#1e57b8', '#f5c400', 1],
  ['wrc', 'stripes', '#f5c400', '#c8102e', '#c8102e', 9],
  ['wrc', 'split', '#c8102e', '#f2f2f2', '#1a1a1a', 1],
  ['wrc', 'diag', '#f2f2f2', '#1e57b8', '#1a1a1a', 1],
  ['wrc', 'tri', '#f2f2f2', '#d32f2f', '#1a1a1a', 7],
  ['wrc', 'stars', '#1d3f8a', '#f5c400', '#f2f2f2', 4],
  ['wrc', 'split', '#1b5e20', '#f2f2f2', '#f2f2f2', 16],
  ['wedge', 'plain', '#d40000', '#f2f2f2', '#f2f2f2', 40],
  ['gtm', 'stripes', '#1a1a1a', '#f2f2f2', '#f5c400', 59],
  ['p911gt', 'stripes', '#f2f2f2', '#1a1a1a', '#c8102e', 25],
  ['gtm', 'split', '#c0c4c8', '#1a1a1a', '#1a1a1a', 11],
  ['wedge', 'plain', '#f5c400', '#1a1a1a', '#1a1a1a', 63],
  ['gtf', 'stripes', '#1e57b8', '#f2f2f2', '#f2f2f2', 91],
  ['gtf', 'plain', '#d40000', '#f2f2f2', '#f2f2f2', 62],
  ['gtm', 'stripes', '#f2f2f2', '#1a1a1a', '#c8102e', 71],
  ['gtm', 'split', '#f2f2f2', '#1e57b8', '#1e57b8', 33],
  ['gtf', 'plain', '#00664a', '#f2f2f2', '#f5c400', 9],
  ['p911gt', 'split', '#f2f2f2', '#c8102e', '#1a1a1a', 92],
  ['gtf', 'diag', '#f2f2f2', '#ff7a00', '#1a1a1a', 14],
  ['gtm', 'stripes', '#f2f2f2', '#d32f2f', '#1a1a1a', 30],
  ['gtm', 'plain', '#d40000', '#f2f2f2', '#f2f2f2', 51],
  ['gtm', 'split', '#f2f2f2', '#c8102e', '#1a1a1a', 4],
  ['gtf', 'split', '#c0c4c8', '#1a1a1a', '#1a1a1a', 84],
  ['proto', 'plain', '#c8102e', '#f2f2f2', '#f2f2f2', 1],
  ['proto', 'nose', '#d40000', '#f2f2f2', '#f2f2f2', 23],
  ['p917', 'plain', '#f2f2f2', '#1d3f8a', '#ff7a00', 12],
  ['proto', 'split', '#1e57b8', '#f2f2f2', '#f2f2f2', 15],
  ['lmp', 'martini', '#f2f2f2', '#1d3f8a', '#c8102e', 4],
  ['lmp', 'split', '#f2f2f2', '#1d3f8a', '#f5c400', 17],
  ['lmh', 'split', '#f2f2f2', '#d32f2f', '#1a1a1a', 3],
  ['lmp', 'stripes', '#f2f2f2', '#1e57b8', '#1e57b8', 15],
  ['lmp', 'split', '#c0c4c8', '#c8102e', '#1a1a1a', 8],
  ['lmp', 'stripes', '#1a1a1a', '#f2f2f2', '#d32f2f', 9],
  ['lmp', 'split', '#c0c4c8', '#1a1a1a', '#c8102e', 2],
  ['lmh', 'split', '#f2f2f2', '#d32f2f', '#1a1a1a', 6],
  ['f70', 'stripes', '#1b5e20', '#f5c400', '#f5c400', 5],
  ['f70', 'split', '#f2f2f2', '#d40000', '#1d3f8a', 2],
  ['f70', 'plain', '#1d3f8a', '#f2f2f2', '#f2f2f2', 3],
  ['f80', 'split', '#f5c400', '#1a1a1a', '#f2f2f2', 15],
  ['f80', 'split', '#f2f2f2', '#d6001c', '#d6001c', 7],
  ['f80', 'plain', '#1a1a1a', '#c9a227', '#c9a227', 12],
  ['f80', 'split', '#1e57b8', '#3fae49', '#f5c400', 5],
  ['f80', 'split', '#1d3f8a', '#f2f2f2', '#f5c400', 5],
  ['f80', 'plain', '#c0c4c8', '#1a1a1a', '#d6001c', 8],
  ['fmod', 'split', '#f2f2f2', '#c6ff00', '#1a1a1a', 22],
  ['fmod', 'plain', '#1a1a1a', '#00a19b', '#c0c4c8', 44],
  ['fmod', 'plain', '#d40000', '#f5c400', '#1a1a1a', 16],
  ['kart', 'stripes', '#f5c400', '#1e57b8', '#1e57b8', 60],
  ['kart', 'split', '#1a1a1a', '#ff7a00', '#ff7a00', 9],
  ['truck', 'stripes', '#1d3f8a', '#f2f2f2', '#f5c400', 4],
  ['truck', 'split', '#f2f2f2', '#1e57b8', '#1e57b8', 8],
  ['truck', 'diag', '#c8102e', '#f2f2f2', '#f2f2f2', 6],
  ['truck', 'side', '#f2f2f2', '#1d3f8a', '#c8102e', 9],
  ['raid', 'stripes', '#f2f2f2', '#c8102e', '#1a1a1a', 205],
  ['raid', 'split', '#1d3f8a', '#f2f2f2', '#f2f2f2', 300],
  ['raid', 'stripes', '#f2f2f2', '#1e57b8', '#f5c400', 205],
  ['raid', 'split', '#f2f2f2', '#d32f2f', '#1a1a1a', 201],
  ['raid', 'diag', '#1a1a1a', '#f5c400', '#f5c400', 333],
  ['raidtrk', 'stripes', '#1e57b8', '#f5c400', '#f2f2f2', 510],
  ['dragster', 'stripes', '#d32f2f', '#f5f5f5', '#111111', 1], ['dragster', 'plain', '#1a1a1a', '#f5c400', '#f5c400', 2],
  ['dragster', 'stripes', '#1565c0', '#ffffff', '#111111', 3], ['dragster', 'plain', '#2e7d32', '#f5f5f5', '#111111', 4],
  ['altered', 'stripes', '#6a1b9a', '#ffd54f', '#111111', 5], ['dragster', 'diag', '#ff6f00', '#212121', '#212121', 6],
  ['altered', 'plain', '#00acc1', '#ffffff', '#111111', 7], ['altered', 'stripes', '#c62828', '#212121', '#f5f5f5', 8]
];

function bodyPoints(a, Lp, Wp, n) {
  // Catmull-Rom sobre el perfil -> lado derecho denso, y espejo
  var P = a.prof, side = [];
  for (var i = 0; i < P.length - 1; i++) {
    var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (var t = 0; t < 1; t += 1 / n) {
      var t2 = t * t, t3 = t2 * t;
      var f = function (k) { return 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3); };
      side.push([f(0) * Lp, f(1) * Wp / 2]);
    }
  }
  side.push([P[P.length - 1][0] * Lp, P[P.length - 1][1] * Wp / 2]);
  return side;
}
function hwAt(a, x) { // semiancho normalizado interpolado en x
  var P = a.prof;
  for (var i = 0; i < P.length - 1; i++) if (x >= P[i][0] && x <= P[i + 1][0]) { var f = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * f; }
  return P[P.length - 1][1];
}
function pathBody(g, side, round) {
  g.beginPath();
  g.moveTo(side[0][0], 0);
  for (var i = 0; i < side.length; i++) g.lineTo(side[i][0], -side[i][1]);
  var tip = side[side.length - 1];
  g.quadraticCurveTo(tip[0] + (round || 0), 0, tip[0], tip[1]);
  for (var j = side.length - 1; j >= 0; j--) g.lineTo(side[j][0], side[j][1]);
  var tl = side[0];
  g.quadraticCurveTo(tl[0] - (round || 0) * 0.4, 0, tl[0], -tl[1]);
  g.closePath();
}
function rrect(g, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function mix(hex, f) { return shade(hex, f); }
function lum(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }

// Dibuja el coche en coordenadas locales: morro hacia +x, ppm = píxeles por metro
function paintCar(g, car, ppm, opts) {
  opts = opts || {};
  var lv = LIVERY[car.id], a = ARCH[lv[0]], pat = lv[1], c1 = lv[2], c2 = lv[3], c3 = lv[4], num = opts.num != null ? opts.num : lv[5];
  var cu = opts.custom; if (cu) { if (cu.c1) c1 = cu.c1; if (cu.c2) c2 = cu.c2; if (cu.num != null) num = cu.num; }
  var Lp = a.L * ppm, Wp = a.W * ppm, lw = Math.max(1, ppm * 0.0011);
  var side = bodyPoints(a, Lp, Wp, 8);
  // --- ruedas
  var wW = Wp * (a.open ? 0.24 : 0.2), wL = Lp * (a.open ? 0.15 : 0.16);
  [[a.wf, 1], [a.wr, 1.12]].forEach(function (w) {
    var wx = w[0] * Lp, hw = a.open ? Wp / 2 - wW * 0.5 : hwAt(a, w[0]) * Wp / 2 - wW * 0.38;
    [-1, 1].forEach(function (sg) {
      var ww = wW * w[1];
      rrect(g, wx - wL / 2, sg * hw - ww / 2, wL, ww, ww * 0.3); g.fillStyle = '#121212'; g.fill();
      g.fillStyle = '#2c2c2c'; for (var k = -2; k <= 2; k++) g.fillRect(wx + k * wL / 5 - lw * 0.4, sg * hw - ww / 2 + lw, lw * 0.8, ww - 2 * lw);
      if (a.open) { g.fillStyle = '#5a5f66'; g.beginPath(); g.arc(wx, sg * hw + sg * ww * 0.18, ww * 0.16, 0, 7); g.fill(); }
    });
  });
  // --- alerón delantero (fórmula)
  if (a.fwing) {
    var fx = a.fwing.x * Lp, fw = a.fwing.w * Wp, fd = a.fwing.d * Lp;
    rrect(g, fx - fd / 2, -fw / 2, fd, fw, fd * 0.3); g.fillStyle = pat === 'split' ? c2 : c1; g.fill(); g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke();
    g.fillStyle = '#111'; g.fillRect(fx - fd / 2, -fw / 2, fd, lw * 1.6); g.fillRect(fx - fd / 2, fw / 2 - lw * 1.6, fd, lw * 1.6);
  }
  // --- carrocería base
  g.save();
  pathBody(g, side, a.open ? Lp * 0.01 : Lp * 0.03);
  g.fillStyle = c1; g.fill();
  g.clip();
  // --- decoración
  var X0 = -Lp / 2, X1 = Lp / 2, Y = Wp / 2;
  g.fillStyle = c2;
  if (pat === 'stripes') { g.fillRect(X0, -Wp * 0.17, Lp, Wp * 0.12); g.fillRect(X0, Wp * 0.05, Lp, Wp * 0.12); }
  else if (pat === 'side') { g.fillRect(X0, -Y, Lp, Wp * 0.17); g.fillRect(X0, Y - Wp * 0.17, Lp, Wp * 0.17); g.fillStyle = c3; g.fillRect(X0, -Y + Wp * 0.17, Lp, Wp * 0.04); g.fillRect(X0, Y - Wp * 0.21, Lp, Wp * 0.04); }
  else if (pat === 'hood') { g.fillRect(Lp * 0.12, -Wp * 0.3, Lp * 0.4, Wp * 0.6); }
  else if (pat === 'nose') { g.beginPath(); g.moveTo(Lp * 0.22, -Y); g.lineTo(X1, -Y); g.lineTo(X1, Y); g.lineTo(Lp * 0.22, Y); g.quadraticCurveTo(Lp * 0.36, 0, Lp * 0.22, -Y); g.fill(); g.fillStyle = c3; g.fillRect(Lp * 0.25, -Wp * 0.04, Lp * 0.3, Wp * 0.08); }
  else if (pat === 'split') { g.beginPath(); g.moveTo(Lp * 0.05, -Y); g.lineTo(X1, -Y); g.lineTo(X1, Y); g.lineTo(-Lp * 0.12, Y); g.closePath(); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(Lp * 0.05, -Y); g.lineTo(Lp * 0.1, -Y); g.lineTo(-Lp * 0.07, Y); g.lineTo(-Lp * 0.12, Y); g.fill(); }
  else if (pat === 'diag') { g.beginPath(); g.moveTo(-Lp * 0.05, -Y); g.lineTo(Lp * 0.2, -Y); g.lineTo(Lp * 0.02, Y); g.lineTo(-Lp * 0.23, Y); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(Lp * 0.24, -Y); g.lineTo(Lp * 0.3, -Y); g.lineTo(Lp * 0.12, Y); g.lineTo(Lp * 0.06, Y); g.fill(); }
  else if (pat === 'tri' || pat === 'martini') {
    var cols = pat === 'martini' ? ['#69b3e7', c2, c3] : [c2, c3, c2];
    cols.forEach(function (c, k) { g.fillStyle = c; g.beginPath(); var o = k * Wp * 0.09; g.moveTo(X0, -Y + Wp * 0.05 + o); g.lineTo(X1, -Wp * 0.2 + o); g.lineTo(X1, -Wp * 0.13 + o); g.lineTo(X0, -Y + Wp * 0.12 + o); g.fill(); g.beginPath(); g.moveTo(X0, Y - Wp * 0.05 - o); g.lineTo(X1, Wp * 0.2 - o); g.lineTo(X1, Wp * 0.13 - o); g.lineTo(X0, Y - Wp * 0.12 - o); g.fill(); });
  }
  else if (pat === 'chevron') { g.beginPath(); g.moveTo(X1, -Y); g.lineTo(Lp * 0.05, -Y); g.lineTo(Lp * 0.3, 0); g.lineTo(Lp * 0.05, Y); g.lineTo(X1, Y); g.fill(); g.fillStyle = c3; g.fillRect(X0, -Wp * 0.03, Lp * 0.55, Wp * 0.06); }
  else if (pat === 'gulf') { g.fillRect(X0, -Wp * 0.2, Lp, Wp * 0.4); g.fillStyle = c3; g.fillRect(X0, -Wp * 0.22, Lp, Wp * 0.025); g.fillRect(X0, Wp * 0.195, Lp, Wp * 0.025); }
  else if (pat === 'roof') { /* el techo lleva c2 */ }
  else if (pat === 'stars') { for (var s = 0; s < 6; s++) { g.beginPath(); g.arc(-Lp * 0.25 + s * Lp * 0.06, (s % 2 ? -1 : 1) * Wp * 0.33, Wp * 0.05, 0, 7); g.fill(); } }
  else if (pat === 'checker') { for (var ci = 0; ci < 10; ci++) for (var cj = 0; cj < 5; cj++) if ((ci + cj) % 2) g.fillRect(-Lp * 0.05 + ci * Lp * 0.035, -Y + cj * Wp * 0.2, Lp * 0.035, Wp * 0.2); }
  else if (pat === 'pin') { g.strokeStyle = c2; g.lineWidth = lw * 1.2; pathBody(g, side.map(function (p) { return [p[0] * 0.92, p[1] * 0.8]; }), 0); g.stroke(); }
  // sombreado de volumen (bordes oscuros, lomo iluminado)
  var sg = g.createLinearGradient(0, -Y, 0, Y);
  sg.addColorStop(0, 'rgba(0,0,0,.42)'); sg.addColorStop(0.22, 'rgba(0,0,0,0)'); sg.addColorStop(0.42, 'rgba(255,255,255,.22)'); sg.addColorStop(0.58, 'rgba(255,255,255,.05)'); sg.addColorStop(0.8, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = sg; g.fillRect(X0, -Y, Lp, Wp);
  var lg = g.createLinearGradient(X0, 0, X1, 0);
  lg.addColorStop(0, 'rgba(0,0,0,.25)'); lg.addColorStop(0.12, 'rgba(0,0,0,0)'); lg.addColorStop(0.9, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = lg; g.fillRect(X0, -Y, Lp, Wp);
  // rejillas
  g.fillStyle = 'rgba(0,0,0,.55)';
  if (a.vents === 'hood') for (var v = 0; v < 2; v++) rrect(g, Lp * 0.18, (v ? 1 : -1) * Wp * 0.2 - Wp * 0.06, Lp * 0.12, Wp * 0.12, 2), g.fill();
  if (a.vents === 'engine') for (var e = 0; e < 5; e++) g.fillRect(-Lp * 0.38 + e * Lp * 0.04, -Wp * 0.18, Lp * 0.018, Wp * 0.36);
  if (a.vents === 'side') { g.fillRect(-Lp * 0.15, -Y, Lp * 0.1, Wp * 0.12); g.fillRect(-Lp * 0.15, Y - Wp * 0.12, Lp * 0.1, Wp * 0.12); }
  if (a.vents === 'truck') { g.fillStyle = 'rgba(20,20,20,.85)'; g.fillRect(X0, -Wp * 0.32, Lp * 0.55, Wp * 0.64); g.fillStyle = '#9aa1aa'; g.beginPath(); g.arc(-Lp * 0.12, 0, Wp * 0.16, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(X0 + Lp * 0.04, -Wp * 0.08, Lp * 0.48, Wp * 0.16); }
  if (a.vents === 'cargo') { g.fillStyle = 'rgba(0,0,0,.25)'; for (var cg = 0; cg < 5; cg++) g.fillRect(X0 + Lp * 0.04 + cg * Lp * 0.11, -Y + 2, Lp * 0.012, Wp - 4); }
  if (a.vents === 'rack') { g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = lw; for (var rk = 0; rk < 4; rk++) { g.beginPath(); g.moveTo(-Lp * 0.27 + rk * Lp * 0.1, -Wp * 0.3); g.lineTo(-Lp * 0.27 + rk * Lp * 0.1, Wp * 0.3); g.stroke(); } g.fillStyle = '#222'; rrect(g, X0 + Lp * 0.02, -Wp * 0.3, Lp * 0.1, Wp * 0.6, 3); g.fill(); }
  if (a.splitter) { g.fillStyle = '#151515'; g.fillRect(X1 - Lp * 0.03, -Y, Lp * 0.03, Wp); }
  // --- detalle fino: juntas de paneles, tapón de gasolina, pegatinas
  g.lineWidth = Math.max(0.6, lw * 0.7); g.strokeStyle = 'rgba(0,0,0,.32)';
  if (!a.open && a.cab && a.cab.t === 'closed') {
    var dx0 = a.cab.x0 * Lp, dx1 = (a.cab.x1 + a.cab.ws) * Lp;
    [-1, 1].forEach(function (sd) {
      g.beginPath(); g.moveTo(dx1, sd * Y * 0.98); g.lineTo(dx1, sd * Y * 0.62); g.stroke();             // puerta delantera
      g.beginPath(); g.moveTo(dx0, sd * Y * 0.98); g.lineTo(dx0 + Lp * 0.02, sd * Y * 0.62); g.stroke(); // puerta trasera
      g.beginPath(); g.moveTo((dx0 + dx1) / 2 + Lp * 0.03, sd * Y * 0.8); g.lineTo((dx0 + dx1) / 2 + Lp * 0.07, sd * Y * 0.8); g.stroke(); // manilla
    });
    // capó
    var hx = dx1 + Lp * 0.05; g.beginPath(); g.moveTo(hx, -Y * 0.62); g.quadraticCurveTo(X1 - Lp * 0.02, -Y * 0.7, X1 - Lp * 0.03, 0); g.quadraticCurveTo(X1 - Lp * 0.02, Y * 0.7, hx, Y * 0.62); g.stroke();
    // maletero
    var tx2 = dx0 - Lp * 0.05; g.beginPath(); g.moveTo(tx2, -Y * 0.6); g.lineTo(X0 + Lp * 0.04, -Y * 0.55); g.moveTo(tx2, Y * 0.6); g.lineTo(X0 + Lp * 0.04, Y * 0.55); g.stroke();
    // tapón de gasolina
    g.fillStyle = '#c8ccd2'; g.beginPath(); g.arc(dx0 - Lp * 0.04, Y * 0.78, Wp * 0.045, 0, 7); g.fill(); g.stroke();
  }
  if (!a.open) {
    // pegatinas de patrocinadores en el capó (marcas inventadas: barras de texto)
    var px = (a.cab && a.cab.x1 != null ? (a.cab.x1 + (a.cab.ws || 0)) : 0.2) * Lp + Lp * 0.07, pw = Math.min(Lp * 0.13, X1 - px - Lp * 0.05);
    if (pw > Lp * 0.04) [-1, 1].forEach(function (sd) {
      var py = sd * Y * 0.48;
      g.fillStyle = lum(c1) > 0.6 ? '#1a1a1a' : '#f4f4f4'; rrect(g, px, py - Wp * 0.07, pw, Wp * 0.14, Wp * 0.03); g.fill();
      g.fillStyle = sd > 0 ? '#e10600' : '#1e57b8'; g.fillRect(px + pw * 0.12, py - Wp * 0.025, pw * 0.5, Wp * 0.05);
      g.fillStyle = lum(c1) > 0.6 ? '#bbb' : '#666'; g.fillRect(px + pw * 0.66, py - Wp * 0.025, pw * 0.22, Wp * 0.05);
    });
  }
  // brillo de barniz en diagonal
  var cc = g.createLinearGradient(X0, -Y, X0 + Lp * 0.5, Y);
  cc.addColorStop(0, 'rgba(255,255,255,0)'); cc.addColorStop(0.55, 'rgba(255,255,255,0)'); cc.addColorStop(0.62, 'rgba(255,255,255,.16)'); cc.addColorStop(0.68, 'rgba(255,255,255,0)'); cc.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = cc; g.fillRect(X0, -Y, Lp, Wp);
  g.restore();
  // contorno de cómic
  pathBody(g, side, a.open ? Lp * 0.01 : Lp * 0.03);
  g.lineWidth = lw * 1.4; g.strokeStyle = 'rgba(10,10,12,.9)'; g.lineJoin = 'round'; g.stroke();
  // --- suspensiones de los monoplazas y karts
  if (a.open) {
    g.strokeStyle = '#1a1a1a'; g.lineWidth = Math.max(0.8, lw * 0.9);
    [[a.wf, 1], [a.wr, 1.12]].forEach(function (w) {
      var wx3 = w[0] * Lp, hw3 = Wp / 2 - Wp * (a.open ? 0.24 : 0.2) * 0.5;
      [-1, 1].forEach(function (sd) { g.beginPath(); g.moveTo(wx3 - Lp * 0.03, sd * Wp * 0.1); g.lineTo(wx3, sd * hw3 * 0.8); g.lineTo(wx3 + Lp * 0.03, sd * Wp * 0.1); g.stroke(); });
    });
  }
  // --- habitáculo
  var cb = a.cab;
  if (cb.t === 'closed') {
    var cx0 = cb.x0 * Lp, cx1 = cb.x1 * Lp, cwid = cb.w * Wp;
    // parabrisas
    g.fillStyle = '#1d2530';
    g.beginPath(); g.moveTo(cx1, -cwid / 2); g.lineTo(cx1 + cb.ws * Lp, -cwid / 2 * 0.86); g.lineTo(cx1 + cb.ws * Lp, cwid / 2 * 0.86); g.lineTo(cx1, cwid / 2); g.closePath(); g.fill();
    g.fillStyle = '#0b0d10'; g.fillRect(cx1 + cb.ws * Lp * 0.72, -cwid * 0.42, cb.ws * Lp * 0.28, cwid * 0.84); // franja parasol
    g.fillStyle = 'rgba(160,200,235,.45)'; g.beginPath(); g.moveTo(cx1 + lw, -cwid * 0.38); g.lineTo(cx1 + cb.ws * Lp * 0.8, -cwid * 0.3); g.lineTo(cx1 + cb.ws * Lp * 0.8, -cwid * 0.1); g.lineTo(cx1 + lw, -cwid * 0.18); g.fill();
    // luneta
    g.fillStyle = '#1d2530';
    g.beginPath(); g.moveTo(cx0, -cwid / 2); g.lineTo(cx0 - cb.rw * Lp, -cwid / 2 * 0.86); g.lineTo(cx0 - cb.rw * Lp, cwid / 2 * 0.86); g.lineTo(cx0, cwid / 2); g.closePath(); g.fill();
    // techo
    rrect(g, cx0, -cwid / 2, cx1 - cx0, cwid, cwid * 0.18);
    var roofC = pat === 'roof' ? c2 : (pat === 'stripes' || pat === 'gulf') ? c1 : c1;
    g.fillStyle = roofC; g.fill();
    var rg = g.createLinearGradient(0, -cwid / 2, 0, cwid / 2); rg.addColorStop(0, 'rgba(0,0,0,.3)'); rg.addColorStop(0.45, 'rgba(255,255,255,.25)'); rg.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = rg; g.fill();
    if (pat === 'stripes' || pat === 'gulf') { g.fillStyle = c2; if (pat === 'gulf') g.fillRect(cx0, -Wp * 0.2, cx1 - cx0, Wp * 0.4); else { g.fillRect(cx0, -Wp * 0.17, cx1 - cx0, Wp * 0.12); g.fillRect(cx0, Wp * 0.05, cx1 - cx0, Wp * 0.12); } }
    g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,.75)'; rrect(g, cx0, -cwid / 2, cx1 - cx0, cwid, cwid * 0.18); g.stroke();
    // retrovisores
    g.fillStyle = c1; [-1, 1].forEach(function (s2) { rrect(g, cx1 + cb.ws * Lp * 0.2, s2 * (hwAt(a, cb.x1) * Wp / 2 + Wp * 0.03) - Wp * 0.05, Lp * 0.04, Wp * 0.1, 2); g.fill(); g.stroke(); });
    // dorsal en el techo
    drawNum(g, (cx0 + cx1) / 2, 0, Math.min(cwid, cx1 - cx0) * 0.26, num, lw);
  } else if (cb.t === 'canopy') {
    var kx = (cb.x0 + cb.x1) / 2 * Lp, kl = (cb.x1 - cb.x0) * Lp / 2 * 0.85, kw = cb.w * Wp / 2 * 0.72;
    if (a.fin) { g.fillStyle = shade(c1, -0.35); g.fillRect(-Lp * 0.46, -lw, kx - kl + Lp * 0.46, lw * 2); }
    g.beginPath(); g.ellipse(kx, 0, kl, kw, 0, 0, 7); var cg = g.createRadialGradient(kx + kl * 0.3, -kw * 0.3, 1, kx, 0, kl); cg.addColorStop(0, '#5d7890'); cg.addColorStop(0.5, '#1f2a36'); cg.addColorStop(1, '#0c1016'); g.fillStyle = cg; g.fill(); g.lineWidth = lw; g.strokeStyle = '#000'; g.stroke();
    g.beginPath(); g.ellipse(kx + kl * 0.25, -kw * 0.35, kl * 0.5, kw * 0.22, -0.15, 0, 7); g.fillStyle = 'rgba(170,210,240,.45)'; g.fill();
    drawNum(g, Lp * 0.33, 0, Wp * 0.15, num, lw);
    drawNum(g, -Lp * 0.25, -Wp * 0.33, Wp * 0.13, num, lw); drawNum(g, -Lp * 0.25, Wp * 0.33, Wp * 0.13, num, lw);
  } else {
    // monoplaza: cockpit + casco
    var ox = cb.x * Lp;
    if (cb.screen) { g.fillStyle = 'rgba(170,210,240,.55)'; g.fillRect(ox + Lp * 0.08, -Wp * 0.28, Lp * 0.03, Wp * 0.56); g.fillStyle = '#3e2723'; rrect(g, ox - Lp * 0.1, -Wp * 0.3, Lp * 0.18, Wp * 0.6, Wp * 0.1); g.fill(); }
    rrect(g, ox - Lp * 0.06, -Wp * 0.1, Lp * 0.14, Wp * 0.2, Wp * 0.08); g.fillStyle = '#0c0c0c'; g.fill();
    g.beginPath(); g.arc(ox, 0, Wp * 0.085, 0, 7); g.fillStyle = c3 === c1 ? '#f5f5f5' : c3; g.fill(); g.lineWidth = lw; g.strokeStyle = '#000'; g.stroke();
    g.fillStyle = '#1d2530'; g.fillRect(ox + Wp * 0.02, -Wp * 0.05, Wp * 0.06, Wp * 0.1);
    if (cb.halo) { g.strokeStyle = '#222'; g.lineWidth = lw * 1.6; g.beginPath(); g.ellipse(ox + Lp * 0.01, 0, Lp * 0.06, Wp * 0.12, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(ox + Lp * 0.07, 0); g.lineTo(ox + Lp * 0.11, 0); g.stroke(); }
    // toma de aire
    g.fillStyle = shade(c1, -0.3); rrect(g, ox - Lp * 0.22, -Wp * 0.07, Lp * 0.15, Wp * 0.14, Wp * 0.05); g.fill();
    drawNum(g, Lp * 0.25, 0, Wp * 0.1, num, lw);
  }
  // --- faros y pilotos
  var fx2 = a.prof[a.prof.length - 1][0] * Lp - Lp * 0.035;
  if (!a.open) {
    var fy = hwAt(a, 0.46) * Wp / 2 * 0.72;
    g.fillStyle = '#fff8d0';
    if (a.lights === 'round' || a.lights === 'quad') { [-1, 1].forEach(function (s3) { g.beginPath(); g.arc(fx2 - Lp * 0.02, s3 * fy, Wp * 0.08, 0, 7); g.fill(); g.stroke(); if (a.lights === 'quad') { g.beginPath(); g.arc(fx2, s3 * fy * 0.4, Wp * 0.06, 0, 7); g.fill(); g.stroke(); } }); }
    else if (a.lights === 'pod') { for (var k2 = -1.5; k2 <= 1.5; k2++) { g.beginPath(); g.arc(fx2 + Lp * 0.01, k2 * Wp * 0.17, Wp * 0.055, 0, 7); g.fill(); g.stroke(); } }
    else if (a.lights === 'slim') { [-1, 1].forEach(function (s3) { g.fillRect(fx2 - Lp * 0.04, s3 * fy - Wp * 0.03, Lp * 0.06, Wp * 0.06); }); }
    else { [-1, 1].forEach(function (s3) { rrect(g, fx2 - Lp * 0.02, s3 * fy - Wp * 0.09, Lp * 0.035, Wp * 0.18, 2); g.fill(); g.stroke(); }); }
    g.fillStyle = '#d0141c';
    var rx = a.prof[0][0] * Lp + Lp * 0.004, ry = a.prof[0][1] * Wp / 2 * 0.78;
    [-1, 1].forEach(function (s4) { g.fillRect(rx, s4 * ry - Wp * 0.07, Lp * 0.025, Wp * 0.14); });
  }
  // --- alerón trasero
  if (a.wing) {
    var wx2 = a.wing.x * Lp, ww2 = a.wing.w * Wp, wd = a.wing.d * Lp;
    g.fillStyle = '#111'; g.fillRect(wx2 + wd * 0.3, -Wp * 0.18, wd * 0.5, lw * 1.5); g.fillRect(wx2 + wd * 0.3, Wp * 0.18, wd * 0.5, lw * 1.5);
    rrect(g, wx2 - wd / 2, -ww2 / 2, wd, ww2, wd * 0.25);
    g.fillStyle = (pat === 'split' || pat === 'chevron') ? c2 : (lum(c1) > 0.8 ? '#1a1a1a' : c1); g.fill();
    var wg = g.createLinearGradient(wx2 - wd / 2, 0, wx2 + wd / 2, 0); wg.addColorStop(0, 'rgba(0,0,0,.4)'); wg.addColorStop(1, 'rgba(255,255,255,.25)');
    g.fillStyle = wg; g.fill(); g.lineWidth = lw; g.strokeStyle = '#000'; g.stroke();
    g.fillStyle = '#0d0d0d'; g.fillRect(wx2 - wd * 0.7, -ww2 / 2 - lw, wd * 1.4, lw * 2.2); g.fillRect(wx2 - wd * 0.7, ww2 / 2 - lw, wd * 1.4, lw * 2.2);
  }
}

function drawNum(g, x, y, r, num, lw) {
  g.save(); g.translate(x, y); g.rotate(Math.PI / 2);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fafafa'; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = '#111'; g.stroke();
  g.fillStyle = '#111'; g.font = '900 ' + (r * (String(num).length > 2 ? 0.95 : 1.3)) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(num), 0, r * 0.06);
  g.restore();
}

// Caché de sprites (coche + silueta oscura para sombra y laterales)
var SPRITES = {};
function carSprite(car, ppm, custom) {
  var key = car.id + '@' + ppm + (custom ? JSON.stringify(custom) : '');
  if (SPRITES[key]) return SPRITES[key];
  var a = ARCH[LIVERY[car.id][0]];
  var Wm = a.W * 1.35, Lm = a.L * 1.12;
  var cw = Math.ceil(Lm * ppm), ch = Math.ceil(Wm * ppm);
  var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  var g = cv.getContext('2d'); g.translate(cw / 2, ch / 2); paintCar(g, car, ppm, { custom: custom });
  var sil = document.createElement('canvas'); sil.width = cw; sil.height = ch;
  var s = sil.getContext('2d'); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, cw, ch);
  // máscara de brillo del barniz (franja diagonal recortada a la carrocería)
  var gl = document.createElement('canvas'); gl.width = cw; gl.height = ch; var glg = gl.getContext('2d');
  glg.drawImage(cv, 0, 0); glg.globalCompositeOperation = 'source-in';
  var gg = glg.createLinearGradient(cw * 0.2, 0, cw * 0.8, ch); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.42, 'rgba(255,255,255,0.9)'); gg.addColorStop(0.5, 'rgba(255,255,255,0.15)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
  glg.fillStyle = gg; glg.fillRect(0, 0, cw, ch);
  // sombra difuminada (se calcula una vez por sprite)
  try { var sb = document.createElement('canvas'); sb.width = cw; sb.height = ch; var sbg = sb.getContext('2d'); sbg.filter = 'blur(' + Math.max(1, Math.round(ppm * 0.0035)) + 'px)'; sbg.drawImage(sil, 0, 0); if (sbg.filter !== 'none') sil = sb; } catch (e) { }
  // laterales: tres tonos, del bajo (oscuro) al alto (casi el color), para que la carrocería tenga pared
  var sides = [0.7, 0.5, 0.32].map(function (dk) {
    var c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch;
    var x2 = c2.getContext('2d'); x2.drawImage(cv, 0, 0); x2.globalCompositeOperation = 'source-atop'; x2.fillStyle = 'rgba(0,0,0,' + dk + ')'; x2.fillRect(0, 0, cw, ch); return c2;
  });
  // modelado del techo: bordes que caen hacia la sombra y luz arriba a la izquierda
  var shade = document.createElement('canvas'); shade.width = cw; shade.height = ch;
  try {
    var shg = shade.getContext('2d'), bl = Math.max(2, Math.round(ppm * 0.012));
    shg.drawImage(sil, 0, 0);
    shg.globalCompositeOperation = 'destination-out'; shg.filter = 'blur(' + bl + 'px)';
    var sk = 0.86; shg.drawImage(sil, cw * (1 - sk) / 2, ch * (1 - sk) / 2, cw * sk, ch * sk); shg.filter = 'none';
    shg.globalCompositeOperation = 'source-atop'; shg.fillStyle = 'rgba(0,0,0,0.85)'; shg.fillRect(0, 0, cw, ch);
    shg.globalCompositeOperation = 'source-over';
    var hl = document.createElement('canvas'); hl.width = cw; hl.height = ch; var hg = hl.getContext('2d');
    hg.drawImage(cv, 0, 0); hg.globalCompositeOperation = 'source-in';
    var lg = hg.createLinearGradient(0, 0, cw * 0.35, ch); lg.addColorStop(0, 'rgba(255,255,255,0.32)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.04)'); lg.addColorStop(1, 'rgba(0,0,0,0.18)');
    hg.fillStyle = lg; hg.fillRect(0, 0, cw, ch);
    shg.drawImage(hl, 0, 0);
  } catch (e) { }
  // ruedas: asoman por los lados y dan apoyo al coche
  var wheels = document.createElement('canvas'); wheels.width = cw; wheels.height = ch;
  var wg = wheels.getContext('2d'); wg.translate(cw / 2, ch / 2);
  var wl = a.L * 0.17 * ppm, ww = a.W * 0.2 * ppm, wx = a.L * 0.31 * ppm, wy = a.W * 0.47 * ppm;
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {
    var x0 = q[0] * wx - wl / 2, y0 = q[1] * wy - ww / 2;
    wg.fillStyle = '#16181c'; rrectPath(wg, x0, y0, wl, ww, Math.min(wl, ww) * 0.35); wg.fill();
    wg.fillStyle = 'rgba(255,255,255,0.18)'; wg.fillRect(x0 + wl * 0.15, y0 + ww * (q[1] > 0 ? 0.62 : 0.18), wl * 0.7, ww * 0.18);
  });
  SPRITES[key] = { cv: cv, sil: sil, side: sides[1], sides: sides, shade: shade, wheels: wheels, gloss: gl, w: cw, h: ch, ppm: ppm, a: a };
  return SPRITES[key];
}

// Pinta los iconos de coche de la interfaz
function paintCarIcons(root) {
  root.querySelectorAll('canvas[data-car]').forEach(function (c) {
    var car = CARS[+c.getAttribute('data-car')], a = ARCH[LIVERY[car.id][0]];
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth || 84, H = c.clientHeight || 50;
    c.width = W * dpr; c.height = H * dpr;
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    var ppm = Math.min((W - 6) / (a.L * 1.1), (H - 6) / (a.W * 1.3));
    g.save(); g.translate(W / 2 + 2, H / 2 + 3); g.globalAlpha = 0.35; g.filter = 'blur(2px)';
    var cu = c.getAttribute('data-orig') ? null : (typeof S !== 'undefined' && S.owned && S.owned[car.id] && S.owned[car.id].custom) || null;
    var sp = carSprite(car, Math.round(ppm * dpr), cu);
    g.drawImage(sp.sil, -sp.w / dpr / 2, -sp.h / dpr / 2, sp.w / dpr, sp.h / dpr); g.restore();
    g.drawImage(sp.cv, W / 2 - sp.w / dpr / 2, H / 2 - sp.h / dpr / 2, sp.w / dpr, sp.h / dpr);
  });
}

function rrectPath(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
