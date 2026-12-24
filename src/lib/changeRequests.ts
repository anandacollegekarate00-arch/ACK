import { ParentChangeField } from '../types';

export interface EditableFieldMeta {
  key: ParentChangeField;
  label: string;
  requiresApproval: boolean;
  inputType: 'text' | 'tel' | 'email' | 'date' | 'textarea';
  placeholder?: string;
}

export const PARENT_EDITABLE_FIELDS: EditableFieldMeta[] = [
  { key: 'guardian_name', label: 'Guardian Name', requiresApproval: false, inputType: 'text' },
  { key: 'guardian_phone', label: 'Guardian Phone', requiresApproval: false, inputType: 'tel' },
  { key: 'guardian_whatsapp', label: 'Guardian WhatsApp', requiresApproval: false, inputType: 'tel' },
  { key: 'guardian_email', label: 'Guardian Email', requiresApproval: false, inputType: 'email' },
  { key: 'guardian_address', label: 'Guardian Address', requiresApproval: false, inputType: 'textarea' },
  { key: 'grade', label: 'Grade / Class', requiresApproval: false, inputType: 'text', placeholder: 'e.g. 9, 11-1, 12M6' },
  { key: 'name', label: 'Display Name', requiresApproval: true, inputType: 'text' },
  { key: 'full_name', label: 'Full Legal Name', requiresApproval: true, inputType: 'text' },
  { key: 'dob', label: 'Date of Birth', requiresApproval: true, inputType: 'date' },
  { key: 'birth_cert_no', label: 'Birth Certificate No.', requiresApproval: true, inputType: 'text' },
  { key: 'nic', label: 'NIC / Postal ID', requiresApproval: true, inputType: 'text' },
];

export function getEditableFieldMeta(fieldName: string): EditableFieldMeta | undefined {
  return PARENT_EDITABLE_FIELDS.find((f) => f.key === fieldName);
}

export function fieldLabelFor(fieldName: string): string {
  return getEditableFieldMeta(fieldName)?.label ?? fieldName.replace(/_/g, ' ');
}

export function validateChangeRequestInput(fieldName: ParentChangeField, rawValue: string, currentValue?: string | null): string | null {
  const value = rawValue.trim();
  const current = (currentValue ?? '').trim();

  if ((fieldName === 'name' || fieldName === 'dob') && !value) {
    return `${fieldLabelFor(fieldName)} cannot be empty.`;
  }

  if (fieldName === 'dob' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Enter a valid date in YYYY-MM-DD format.';
  }

  if (fieldName === 'guardian_email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Enter a valid email address.';
  }

  if (value === current) {
    return 'This value is unchanged.';
  }

  return null;
}

export function formatLinkingCode(value: string): string {
  const clean = value
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 8);
  if (clean.length <= 4) return clean;
  return `${clean.slice(0, 4)}-${clean.slice(4)}`;
}
