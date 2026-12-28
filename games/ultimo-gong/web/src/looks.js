// How every boxer looks: skin, hair and gear. Physique and face shape come from
// tools/roster.py; numbers and texts for the career live in roster.js.
const shave = { must: 0, chin: 0, jaw: 0, dens: 0, len: 0 };

export const LOOKS = {
  p_nino: { cut: 1.05, skin: '#c39474', eyes: '#5a3b22', body: 0.35, hair: { style: 'fade', col: '#1f140e', len: 0.013 }, beard: { must: 0.5, chin: 0.55, jaw: 0.45, dens: 0.2, len: 0 } },
  p_malik: { cut: 1.1, skin: '#6b4330', eyes: '#2b1a10', body: 0.05, hair: { style: 'curly', col: '#0f0b0a', len: 0.010 }, beard: { must: 0.8, chin: 1, jaw: 0.25, dens: 0.8, len: 0.003 } },
  p_kenji: { cut: 1.1, skin: '#d8ad8a', eyes: '#2a1a12', body: 0, hair: { style: 'crop', col: '#0e0c0f', len: 0.022, root: 0.8 }, beard: shave },
  p_rocco: { cut: 0.95, skin: '#a37454', eyes: '#3d2515', body: 0.5, hair: { style: 'buzz', col: '#17100c', len: 0.003 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.007 } },

  bullone: {
    cut: 0.45, skin: '#d2a088', eyes: '#5d6b52', body: 0.9, brow: 1, hair: { style: 'monk', col: '#4a3426', grey: '#8a7c70', len: 0.009, root: 0.55 },
    beard: { must: 1, chin: 0.35, jaw: 0.4, dens: 1, len: 0.011, col: '#4d3425' },
    gloves: { main: '#6e3d1f', palm: '#5a3018', strap: '#d8c7a4', trim: '#d8c7a4', stitch: '#e2cf9f', rough: 0.5 },
    shorts: { art: 'denim', main: '#24405f', side: '#d9782b', trim: '#e8b04a', band: '#d9782b', text: '#1b2a3c', name: 'BULLONE' }, boots: { main: '#2b2622', trim: '#d9782b', accent: '#d9782b', sole: '#c9a36a' },
  },
  metronomo: {
    cut: 1.15, skin: '#a07252', eyes: '#2f1d12', body: 0.2, hair: { style: 'fade', col: '#120d0b', len: 0.012 }, beard: { must: 0.7, chin: 1, jaw: 0.1, dens: 0.9, len: 0.005 },
    gloves: { main: '#0f7f80', palm: '#0b5f61', thumb: '#f2efe6', strap: '#f2efe6', trim: '#0f7f80' },
    shorts: { art: 'pendulum', main: '#f1eee4', side: '#0f7f80', trim: '#f0b43c', band: '#0f7f80', text: '#f1eee4', name: 'METRONOMO' }, boots: { main: '#f1eee4', trim: '#0f7f80', accent: '#0f7f80' },
  },
  gru: {
    cut: 0.85, skin: '#d0a28a', eyes: '#6f8795', body: 0.6, hair: { style: 'buzz', col: '#6f5c42', len: 0.004, root: 0.6 }, beard: { must: 0.8, chin: 0.9, jaw: 0.85, dens: 0.6, len: 0.003, col: '#7a5f41' }, browCol: '#6b5237',
    gloves: { main: '#f0b21a', palm: '#17181b', thumb: '#17181b', strap: '#17181b', trim: '#f0b21a', stitch: '#17181b' },
    shorts: { art: 'hazard', main: '#17181b', side: '#f0b21a', trim: '#17181b', hem: '#f0b21a', band: '#f0b21a', text: '#17181b', bandLine: '#17181b', name: 'LA GRU' }, boots: { main: '#17181b', trim: '#f0b21a', accent: '#f0b21a', sole: '#f0b21a' },
  },
  volpe: {
    cut: 1.25, skin: '#d8a88c', eyes: '#5e7a3e', body: 0.15, freckle: 1, hair: { style: 'slick', col: '#8f3b12', len: 0.017 }, beard: { must: 0.75, chin: 0.8, jaw: 0.1, dens: 0.7, len: 0.006, col: '#94431a' }, browCol: '#7c3514',
    gloves: { main: '#e2601b', palm: '#1d1a1a', strap: '#1d1a1a', trim: '#f5efe4', stitch: '#f5efe4' },
    shorts: { art: 'tail', main: '#1d1a1a', side: '#e2601b', trim: '#f5efe4', band: '#e2601b', text: '#1d1a1a', name: 'VOLPE' }, boots: { main: '#1d1a1a', trim: '#e2601b', accent: '#e2601b', lace: '#e2601b' },
  },
  tamburo: {
    cut: 1.05, skin: '#623e2d', eyes: '#22140c', body: 0.02, hair: { style: 'curly', col: '#0c0908', len: 0.016 }, beard: { must: 0.6, chin: 1, jaw: 0.5, dens: 1, len: 0.006 },
    gloves: { main: '#17713a', palm: '#0e4d27', thumb: '#e8b321', strap: '#e8b321', trim: '#c5281c' },
    shorts: { art: 'zigzag', main: '#e8b321', side: '#17713a', trim: '#c5281c', band: '#17713a', text: '#e8b321', name: 'TAMBURO' }, boots: { main: '#e8b321', trim: '#17713a', accent: '#c5281c', sole: '#1d1a17' },
  },
  cemento: {
    cut: 0.8, skin: '#c99f87', eyes: '#5c6a72', body: 0.8, hair: { style: 'bald', col: '#8c8882', len: 0, root: 0.12 }, beard: { must: 0.9, chin: 1, jaw: 0.95, dens: 1, len: 0.005, col: '#77726b' }, browCol: '#5c544b',
    gloves: { main: '#74787c', palm: '#54585c', strap: '#b3261e', trim: '#b3261e', rough: 0.6 },
    shorts: { art: 'blocks', main: '#7d8286', side: '#54585c', trim: '#b3261e', band: '#b3261e', text: '#e9e6df', bandLine: '#e9e6df', name: 'CEMENTO', rough: 0.62 }, boots: { main: '#54585c', trim: '#b3261e', accent: '#b3261e', sole: '#2a2c2e' },
  },
  specchio: {
    cut: 1.1, skin: '#bd8e70', eyes: '#4e3a2c', body: 0.1, hair: { style: 'slick', col: '#0f0d10', len: 0.015 }, beard: { must: 0.55, chin: 0, jaw: 0, dens: 0.8, len: 0.002 },
    gloves: { main: '#b9bec6', palm: '#8c929c', thumb: '#b9bec6', strap: '#15161b', trim: '#15161b', stitch: '#15161b', metal: 0.85, rough: 0.24 },
    shorts: { art: 'harlequin', main: '#15161b', side: '#b9bec6', trim: '#b9bec6', band: '#15161b', text: '#d9dee6', name: 'SPECCHIO', back: 'OIHCCEPS', rough: 0.3 }, boots: { main: '#15161b', trim: '#b9bec6', accent: '#b9bec6' },
  },
  fulmine: {
    cut: 1.25, skin: '#ac7b5a', eyes: '#2d1b10', body: 0.05, hair: { style: 'mohawk', col: '#e8c93a', len: 0.030, root: 0.16 }, beard: { must: 0.3, chin: 0.9, jaw: 0.1, dens: 0.8, len: 0.003, col: '#1b120d' }, browCol: '#1b120d',
    gloves: { main: '#5a22a8', palm: '#3a1475', thumb: '#ffd91f', strap: '#ffd91f', trim: '#5a22a8', stitch: '#ffd91f' },
    shorts: { art: 'bolt', main: '#4b1c92', side: '#ffd91f', trim: '#fff6c8', band: '#ffd91f', text: '#3a1475', bandLine: '#3a1475', name: 'FULMINE' }, boots: { main: '#ffd91f', trim: '#4b1c92', accent: '#4b1c92', sole: '#f5f0dc' },
  },
  santoro: {
    cut: 0.9, skin: '#ba8d70', eyes: '#3a2415', body: 0.45, hair: { style: 'slick', col: '#1d1613', grey: '#9a938c', len: 0.016 }, beard: { must: 0.95, chin: 1, jaw: 0.8, dens: 0.9, len: 0.005, col: '#2c231e' }, browCol: '#1d1613',
    gloves: { main: '#c79a2f', palm: '#7a0f1e', strap: '#f4efe4', trim: '#f4efe4', metal: 0.45, rough: 0.3 },
    shorts: { art: 'royal', main: '#f4efe4', side: '#7a0f1e', trim: '#c79a2f', band: '#7a0f1e', text: '#e5bd57', name: 'SANTORO', back: 'IL RE', rough: 0.34 }, boots: { main: '#f4efe4', trim: '#c79a2f', accent: '#7a0f1e', lace: '#c79a2f' },
  },
  // ---- the boxers of the world: rivals.js ----
  mistral: {
    cut: 1.15, skin: '#c4926f', eyes: '#5b7f8c', body: 0.25, hair: { style: 'curly', col: '#3a271a', len: 0.018 }, beard: { must: 0.7, chin: 0.8, jaw: 0.6, dens: 0.55, len: 0.003, col: '#3a271a' },
    gloves: { main: '#2f6f9f', palm: '#1c4664', thumb: '#f3efe4', strap: '#f3efe4', trim: '#e2b23c', stitch: '#f3efe4' },
    shorts: { art: 'waves', main: '#f3efe4', side: '#2f6f9f', trim: '#e2b23c', band: '#2f6f9f', text: '#f3efe4', name: 'MISTRAL' }, boots: { main: '#f3efe4', trim: '#2f6f9f', accent: '#e2b23c', sole: '#2f6f9f' },
  },
  notaio: {
    cut: 0.95, skin: '#d8b09a', eyes: '#6b7d86', body: 0.2, hair: { style: 'slick', col: '#5b4030', grey: '#8c8078', len: 0.013 }, beard: { must: 1, chin: 0, jaw: 0, dens: 1, len: 0.004, col: '#5b4030' }, browCol: '#4e3728',
    gloves: { main: '#1f2a44', palm: '#141c2e', strap: '#d8c9a2', trim: '#d8c9a2', stitch: '#d8c9a2', rough: 0.32 },
    shorts: { art: 'pinstripe', main: '#1f2a44', side: '#8d1f2d', trim: '#d8c9a2', band: '#d8c9a2', text: '#1f2a44', bandLine: '#8d1f2d', name: 'IL NOTAIO', rough: 0.45 }, boots: { main: '#15181f', trim: '#d8c9a2', accent: '#8d1f2d' },
  },
  fegato: {
    cut: 0.6, skin: '#a8714f', eyes: '#2a180e', body: 0.2, hair: { style: 'buzz', col: '#120d0b', len: 0.004 }, beard: { must: 0.8, chin: 0.9, jaw: 0, dens: 0.8, len: 0.003 },
    gloves: { main: '#c22f7a', palm: '#8a1c54', thumb: '#ffcf3a', strap: '#ffcf3a', trim: '#1f9a8a' },
    shorts: { art: 'papel', main: '#1f9a8a', side: '#c22f7a', trim: '#ffcf3a', band: '#c22f7a', text: '#ffcf3a', name: 'FEGATO' }, boots: { main: '#f0e6d0', trim: '#c22f7a', accent: '#1f9a8a', sole: '#ffcf3a' },
  },
  vulcano: {
    cut: 0.8, skin: '#9c6a4a', eyes: '#22130b', body: 0.15, hair: { style: 'slick', col: '#0d0a0a', len: 0.016 }, beard: { must: 0.9, chin: 0.6, jaw: 0.2, dens: 0.75, len: 0.004 },
    gloves: { main: '#d9421a', palm: '#1a1414', thumb: '#1a1414', strap: '#1a1414', trim: '#ffab2e', stitch: '#ffab2e' },
    shorts: { art: 'lava', main: '#1c1614', side: '#d9421a', trim: '#ffab2e', band: '#d9421a', text: '#1c1614', name: 'VULCANO' }, boots: { main: '#1c1614', trim: '#d9421a', accent: '#ffab2e', sole: '#d9421a' },
  },
  catena: {
    cut: 1.15, skin: '#5a3a2a', eyes: '#20120b', body: 0.05, hair: { style: 'fade', col: '#0b0808', len: 0.010 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.010 },
    gloves: { main: '#1d4f91', palm: '#12325c', strap: '#e9e4d8', trim: '#e2622a', stitch: '#e9e4d8' },
    shorts: { art: 'chain', main: '#2a3240', side: '#1d4f91', trim: '#e2622a', band: '#e2622a', text: '#ffffff', bandLine: '#2a3240', name: 'CATENA' }, boots: { main: '#2a3240', trim: '#e2622a', accent: '#1d4f91', sole: '#c9b48a' },
  },
  grattacielo: {
    cut: 1.1, skin: '#6e4633', eyes: '#26160d', body: 0, hair: { style: 'crop', col: '#0d0a09', len: 0.016, root: 0.85 }, beard: { must: 0.45, chin: 0.9, jaw: 0.1, dens: 0.8, len: 0.004 },
    gloves: { main: '#e8e4da', palm: '#1a1c22', thumb: '#1a1c22', strap: '#1a1c22', trim: '#c9a13b', stitch: '#c9a13b' },
    shorts: { art: 'towers', main: '#12151c', side: '#c9a13b', trim: '#e8e4da', band: '#e8e4da', text: '#12151c', bandLine: '#c9a13b', name: 'TOLLIVER', back: 'PIANO 60', rough: 0.36 }, boots: { main: '#12151c', trim: '#c9a13b', accent: '#e8e4da' },
  },
  miraggio: {
    cut: 1.25, skin: '#b98660', eyes: '#6a4a2a', body: 0.2, hair: { style: 'curly', col: '#17100d', len: 0.020 }, beard: { must: 0.6, chin: 0.8, jaw: 0.7, dens: 0.75, len: 0.004 },
    gloves: { main: '#e0a458', palm: '#a56b2c', strap: '#2c8c93', trim: '#2c8c93', stitch: '#fff1d6' },
    shorts: { art: 'dunes', main: '#f0d9ac', side: '#e0a458', trim: '#2c8c93', band: '#2c8c93', text: '#fff1d6', name: 'MIRAGGIO' }, boots: { main: '#f0d9ac', trim: '#2c8c93', accent: '#e0a458', sole: '#a56b2c' },
  },
  falco: {
    cut: 1.0, skin: '#a87450', eyes: '#8a6428', body: 0.25, hair: { style: 'fade', col: '#0f0b0a', len: 0.014 }, beard: { must: 0.9, chin: 1, jaw: 0.95, dens: 1, len: 0.007 },
    gloves: { main: '#f0ece2', palm: '#5b3a24', strap: '#5b3a24', trim: '#b98a3a', stitch: '#b98a3a', rough: 0.3 },
    shorts: { art: 'wings', main: '#5b3a24', side: '#f0ece2', trim: '#d2a552', band: '#f0ece2', text: '#5b3a24', bandLine: '#d2a552', name: 'IL FALCO', rough: 0.4 }, boots: { main: '#5b3a24', trim: '#f0ece2', accent: '#d2a552' },
  },
  vespa: {
    cut: 1.15, skin: '#b88560', eyes: '#24150d', body: 0, hair: { style: 'mohawk', col: '#110d0c', len: 0.026, root: 0.4 }, beard: shave,
    gloves: { main: '#f4c21c', palm: '#1a1716', thumb: '#1a1716', strap: '#1a1716', trim: '#f4c21c', stitch: '#1a1716' },
    shorts: { art: 'hoops', main: '#f4c21c', side: '#1a1716', trim: '#f7f1dd', band: '#1a1716', text: '#f4c21c', name: 'VESPA' }, boots: { main: '#1a1716', trim: '#f4c21c', accent: '#f4c21c', lace: '#f4c21c', sole: '#f7f1dd' },
  },
  origami: {
    cut: 1.3, skin: '#d6ae8c', eyes: '#1f1410', body: 0, hair: { style: 'slick', col: '#0b0a0d', len: 0.020 }, beard: shave,
    gloves: { main: '#f4f1ea', palm: '#c8283a', strap: '#c8283a', trim: '#f4f1ea', stitch: '#c8283a' },
    shorts: { art: 'folds', main: '#f4f1ea', side: '#c8283a', trim: '#1b1e2a', band: '#1b1e2a', text: '#f4f1ea', name: 'ORIGAMI', rough: 0.55 }, boots: { main: '#f4f1ea', trim: '#c8283a', accent: '#1b1e2a', sole: '#c8283a' },
  },
  bolero: {
    cut: 1.1, skin: '#7e523a', eyes: '#3a2414', body: 0.05, hair: { style: 'fade', col: '#130d0b', len: 0.016 }, beard: { must: 1, chin: 0, jaw: 0, dens: 1, len: 0.003 },
    gloves: { main: '#0f8a6c', palm: '#0a5a47', strap: '#ffe2b0', trim: '#e8442e', stitch: '#ffe2b0' },
    shorts: { art: 'stave', main: '#ffe2b0', side: '#e8442e', trim: '#0f8a6c', band: '#e8442e', text: '#ffe2b0', name: 'BOLERO' }, boots: { main: '#ffffff', trim: '#e8442e', accent: '#0f8a6c', sole: '#e8442e' },
  },
  eclissi: {
    cut: 1.0, skin: '#3f281f', eyes: '#1a0f0a', body: 0, hair: { style: 'bald', col: '#0a0707', len: 0, root: 0.25 }, beard: { must: 0.8, chin: 1, jaw: 0.9, dens: 1, len: 0.006 },
    gloves: { main: '#16131c', palm: '#2c2338', strap: '#ff9d2e', trim: '#ff9d2e', stitch: '#ff9d2e', rough: 0.26 },
    shorts: { art: 'eclipse', main: '#16131c', side: '#ff9d2e', trim: '#ffe7b8', band: '#16131c', text: '#ff9d2e', bandLine: '#ff9d2e', name: 'ECLISSI', rough: 0.34 }, boots: { main: '#16131c', trim: '#ff9d2e', accent: '#ff9d2e' },
  },
  nessuno: {
    cut: 1.05, skin: '#b88a6a', eyes: '#7f9aa3', body: 0.3, hair: { style: 'curly', col: '#6d6660', grey: '#c9c4bb', len: 0.014 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.009, col: '#8b847b' }, browCol: '#4c443c',
    gloves: { main: '#0f3a5c', palm: '#e9e3d2', strap: '#e9e3d2', trim: '#c9a24a', stitch: '#c9a24a', rough: 0.28 },
    shorts: { art: 'meander', main: '#e9e3d2', side: '#0f3a5c', trim: '#c9a24a', band: '#0f3a5c', text: '#e9e3d2', name: 'NESSUNO', rough: 0.38 }, boots: { main: '#e9e3d2', trim: '#0f3a5c', accent: '#c9a24a', lace: '#0f3a5c' },
  },  // ---- the second wave: challengers.js ----
  sampietrino: {
    cut: 0.6, skin: '#c79b7c', eyes: '#4a3320', body: 0.75, brow: 0.9, hair: { style: 'buzz', col: '#2a1d15', len: 0.004 }, beard: { must: 1, chin: 0.7, jaw: 0.7, dens: 0.55, len: 0.0025 },
    gloves: { main: '#3b3d42', palm: '#26272b', strap: '#8e2f25', trim: '#e6dcc6', stitch: '#e6dcc6', rough: 0.55 },
    shorts: { art: 'cobbles', main: '#8e2f25', side: '#35373c', trim: '#e6dcc6', band: '#35373c', text: '#e6dcc6', name: 'SAMPIETRINO', rough: 0.5 }, boots: { main: '#26272b', trim: '#e6dcc6', accent: '#8e2f25', sole: '#c9a36a' },
  },
  scirocco: {
    cut: 1.15, skin: '#b07e5a', eyes: '#3a2616', body: 0.3, hair: { style: 'curly', col: '#15100c', len: 0.019 }, beard: { must: 0.6, chin: 0.6, jaw: 0.6, dens: 0.4, len: 0.002 },
    gloves: { main: '#e8792a', palm: '#a8481a', thumb: '#f0dcb4', strap: '#f0dcb4', trim: '#7a2a12', stitch: '#f0dcb4' },
    shorts: { art: 'gusts', main: '#f0dcb4', side: '#e0621e', trim: '#7a2a12', band: '#e0621e', text: '#fff1d0', name: 'SCIROCCO' }, boots: { main: '#f0dcb4', trim: '#e0621e', accent: '#7a2a12', sole: '#7a2a12' },
  },
  gondola: {
    cut: 1.05, skin: '#d3a78a', eyes: '#5f7a86', body: 0.25, hair: { style: 'slick', col: '#6a4f32', len: 0.017 }, beard: { must: 0.95, chin: 0.2, jaw: 0, dens: 0.85, len: 0.005, col: '#6a4f32' }, browCol: '#5a4229',
    gloves: { main: '#14151a', palm: '#0c0d10', strap: '#b8232c', trim: '#c9a13b', stitch: '#c9a13b', rough: 0.22 },
    shorts: { art: 'hoops', main: '#f2efe6', side: '#1c2f55', trim: '#b8232c', band: '#14151a', text: '#c9a13b', bandLine: '#c9a13b', name: 'GONDOLA' }, boots: { main: '#14151a', trim: '#c9a13b', accent: '#b8232c' },
  },
  nebbia: {
    cut: 1.1, skin: '#d9b6a0', eyes: '#7b8a8f', body: 0.1, hair: { style: 'crop', col: '#4f4238', len: 0.018, root: 0.8 }, beard: { must: 0.5, chin: 0.5, jaw: 0.5, dens: 0.35, len: 0.002 },
    gloves: { main: '#c9cdd0', palm: '#9aa0a5', strap: '#e0b23a', trim: '#6d747a', stitch: '#6d747a', rough: 0.5 },
    shorts: { art: 'mist', main: '#aab1b6', side: '#59626a', trim: '#e0b23a', band: '#59626a', text: '#e9edf0', name: 'NEBBIA', rough: 0.5 }, boots: { main: '#c9cdd0', trim: '#59626a', accent: '#e0b23a' },
  },
  trifoglio: {
    cut: 1.0, skin: '#e2bba6', eyes: '#4f7d5a', body: 0.3, freckle: 1, hair: { style: 'crop', col: '#a5501c', len: 0.015, root: 0.8 }, beard: { must: 0.6, chin: 0.7, jaw: 0.7, dens: 0.6, len: 0.004, col: '#b05a22' }, browCol: '#8f4a1c',
    gloves: { main: '#1f7a45', palm: '#14522e', thumb: '#f1eee0', strap: '#f1eee0', trim: '#d9a521', stitch: '#f1eee0' },
    shorts: { art: 'clover', main: '#f1eee0', side: '#1f7a45', trim: '#d9a521', band: '#1f7a45', text: '#f1eee0', name: 'TRIFOGLIO' }, boots: { main: '#f1eee0', trim: '#1f7a45', accent: '#d9a521', sole: '#1f7a45' },
  },
  duende: {
    cut: 1.15, skin: '#b98761', eyes: '#2c1a10', body: 0.3, hair: { style: 'slick', col: '#0e0b0b', len: 0.028 }, beard: { must: 0.9, chin: 0.45, jaw: 0, dens: 0.9, len: 0.004 },
    gloves: { main: '#15100f', palm: '#b3161e', strap: '#b3161e', trim: '#f4efe2', stitch: '#b3161e', rough: 0.28 },
    shorts: { art: 'dots', main: '#b3161e', side: '#15100f', trim: '#f4efe2', band: '#15100f', text: '#f4efe2', bandLine: '#b3161e', name: 'DUENDE' }, boots: { main: '#15100f', trim: '#b3161e', accent: '#f4efe2', lace: '#b3161e' },
  },
  carbone: {
    cut: 0.75, skin: '#d8b39c', eyes: '#6c7f8c', body: 0.65, brow: 0.9, hair: { style: 'buzz', col: '#3b3531', grey: '#8d8780', len: 0.003 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.010, col: '#3a322d' },
    gloves: { main: '#1b1a1a', palm: '#111010', strap: '#f2a321', trim: '#3a3835', stitch: '#f2a321', rough: 0.62 },
    shorts: { art: 'coal', main: '#191817', side: '#3a3835', trim: '#f2a321', band: '#f2a321', text: '#191817', bandLine: '#191817', name: 'CARBONE', rough: 0.6 }, boots: { main: '#191817', trim: '#f2a321', accent: '#f2a321', sole: '#3a3835' },
  },
  boreale: {
    cut: 1.05, skin: '#e6c4b0', eyes: '#7fa3b8', body: 0.1, hair: { style: 'slick', col: '#c9a968', len: 0.019 }, beard: { must: 0.5, chin: 0.6, jaw: 0.6, dens: 0.5, len: 0.005, col: '#b99655' }, browCol: '#a8894f',
    gloves: { main: '#10182e', palm: '#0a0f1e', thumb: '#3fd6a0', strap: '#3fd6a0', trim: '#9a6be0', stitch: '#3fd6a0', rough: 0.3 },
    shorts: { art: 'aurora', main: '#10182e', side: '#3fd6a0', trim: '#9a6be0', band: '#0a0f1e', text: '#3fd6a0', bandLine: '#9a6be0', name: 'BOREALE', rough: 0.34 }, boots: { main: '#10182e', trim: '#3fd6a0', accent: '#9a6be0', sole: '#e9f4f0' },
  },
  colibri: {
    cut: 1.25, skin: '#a9724c', eyes: '#22140c', body: 0, hair: { style: 'fade', col: '#0d0a09', len: 0.015 }, beard: { must: 0.45, chin: 0, jaw: 0, dens: 0.5, len: 0.002 },
    gloves: { main: '#0fa37a', palm: '#0a6f54', thumb: '#e0348a', strap: '#e0348a', trim: '#12b5c8', stitch: '#f4f0e2', rough: 0.26 },
    shorts: { art: 'feathers', main: '#0b5f50', side: '#0fa37a', trim: '#12b5c8', alt: '#e0348a', band: '#e0348a', text: '#f4f0e2', name: 'COLIBRÌ', rough: 0.3 }, boots: { main: '#f4f0e2', trim: '#0fa37a', accent: '#e0348a', sole: '#0fa37a' },
  },
  abuelo: {
    cut: 0.6, skin: '#b3825f', eyes: '#3a2414', body: 0.5, brow: 1, hair: { style: 'monk', col: '#8d8780', grey: '#d5d0c8', len: 0.008, root: 0.5 }, beard: { must: 1, chin: 0.15, jaw: 0.15, dens: 1, len: 0.009, col: '#c2bcb2' }, browCol: '#7d766e',
    gloves: { main: '#7a4a26', palm: '#5c361b', strap: '#efe3c8', trim: '#efe3c8', stitch: '#efe3c8', rough: 0.62 },
    shorts: { art: 'serape', main: '#f0e2c4', side: '#b8371f', trim: '#1f6f6a', alt: '#e9b02c', band: '#b8371f', text: '#f0e2c4', name: 'EL ABUELO', rough: 0.55 }, boots: { main: '#5c361b', trim: '#efe3c8', accent: '#b8371f', sole: '#c9a36a' },
  },
  replay: {
    cut: 1.2, skin: '#7a4e36', eyes: '#2a180e', body: 0, hair: { style: 'fade', col: '#0c0908', len: 0.013 }, beard: { must: 0.6, chin: 0.85, jaw: 0.2, dens: 0.8, len: 0.003 },
    gloves: { main: '#c9ccd2', palm: '#17171a', thumb: '#17171a', strap: '#e0312b', trim: '#17171a', stitch: '#17171a', metal: 0.7, rough: 0.26 },
    shorts: { art: 'film', main: '#e0312b', side: '#f2f0ea', trim: '#c9ccd2', band: '#17171a', text: '#f2f0ea', bandLine: '#e0312b', name: 'REPLAY', back: 'TAKE 2' }, boots: { main: '#17171a', trim: '#f2f0ea', accent: '#e0312b', sole: '#f2f0ea' },
  },
  rodeo: {
    cut: 0.85, skin: '#d1a07f', eyes: '#5b7186', body: 0.55, hair: { style: 'crop', col: '#7b5a38', len: 0.015, root: 0.75 }, beard: { must: 1, chin: 0.55, jaw: 0.15, dens: 1, len: 0.008, col: '#7b5a38' }, browCol: '#69492b',
    gloves: { main: '#b5793e', palm: '#7d4f24', strap: '#f3ead6', trim: '#4a2c14', stitch: '#f3ead6', rough: 0.6 },
    shorts: { art: 'fringe', main: '#33507a', side: '#b5793e', trim: '#f3ead6', band: '#4a2c14', text: '#f3ead6', bandLine: '#b5793e', name: 'RODEO', rough: 0.55 }, boots: { main: '#7d4f24', trim: '#f3ead6', accent: '#b5793e', sole: '#4a2c14' },
  },
  jackpot: {
    cut: 0.95, skin: '#d9b199', eyes: '#4d6b58', body: 0.2, hair: { style: 'slick', col: '#8f8982', grey: '#d6d2ca', len: 0.017 }, beard: shave, browCol: '#3a302a',
    gloves: { main: '#0f6b45', palm: '#0a4a30', strap: '#d8aa3a', trim: '#d8aa3a', stitch: '#d8aa3a', rough: 0.5 },
    shorts: { art: 'suits', main: '#111316', side: '#0f6b45', trim: '#f2efe6', alt: '#d2323a', band: '#d8aa3a', text: '#111316', bandLine: '#111316', name: 'JACKPOT', back: '7 7 7', rough: 0.36 }, boots: { main: '#111316', trim: '#d8aa3a', accent: '#d2323a', lace: '#d8aa3a' },
  },
  bosforo: {
    cut: 1.0, skin: '#c69674', eyes: '#5a4a2c', body: 0.5, hair: { style: 'crop', col: '#15100d', len: 0.015, root: 0.8 }, beard: { must: 1, chin: 1, jaw: 0.9, dens: 0.9, len: 0.006 },
    gloves: { main: '#127a8a', palm: '#0b525d', thumb: '#f1ece0', strap: '#f1ece0', trim: '#c8283a', stitch: '#f1ece0' },
    shorts: { art: 'bridge', main: '#f1ece0', side: '#127a8a', trim: '#c8283a', band: '#127a8a', text: '#f1ece0', name: 'BOSFORO' }, boots: { main: '#f1ece0', trim: '#127a8a', accent: '#c8283a', sole: '#127a8a' },
  },
  incenso: {
    cut: 1.1, skin: '#a87650', eyes: '#2f1d12', body: 0.3, hair: { style: 'bald', col: '#100c0a', len: 0, root: 0.2 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.011 },
    gloves: { main: '#efe6d2', palm: '#6d1f2a', strap: '#6d1f2a', trim: '#c9a24a', stitch: '#c9a24a', rough: 0.34 },
    shorts: { art: 'smoke', main: '#5a1a26', side: '#efe6d2', trim: '#c9a24a', band: '#efe6d2', text: '#5a1a26', bandLine: '#c9a24a', name: 'INCENSO', rough: 0.4 }, boots: { main: '#efe6d2', trim: '#6d1f2a', accent: '#c9a24a', lace: '#6d1f2a' },
  },
  neon: {
    cut: 1.25, skin: '#e0b796', eyes: '#1f1410', body: 0, hair: { style: 'crop', col: '#2fd0f0', len: 0.024, root: 0.3 }, beard: shave, browCol: '#1b1512',
    gloves: { main: '#ff2fa0', palm: '#0d0c14', thumb: '#19e3ff', strap: '#19e3ff', trim: '#0d0c14', stitch: '#19e3ff', rough: 0.24 },
    shorts: { art: 'signs', main: '#0d0c14', side: '#ff2fa0', trim: '#19e3ff', alt: '#f7ff3c', band: '#0d0c14', text: '#19e3ff', bandLine: '#ff2fa0', name: 'NEON', rough: 0.3 }, boots: { main: '#0d0c14', trim: '#ff2fa0', accent: '#19e3ff', lace: '#19e3ff', sole: '#ff2fa0' },
  },
  monsone: {
    cut: 1.05, skin: '#8f5f40', eyes: '#2a180e', body: 0.4, hair: { style: 'slick', col: '#0c0a0a', len: 0.018 }, beard: { must: 1, chin: 0.35, jaw: 0.25, dens: 0.9, len: 0.004 },
    gloves: { main: '#3c4f66', palm: '#263445', strap: '#f2a11c', trim: '#f2a11c', stitch: '#dfe8f0' },
    shorts: { art: 'rain', main: '#2c3b52', side: '#8fb0cf', trim: '#f2a11c', alt: '#e8501e', band: '#f2a11c', text: '#2c3b52', bandLine: '#2c3b52', name: 'MONSONE' }, boots: { main: '#2c3b52', trim: '#f2a11c', accent: '#8fb0cf', sole: '#f2a11c' },
  },
  steppa: {
    cut: 1.1, skin: '#d2a27c', eyes: '#2b1a10', body: 0.1, hair: { style: 'buzz', col: '#0f0c0b', len: 0.005 }, beard: { must: 0.5, chin: 0.6, jaw: 0.2, dens: 0.6, len: 0.003 },
    gloves: { main: '#2a9fd0', palm: '#1b6f93', thumb: '#f0c23a', strap: '#f0c23a', trim: '#f7f2e2', stitch: '#f7f2e2' },
    shorts: { art: 'horns', main: '#2a9fd0', side: '#f0c23a', trim: '#1b5f80', band: '#f0c23a', text: '#1b5f80', bandLine: '#1b5f80', name: 'STEPPA' }, boots: { main: '#f7f2e2', trim: '#2a9fd0', accent: '#f0c23a', sole: '#2a9fd0' },
  },
  giada: {
    cut: 1.2, skin: '#dcb490', eyes: '#22150f', body: 0, hair: { style: 'fade', col: '#0b0a0c', len: 0.016 }, beard: shave,
    gloves: { main: '#3fa37f', palm: '#2a7359', strap: '#e9efe6', trim: '#7a1f24', stitch: '#e9efe6', rough: 0.2 },
    shorts: { art: 'carving', main: '#e9efe6', side: '#3fa37f', trim: '#1f5f48', band: '#7a1f24', text: '#e9efe6', name: 'GIADA', rough: 0.3 }, boots: { main: '#e9efe6', trim: '#3fa37f', accent: '#7a1f24', sole: '#3fa37f' },
  },
  altopiano: {
    cut: 1.3, skin: '#4f3224', eyes: '#1c100a', body: 0, hair: { style: 'buzz', col: '#0a0707', len: 0.003 }, beard: { must: 0.3, chin: 0.5, jaw: 0, dens: 0.5, len: 0.002 },
    gloves: { main: '#b5402a', palm: '#7d2a1b', thumb: '#f0e6d2', strap: '#f0e6d2', trim: '#1c5b3a', stitch: '#f0e6d2' },
    shorts: { art: 'contour', main: '#f0e6d2', side: '#b5402a', trim: '#1c5b3a', band: '#1c5b3a', text: '#f0e6d2', name: 'ALTOPIANO', back: '2400 M' }, boots: { main: '#f0e6d2', trim: '#b5402a', accent: '#1c5b3a', sole: '#b5402a' },
  },
  scogliera: {
    cut: 0.6, skin: '#a87552', eyes: '#2a1a10', body: 0.1, brow: 0.9, hair: { style: 'curly', col: '#0f0b0a', len: 0.024 }, beard: { must: 0.7, chin: 0.9, jaw: 0.6, dens: 0.8, len: 0.006 },
    gloves: { main: '#0f4f5c', palm: '#0a363f', strap: '#eef4f2', trim: '#eef4f2', stitch: '#eef4f2', rough: 0.4 },
    shorts: { art: 'surf', main: '#16788a', side: '#15262b', trim: '#eef4f2', band: '#15262b', text: '#eef4f2', bandLine: '#16788a', name: 'SCOGLIERA' }, boots: { main: '#15262b', trim: '#eef4f2', accent: '#16788a' },
  },
  respiro: {
    cut: 1.25, skin: '#b98a63', eyes: '#24160e', body: 0, hair: { style: 'buzz', col: '#0c0a0a', len: 0.002 }, beard: shave,
    gloves: { main: '#f3efe8', palm: '#103a5e', strap: '#103a5e', trim: '#d9b24a', stitch: '#d9b24a', metal: 0.15, rough: 0.18 },
    shorts: { art: 'bubbles', main: '#103a5e', side: '#2a86bf', trim: '#f3efe8', alt: '#c9d4dc', band: '#d9b24a', text: '#103a5e', bandLine: '#103a5e', name: 'RESPIRO', rough: 0.3 }, boots: { main: '#f3efe8', trim: '#103a5e', accent: '#d9b24a', lace: '#103a5e' },
  },
  orologiaio: {
    cut: 1.0, skin: '#d4a888', eyes: '#4b3a2a', body: 0.5, hair: { style: 'slick', col: '#3a322d', grey: '#b5aea5', len: 0.018 }, beard: { must: 1, chin: 1, jaw: 0.25, dens: 1, len: 0.008, col: '#4a413a' }, browCol: '#2a221e',
    gloves: { main: '#b88a2e', palm: '#15161a', strap: '#15161a', trim: '#efe7d2', stitch: '#15161a', metal: 0.5, rough: 0.3 },
    shorts: { art: 'gears', main: '#15161a', side: '#b88a2e', trim: '#efe7d2', band: '#b88a2e', text: '#15161a', bandLine: '#15161a', name: 'OROLOGIAIO', back: 'TIC TAC', rough: 0.36 }, boots: { main: '#15161a', trim: '#b88a2e', accent: '#efe7d2', lace: '#b88a2e' },
  },
  diamante: {
    cut: 1.3, skin: '#5b3a29', eyes: '#1f120b', body: 0, hair: { style: 'fade', col: '#e6ebee', len: 0.011, root: 0.45 }, beard: { must: 0.8, chin: 1, jaw: 0.8, dens: 0.9, len: 0.004, col: '#0a0707' }, browCol: '#0a0707',
    gloves: { main: '#eaf2f6', palm: '#0f1114', strap: '#0f1114', trim: '#8fd3e8', stitch: '#8fd3e8', metal: 0.3, rough: 0.16 },
    shorts: { art: 'facets', main: '#0f1114', side: '#8fd3e8', trim: '#ffffff', band: '#eaf2f6', text: '#0f1114', bandLine: '#8fd3e8', name: 'DIAMANTE', rough: 0.26 }, boots: { main: '#eaf2f6', trim: '#0f1114', accent: '#8fd3e8', sole: '#0f1114' },
  },
  // He never says a word, and nothing he wears does.
  silenzio: {
    cut: 1.1, skin: '#c9a184', eyes: '#3b3026', body: 0.15, hair: { style: 'buzz', col: '#191513', len: 0.002 }, beard: shave,
    gloves: { main: '#111113', palm: '#111113', strap: '#111113', trim: '#111113', stitch: '#2a2a2e', rough: 0.7 },
    shorts: { art: 'plain', main: '#111113', side: '#111113', trim: '#2a2a2e', band: '#111113', text: '#111113', bandLine: '#2a2a2e', name: ' ', rough: 0.6 }, boots: { main: '#111113', trim: '#2a2a2e', accent: '#2a2a2e', lace: '#2a2a2e', sole: '#111113' },
  },
  baobab: {
    cut: 0.9, skin: '#3d271d', eyes: '#1a0f0a', body: 0, brow: 0.9, hair: { style: 'curly', col: '#0a0707', len: 0.010 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.012 },
    gloves: { main: '#5a3a22', palm: '#3c2616', strap: '#c9a13b', trim: '#4f8a2e', stitch: '#c9a13b', rough: 0.6 },
    shorts: { art: 'roots', main: '#e8d9b5', side: '#5a3a22', trim: '#4f8a2e', band: '#c9a13b', text: '#3c2616', bandLine: '#3c2616', name: 'BAOBAB', rough: 0.45 }, boots: { main: '#3c2616', trim: '#c9a13b', accent: '#4f8a2e', sole: '#c9a13b' },
  },
  // ---- ten more rivals ----
  marionetta: {
    cut: 1.2, skin: '#e7c6b4', eyes: '#6c8a78', body: 0.05, freckle: 0.6, hair: { style: 'curly', col: '#6b4526', len: 0.026 }, beard: shave, browCol: '#54361e',
    gloves: { main: '#e3c79a', palm: '#b38850', strap: '#6e1628', trim: '#d9b24a', stitch: '#6e1628', rough: 0.55 },
    shorts: { art: 'strings', main: '#6e1628', side: '#e3c79a', trim: '#d9b24a', band: '#d9b24a', text: '#4a0e1a', bandLine: '#4a0e1a', name: 'MARIONETTA', rough: 0.5 }, boots: { main: '#e3c79a', trim: '#6e1628', accent: '#d9b24a', sole: '#b38850' },
  },
  talpa: {
    cut: 0.95, skin: '#a26d48', eyes: '#24150c', body: 0.15, brow: 0.8, hair: { style: 'crop', col: '#120e0c', len: 0.012, root: 0.85 }, beard: { must: 0.8, chin: 0.3, jaw: 0.1, dens: 0.6, len: 0.004 },
    gloves: { main: '#c4d428', palm: '#2f2a24', thumb: '#2f2a24', strap: '#d9dde0', trim: '#2f2a24', stitch: '#2f2a24', rough: 0.55 },
    shorts: { art: 'tunnel', main: '#5b4231', side: '#c4d428', trim: '#d9dde0', alt: '#8a684a', band: '#2f2a24', text: '#c4d428', bandLine: '#d9dde0', name: 'TALPA', rough: 0.6 }, boots: { main: '#2f2a24', trim: '#c4d428', accent: '#d9dde0', sole: '#8a684a' },
  },
  ancora: {
    cut: 0.55, skin: '#7b4f37', eyes: '#22130b', body: 0.45, brow: 0.9, hair: { style: 'bald', col: '#14100e', len: 0, root: 0.25 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.013, col: '#3a3330' },
    gloves: { main: '#a8622e', palm: '#6d3d1b', strap: '#e6ebec', trim: '#12303f', stitch: '#e6ebec', metal: 0.45, rough: 0.34 },
    shorts: { art: 'anchors', main: '#1b4a5e', side: '#e6ebec', trim: '#c79a55', band: '#a8622e', text: '#f4e6cf', bandLine: '#12303f', name: 'ANCORA', rough: 0.5 }, boots: { main: '#12303f', trim: '#c79a55', accent: '#a8622e', sole: '#a8622e' },
  },
  murale: {
    cut: 1.1, skin: '#8c5c40', eyes: '#3c2a18', body: 0.2, hair: { style: 'curly', col: '#1a120e', len: 0.038 }, beard: { must: 0, chin: 0, jaw: 0.25, dens: 0.6, len: 0.003 },
    gloves: { main: '#f2563a', palm: '#1d9fb0', thumb: '#ffc42e', strap: '#24252c', trim: '#1d9fb0', stitch: '#fbf7ee', rough: 0.42 },
    shorts: { art: 'spray', main: '#f7f3ea', side: '#1d9fb0', trim: '#f2563a', alt: '#ffc42e', band: '#24252c', text: '#ffc42e', bandLine: '#f2563a', name: 'MURALE' }, boots: { main: '#24252c', trim: '#f7f3ea', accent: '#ffc42e', lace: '#1d9fb0', sole: '#f2563a' },
  },
  spazzaneve: {
    cut: 0.8, skin: '#e4bda8', eyes: '#7d97a5', body: 0.55, hair: { style: 'crop', col: '#b98f55', len: 0.013, root: 0.75 }, beard: { must: 1, chin: 1, jaw: 1, dens: 1, len: 0.014, col: '#b0793f' }, browCol: '#99703c',
    gloves: { main: '#ee7a16', palm: '#262b33', thumb: '#262b33', strap: '#eef3f6', trim: '#262b33', stitch: '#eef3f6', rough: 0.5 },
    shorts: { art: 'plough', main: '#eef3f6', side: '#ee7a16', trim: '#262b33', band: '#ee7a16', text: '#262b33', bandLine: '#262b33', name: 'SPAZZANEVE', rough: 0.45 }, boots: { main: '#262b33', trim: '#ee7a16', accent: '#eef3f6', sole: '#ee7a16' },
  },
  gambetto: {
    cut: 1.1, skin: '#cfa483', eyes: '#3b2817', body: 0.85, brow: 1, hair: { style: 'curly', col: '#22170f', len: 0.031 }, beard: { must: 0, chin: 1, jaw: 0, dens: 1, len: 0.010 },
    gloves: { main: '#f0e6d0', palm: '#3b2a1e', strap: '#3b2a1e', trim: '#8a2432', stitch: '#8a2432', rough: 0.32 },
    shorts: { art: 'chess', main: '#8a2432', side: '#f0e6d0', trim: '#3b2a1e', band: '#3b2a1e', text: '#f0e6d0', bandLine: '#c39a55', name: 'GAMBETTO', rough: 0.4 }, boots: { main: '#3b2a1e', trim: '#f0e6d0', accent: '#8a2432', sole: '#f0e6d0' },
  },
  nodo: {
    cut: 1.15, skin: '#c6946f', eyes: '#2a190e', body: 0.1, hair: { style: 'crop', col: '#0f0c0b', len: 0.030, root: 0.9 }, beard: { must: 0.4, chin: 0.1, jaw: 0, dens: 0.3, len: 0.001 },
    gloves: { main: '#153a66', palm: '#0f294a', thumb: '#a11f33', strap: '#e9c88a', trim: '#a11f33', stitch: '#e9c88a' },
    shorts: { art: 'carpet', main: '#a11f33', side: '#153a66', trim: '#e9c88a', alt: '#2c8274', band: '#153a66', text: '#e9c88a', bandLine: '#a11f33', name: 'NODO', rough: 0.55 }, boots: { main: '#e9c88a', trim: '#a11f33', accent: '#153a66', sole: '#2c8274' },
  },
  arciere: {
    cut: 1.15, skin: '#c88f68', eyes: '#1f120b', body: 0, hair: { style: 'slick', col: '#0c0a0b', len: 0.026 }, beard: { must: 0.45, chin: 0.45, jaw: 0, dens: 0.5, len: 0.006 },
    gloves: { main: '#235a48', palm: '#8a5a2c', strap: '#e0a83e', trim: '#b8362a', stitch: '#e0a83e', rough: 0.48 },
    shorts: { art: 'arrows', main: '#f5ecd8', side: '#235a48', trim: '#b8362a', alt: '#e0a83e', band: '#235a48', text: '#f5ecd8', bandLine: '#e0a83e', name: 'ARCIERE' }, boots: { main: '#8a5a2c', trim: '#e0a83e', accent: '#235a48', sole: '#5b3a1b' },
  },
  sarto: {
    cut: 1.1, skin: '#46302a', eyes: '#1d110c', body: 0.05, hair: { style: 'buzz', col: '#2a2624', grey: '#a19b93', len: 0.003 }, beard: { must: 0.95, chin: 0.95, jaw: 0.1, dens: 0.95, len: 0.005, col: '#6f6963' }, browCol: '#241c18',
    gloves: { main: '#3f51b8', palm: '#2b3780', strap: '#f3d648', trim: '#f6f2e8', stitch: '#f6f2e8', rough: 0.38 },
    shorts: { art: 'tape', main: '#3c3f49', side: '#f3d648', trim: '#f6f2e8', alt: '#3f51b8', band: '#3f51b8', text: '#f6f2e8', bandLine: '#f3d648', name: 'SARTO', rough: 0.55 }, boots: { main: '#3c3f49', trim: '#f3d648', accent: '#3f51b8', lace: '#f3d648', sole: '#f6f2e8' },
  },
  domino: {
    cut: 1.15, skin: '#a06e4c', eyes: '#2e1c10', body: 0.35, hair: { style: 'fade', col: '#dcbf86', len: 0.013 }, beard: { must: 0.9, chin: 0.8, jaw: 0.15, dens: 0.85, len: 0.004, col: '#150f0c' }, browCol: '#150f0c',
    gloves: { main: '#f4f1e6', palm: '#17181c', thumb: '#17181c', strap: '#d42a3a', trim: '#17181c', stitch: '#17181c', rough: 0.24 },
    shorts: { art: 'tiles', main: '#17181c', side: '#f4f1e6', trim: '#d42a3a', band: '#d42a3a', text: '#f4f1e6', bandLine: '#17181c', name: 'DOMINO', rough: 0.34 }, boots: { main: '#17181c', trim: '#f4f1e6', accent: '#d42a3a', sole: '#d42a3a' },
  },
  // ---- the four legends ----
  campana: {
    cut: 0.7, skin: '#bd8c6a', eyes: '#5e6b4a', body: 0.8, brow: 1, hair: { style: 'bald', col: '#5a524b', len: 0 }, beard: { must: 1, chin: 0, jaw: 0, dens: 1, len: 0.016, col: '#3a302a' }, browCol: '#241c18',
    gloves: { main: '#a9712c', palm: '#5e3c14', strap: '#9ed0ea', trim: '#2a1c14', stitch: '#f1e3c4', metal: 0.62, rough: 0.3 },
    shorts: { art: 'bells', main: '#9ed0ea', side: '#a9712c', trim: '#2a1c14', band: '#2a1c14', text: '#d9a455', bandLine: '#a9712c', name: 'CAMPANA', rough: 0.4 }, boots: { main: '#2a1c14', trim: '#a9712c', accent: '#9ed0ea', sole: '#a9712c' },
  },
  baleniere: {
    cut: 0.6, skin: '#bd8763', eyes: '#1e120b', body: 0.05, brow: 0.8, hair: { style: 'crop', col: '#26211f', grey: '#8d8882', len: 0.020, root: 0.9 }, beard: { must: 0.55, chin: 0.65, jaw: 0.1, dens: 0.55, len: 0.005, col: '#37312e' },
    gloves: { main: '#b8302a', palm: '#0e2a3c', strap: '#e4edf1', trim: '#0e2a3c', stitch: '#e4edf1', rough: 0.55 },
    shorts: { art: 'whale', main: '#0e2a3c', side: '#5f8ea6', trim: '#e4edf1', alt: '#b8302a', band: '#e4edf1', text: '#0e2a3c', bandLine: '#b8302a', name: 'BALENIERE', rough: 0.5 }, boots: { main: '#e4edf1', trim: '#0e2a3c', accent: '#b8302a', sole: '#0e2a3c' },
  },
  aquilone: {
    cut: 1.3, skin: '#7a4d33', eyes: '#24140b', body: 0.3, brow: 0.7, hair: { style: 'curly', col: '#26211f', grey: '#9a948d', len: 0.022 }, beard: { must: 1, chin: 0.15, jaw: 0.1, dens: 0.85, len: 0.006, col: '#2e2825' }, browCol: '#1d1613',
    gloves: { main: '#f29a1c', palm: '#c9256a', thumb: '#c9256a', strap: '#fdf1d6', trim: '#159c94', stitch: '#fdf1d6', rough: 0.36 },
    shorts: { art: 'kites', main: '#fdf1d6', side: '#c9256a', trim: '#f29a1c', alt: '#159c94', band: '#c9256a', text: '#fdf1d6', bandLine: '#f29a1c', name: 'AQUILONE', rough: 0.32 }, boots: { main: '#fdf1d6', trim: '#c9256a', accent: '#159c94', lace: '#f29a1c', sole: '#159c94' },
  },
  // All the colours of an old photograph, that is to say none.
  ritratto: {
    cut: 0.95, skin: '#cfa38c', eyes: '#6d818a', body: 0.3, hair: { style: 'slick', col: '#aaa49b', grey: '#e6e2da', len: 0.021 }, beard: { must: 0.7, chin: 0, jaw: 0, dens: 0.95, len: 0.003, col: '#c2bcb2' }, browCol: '#6d665e',
    gloves: { main: '#3d362f', palm: '#26211c', strap: '#e9e1d0', trim: '#8f8575', stitch: '#e9e1d0', rough: 0.44 },
    shorts: { art: 'frames', main: '#e9e1d0', side: '#3d362f', trim: '#8f8575', alt: '#c3b8a4', band: '#26211c', text: '#e9e1d0', bandLine: '#8f8575', name: 'IL RITRATTO', rough: 0.42 }, boots: { main: '#26211c', trim: '#e9e1d0', accent: '#8f8575', sole: '#8f8575' },
  },
};

