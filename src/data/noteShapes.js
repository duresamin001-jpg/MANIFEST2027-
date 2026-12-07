export const MAX_NOTE_CHARS = 280;

export const SECTION_SHAPES = {
  message: [
    { id: 'classic', label: 'Classic paper' },
    { id: 'heart', label: 'Heart' },
    { id: 'circle', label: 'Circle' },
    { id: 'star', label: 'Star' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'tag', label: 'Tag' },
  ],
  word: [
    { id: 'ribbon', label: 'Ribbon banner' },
    { id: 'star', label: 'Star' },
    { id: 'badge', label: 'Round badge' },
    { id: 'arch', label: 'Arch' },
    { id: 'tag', label: 'Tag' },
  ],
  revival: [
    { id: 'cloud', label: 'Cloud' },
    { id: 'sun', label: 'Sun' },
    { id: 'lantern', label: 'Lantern' },
    { id: 'rising-star', label: 'Rising star' },
    { id: 'classic', label: 'Classic paper' },
  ],
  dua: [
    { id: 'crescent', label: 'Crescent moon' },
    { id: 'arch-window', label: 'Arch window' },
    { id: 'lotus', label: 'Lotus petal' },
    { id: 'lantern', label: 'Lantern' },
    { id: 'classic', label: 'Classic paper' },
  ],
  future: [
    { id: 'envelope', label: 'Sealed envelope' },
    { id: 'scroll', label: 'Rolled scroll' },
    { id: 'postcard', label: 'Postcard' },
    { id: 'bottle', label: 'Bottle note' },
    { id: 'classic', label: 'Classic paper' },
  ],
};

export function getDefaultShapeForMode(mode) {
  return SECTION_SHAPES[mode]?.[0]?.id || 'classic';
}

export function getShapeLabel(shapeId) {
  for (const list of Object.values(SECTION_SHAPES)) {
    const found = list.find((s) => s.id === shapeId);
    if (found) return found.label;
  }
  return 'Classic paper';
}

// Automatically steps down font size for longer text so all text stays inside every shape
export function getAdaptiveTextMetrics(text = '', shape = 'classic') {
  const len = String(text || '').length;
  const tightShape = [
    'heart',
    'star',
    'rising-star',
    'sun',
    'lotus',
    'circle',
    'badge',
    'crescent',
    'bottle',
    'cloud',
  ].includes(shape);

  if (len > 210) {
    return { fontSize: tightShape ? '0.56rem' : '0.64rem', lineHeight: 1.28 };
  }
  if (len > 140) {
    return { fontSize: tightShape ? '0.62rem' : '0.7rem', lineHeight: 1.32 };
  }
  if (len > 80) {
    return { fontSize: tightShape ? '0.7rem' : '0.78rem', lineHeight: 1.38 };
  }
  return { fontSize: tightShape ? '0.78rem' : '0.84rem', lineHeight: 1.44 };
}
