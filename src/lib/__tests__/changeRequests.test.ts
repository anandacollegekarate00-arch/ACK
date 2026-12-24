import { describe, expect, it } from 'vitest';
import {
  fieldLabelFor,
  formatLinkingCode,
  getEditableFieldMeta,
  PARENT_EDITABLE_FIELDS,
  validateChangeRequestInput,
} from '../changeRequests';

describe('changeRequests helpers', () => {
  it('marks identity fields as requiring approval and contact/grade fields as immediate', () => {
    const approvalFields = PARENT_EDITABLE_FIELDS.filter((f) => f.requiresApproval).map((f) => f.key);
    expect(approvalFields).toEqual(expect.arrayContaining(['name', 'full_name', 'dob', 'birth_cert_no', 'nic']));
    expect(getEditableFieldMeta('guardian_phone')?.requiresApproval).toBe(false);
    expect(getEditableFieldMeta('grade')?.requiresApproval).toBe(false);
  });

  it('formats friendly field labels', () => {
    expect(fieldLabelFor('guardian_whatsapp')).toBe('Guardian WhatsApp');
    expect(fieldLabelFor('dob')).toBe('Date of Birth');
    expect(fieldLabelFor('custom_field')).toBe('custom field');
  });

  it('validates required, date, email, and unchanged inputs', () => {
    expect(validateChangeRequestInput('name', '  ', 'Alice')).toMatch(/cannot be empty/i);
    expect(validateChangeRequestInput('dob', '2010/01/02', '2010-01-01')).toMatch(/YYYY-MM-DD/);
    expect(validateChangeRequestInput('dob', '2010-01-02', '2010-01-01')).toBeNull();
    expect(validateChangeRequestInput('guardian_email', 'bad-email', '')).toMatch(/valid email/i);
    expect(validateChangeRequestInput('guardian_email', 'parent@example.com', '')).toBeNull();
    expect(validateChangeRequestInput('grade', '9', '9')).toMatch(/unchanged/i);
  });

  it('formats linking codes as XXXX-XXXX uppercase alphanumeric', () => {
    expect(formatLinkingCode('ab12cd34')).toBe('AB12-CD34');
    expect(formatLinkingCode('ab-12!cd34ef')).toBe('AB12-CD34');
    expect(formatLinkingCode('a1')).toBe('A1');
  });
});