// Ada Bellandi, the coach. Tracksuit of the gym, white hair, focus mitts on.
export const ADA = {
  skin: '#cfa28a', eyes: '#4b5a50', hair: { style: 'crop', col: '#cfc9bf', len: 0.013, root: 0.8, dense: 1.15 }, beard: shave, browCol: '#8d857b', brow: 0.8, mitts: true,
  clothes: { top: '#1c2b2a', bottom: '#1c2b2a', stripe: '#e9dfc8', collar: '#b5141f' },
  gloves: { main: '#23201d', palm: '#b5141f', strap: '#e9dfc8', trim: '#23201d' },
  shorts: { art: 'plain', main: '#16211f', side: '#16211f', trim: '#e9dfc8', band: '#b5141f', text: '#e9dfc8', name: 'ADA' }, boots: { main: '#1a1716', trim: '#e9dfc8', accent: '#b5141f' },
};

export const PLAYER_GEAR = {
  gloves: { main: '#b5141f', palm: '#8f0f18', strap: '#f3eee2', trim: '#f3eee2' },
  shorts: { art: 'stripe', main: '#b5141f', side: '#f3eee2', trim: '#141417', hem: '#f3eee2', band: '#141417', text: '#f3eee2', name: 'OATH' },
  boots: { main: '#141417', trim: '#b5141f', accent: '#f3eee2' },
};

