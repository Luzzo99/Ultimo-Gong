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
  shorts: { art: 'stripe', main: '#b5141f', side: '#f3eee2', trim: '#141417', hem: '#f3eee2', band: '#141417', text: '#f3eee2', name: 'ULTIMO GONG' },
  boots: { main: '#141417', trim: '#b5141f', accent: '#f3eee2' },
};
