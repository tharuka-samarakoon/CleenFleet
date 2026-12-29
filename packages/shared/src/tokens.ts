/** Colours from the CleenFleet Figma files, light and dark. */
export const light = {
  bg: '#e6f4ea', card: '#ffffff', ink: '#0f172a', muted: '#475569', line: '#cbe5d4', brand: '#14532d', onBrand: '#ffffff', accent: '#14532d', soft: '#d7efe0', quiet: '#f1f7f3', go: '#16a34a', act: '#15803d', onAct: '#ffffff', faint: '#64748b', dash: '#cbd5e1', mint: '#a7d3b8',
  green: '#15803d', greenBg: '#dcfce7', amber: '#b45309', amberBg: '#fef3c7', red: '#dc2626', redBg: '#fee2e2', blue: '#1d4ed8', blueBg: '#dbeafe', grey: '#475569', greyBg: '#f1f5f9',
}
export type Colors = typeof light
export const dark: Colors = {
  bg: '#071a11', card: '#0d261a', ink: '#f8fafc', muted: '#a3b3c4', line: '#1f4d37', brand: '#22c55e', onBrand: '#052012', accent: '#4ade80', soft: '#143525', quiet: '#10301f', go: '#22c55e', act: '#22c55e', onAct: '#052012', faint: '#94a3b8', dash: '#2c5a44', mint: '#2f6b4c',
  green: '#86efac', greenBg: '#14532d', amber: '#fcd34d', amberBg: '#4a3208', red: '#fca5a5', redBg: '#4c1717', blue: '#93c5fd', blueBg: '#172f5e', grey: '#cbd5e1', greyBg: '#1c3529',
}
/** For reading in bright sun: black on white, dark lines. */
export const sunlight: Colors = { ...light, bg: '#ffffff', muted: '#1e293b', faint: '#334155', line: '#0f172a', soft: '#e2f5e9', mint: '#0f172a' }
export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'grey'
export const wasteTone = { wet: 'green', recycle: 'blue', general: 'grey' } as const
export const wasteDot = { wet: '#16a34a', recycle: '#2563eb', general: '#64748b' } as const