/** What each head has of its own, in millimetres (see PUSH in mesh.js): brow, bridge of the nose, its wings, cheekbones, jaw, chin, ears, a nose that was broken. Invented faces: none is the face of somebody.
 *  The player's own looks and whoever is made in the game have none, so nobody's saved boxer changes. */
const FACES = {
  bullone: [1, -1, 3, -1, 1.5, -1, 2.5, 2.5], metronomo: [-1, 2, -1, 1.5, -2, 1, 0, 0], gru: [2.5, 1, 1, 0, 3, 2, -1, 1.5], volpe: [-1.5, 2.5, -2, 2.5, -3, 1.5, 1, 0], tamburo: [1, -1, 1.5, 2, 1, -1, 0, 0],
  cemento: [3.5, -1.5, 2.5, 0, 3.5, 2.5, 2, -2.5], specchio: [-1, 2.5, -1.5, 2, 0, 0, -1, 0], fulmine: [0, 1, -1, 2.5, -2.5, 2, 1.5, 0], santoro: [2, 3, 0.5, 1, 1.5, 2.5, 0, 1.5], mistral: [0, 2.5, 0, -1, -1, 1, 1, -1.5],
  notaio: [-1, 3.5, -1.5, -1.5, -3, -1, 2, 0], fegato: [1.5, -1, 2.5, 1, 2.5, -1.5, 1, 2], vulcano: [3, 0, 1, 1.5, 2, 1, 0, -2], catena: [2, -1, 2, 0.5, 3, 1, -1, 1.5], grattacielo: [-1, 1, 0, 2.5, -3, 2.5, 0, 0],
  miraggio: [1, 3, -1, 2, -1, -1, 0, 1], falco: [2, 4, -1, 1, 0, 1.5, -1, 0], vespa: [-2, -1, -1, 3, -2, -1, 2, 0], origami: [-1.5, 0, -1.5, 1, -1, 0, 0, 0], bolero: [0.5, 1, 0, 3, 0.5, 2.5, -1, 0],
  eclissi: [2.5, -1, 1, 2.5, 1, 1, -1, 0], nessuno: [1, 1.5, 1, -1, 1, 0, 0.5, 2], sampietrino: [3, -1, 2.5, -1, 3.5, 1, 2.5, 2.5], scirocco: [1, 2.5, -0.5, 2, -1, 1, 1, -1], gondola: [-1, 3.5, 0, -1, 0.5, -1.5, 1.5, 1.5],
  nebbia: [0, 1, -1, -1.5, -1, -1, 0, 0], trifoglio: [1, -1, 1.5, 1, 2, 1, 3, -2], duende: [1, 3, -1, 1.5, -2, 2, 0, 0], carbone: [3.5, 0, 2, 0, 3.5, 2, 1, 2], boreale: [1.5, 2, -1.5, 2, 2.5, 3, -1, 0],
  colibri: [-2, -1, 0.5, 2.5, -3, -1.5, 2, 0], abuelo: [2, 2.5, 3, -1, -1, 1.5, 3.5, 2], replay: [0, 0, 0.5, 1, -0.5, 2, 0, -1.5], rodeo: [2, 1, 0, 0.5, 2.5, 3, 1.5, 2], jackpot: [-1, 2, -1, 1, 0, 2.5, -1, 0],
  bosforo: [2.5, 3.5, 1, 1, 1, 0, 0, 1], incenso: [0.5, 1, 0.5, -0.5, -1.5, 0, 1, 0], neon: [-2, 0, -2, 2, -2, -1, 1.5, 0], monsone: [1, 1.5, 1, 2, 0.5, -1, 1, 1], steppa: [-1, -2, 1.5, 3.5, 2.5, 0, 0, 1.5],
  giada: [-1.5, -1, -0.5, 2, 0, 1, 0, 0], altopiano: [0, 1, -1, 3, -2.5, 1, 1, 0], scogliera: [2, -1.5, 3, 1.5, 3, -1, 0, 2], respiro: [-1, -1, 0, 1.5, -1, -0.5, -1, 0], orologiaio: [1, 3, -1, -1, -1.5, 0.5, 1, -1.5],
  diamante: [1, 0, 0.5, 3.5, 1, 2, -1, 0], silenzio: [0, 2, -1, 0, 1.5, -1, -1.5, 0], baobab: [3, -1, 2, 1, 3, 1.5, 0, 0], marionetta: [-2, 2, -1.5, 3, -3, 2.5, 3, 0], talpa: [2, 0, 2.5, -1.5, -0.5, -2, 2, 1],
  ancora: [3, -0.5, 2, 0.5, 3.5, 2, 1, -2.5], murale: [0, 0.5, 1, 2.5, 0, 1.5, 1, 0], spazzaneve: [2.5, 1, 2, 0, 3, 2, 0.5, 1.5], gambetto: [-0.5, 3, -1, 0.5, -2, -1, 2, 0], nodo: [0.5, 1.5, 0, 1.5, -1, 1, 0, 2.5],
  arciere: [-1, -0.5, -1, 2.5, -1.5, -1, 0, 0], sarto: [1.5, 1, 0.5, 2, -1.5, 1.5, 1, 1], domino: [-1, 0.5, 1, 2.5, 1, 2, 0.5, 0], campana: [1.5, 2.5, 2, 0.5, 2, -1, 2, -1.5], baleniere: [2, 1, 2.5, 0.5, 2.5, 0, 1, 2],
  aquilone: [-1, -0.5, 0.5, 2, -2.5, 0.5, 2.5, 0], ritratto: [0.5, 3, -0.5, 1.5, -1, 1.5, 0, 1],
};
/** Where the hair begins (see LINES in skin.js). */
const LINES = { high: 'gru nessuno nebbia boreale jackpot spazzaneve sarto ritratto', peak: 'volpe vulcano miraggio scirocco duende bosforo silenzio marionetta nodo', deep: 'santoro notaio falco gondola rodeo orologiaio gambetto', round: 'mistral catena grattacielo bolero trifoglio colibri replay steppa altopiano respiro diamante baobab murale domino aquilone', low: 'fegato sampietrino carbone monsone giada scogliera talpa arciere baleniere' };
for (const id in FACES) if (LOOKS[id]) LOOKS[id].face = FACES[id];
for (const line in LINES) for (const id of LINES[line].split(' ')) if (LOOKS[id]) LOOKS[id].hair = { ...LOOKS[id].hair, line };
