export function isStudentCardsFeatureEnabled(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized !== 'false' && normalized !== '0';
  }
  return Boolean(value);
}

// Enabled by default for authorized staff/admin student data views and linked
// parent views. Set VITE_STUDENT_CARDS_ENABLED=false to hide as a kill switch.
const clientEnvironment = import.meta.env as ImportMetaEnv & {
  readonly VITE_STUDENT_CARDS_ENABLED?: string;
};

export const STUDENT_CARDS_ENABLED = isStudentCardsFeatureEnabled(clientEnvironment.VITE_STUDENT_CARDS_ENABLED);
