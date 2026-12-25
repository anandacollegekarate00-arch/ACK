import React from 'react';
import { Check, AlertTriangle } from '../../icons';
import { Modal, PrimaryButton, Field, inputCls } from '../../components/ui';
import { formatLinkingCode } from '../../lib/changeRequests';
import { getErrorMessage } from '../../lib/errors';
import { SUCCESS, DANGER } from '../../lib/theme';

interface RedeemResult {
  success?: boolean;
  link_created?: boolean;
  was_already_linked?: boolean;
}

interface LinkChildModalProps {
  onClose: () => void;
  onRedeem: (code: string) => Promise<RedeemResult>;
}

export function LinkChildModal({ onClose, onRedeem }: LinkChildModalProps) {
  const [code, setCode] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [result, setResult] = React.useState<RedeemResult | null>(null);

  async function handleSubmit() {
    const trimmed = code.trim();
    if (trimmed.length < 9) {
      setError('Enter the full 8-character linking code (XXXX-XXXX).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await onRedeem(trimmed);
      if (res?.success) {
        setResult(res);
      } else {
        setError('Invalid or expired linking code.');
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to redeem code. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <Modal title="Linked" onClose={onClose}>
        <div className="text-center py-6">
          <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: `${SUCCESS}18` }}>
            <Check size={32} color={SUCCESS} />
          </div>
          <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            {result.was_already_linked ? 'Already Linked' : 'Child Linked Successfully'}
          </h3>
          <p className="text-sm text-[var(--ack-muted)] mb-5">
            {result.was_already_linked
              ? 'This student is already linked to your account.'
              : 'You can now view attendance, achievements, and training information.'}
          </p>
          <PrimaryButton onClick={onClose} className="w-full">
            Done
          </PrimaryButton>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Link Your Child" onClose={onClose}>
      <p className="text-sm text-[var(--ack-muted)] mb-4">
        Enter the linking code provided by the karate administration. Each code is valid for 24 hours and can only be used once.
      </p>

      <Field label="Linking Code">
        <input
          className={inputCls}
          value={code}
          onChange={(e) => {
            setCode(formatLinkingCode(e.target.value));
            setError('');
          }}
          placeholder="XXXX-XXXX"
          maxLength={9}
          autoCapitalize="characters"
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          disabled={loading}
          style={{
            letterSpacing: '0.1em',
            fontFamily: 'monospace',
            fontSize: '16px',
            textAlign: 'center',
          }}
        />
      </Field>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 rounded-xl mb-4"
          style={{ background: `${DANGER}10`, border: `1px solid ${DANGER}30` }}
        >
          <AlertTriangle size={16} color={DANGER} className="mt-0.5 shrink-0" />
          <p className="text-xs" style={{ color: DANGER }}>
            {error}
          </p>
        </div>
      )}

      <div className="p-3 rounded-xl mb-4" style={{ background: 'var(--ack-surface-2)' }}>
        <h4 className="text-xs font-bold mb-1 text-[var(--ack-heading)]">Code Format</h4>
        <p className="text-xs text-[var(--ack-muted)]">
          Linking codes are 8 characters long with a dash in the middle (e.g., ABCD-1234). Input is automatically formatted.
        </p>
      </div>

      <PrimaryButton onClick={handleSubmit} disabled={loading || code.trim().length < 9} className="w-full">
        {loading ? 'Linking…' : 'Link Child'}
      </PrimaryButton>

      <p className="text-xs text-[var(--ack-muted)] text-center mt-3">Don&apos;t have a code? Contact your karate captain or coach.</p>
    </Modal>
  );
}
