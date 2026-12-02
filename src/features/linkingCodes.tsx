import React from 'react';
import { Copy, Key, Clock, CheckCircle, XCircle, Shield, RefreshCw } from '../icons';
import { Modal, PrimaryButton, Card } from '../components/ui';
import { useToast } from '../components/Toast';
import { ROYAL, SUCCESS, WARNING, DANGER } from '../lib/theme';
import { displayName } from '../lib/identity';

// ============================================================================
// ADMIN: Generate Linking Code Modal
// ============================================================================

export function GenerateLinkingCodeModal({ student, onClose, onGenerate }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [generatedCode, setGeneratedCode] = React.useState('');
  const { showToast, ToastComponent } = useToast();

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const code = await onGenerate(student.id);
      setGeneratedCode(code);
      showToast('Linking code generated successfully');
    } catch (e) {
      setError(e.message || 'Could not generate linking code');
    } finally {
      setBusy(false);
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(generatedCode);
    showToast('Code copied to clipboard');
  }

  function copyInstructions() {
    const instructions = `Your child's linking code: ${generatedCode}

To link your account:
1. Log in to the ACK Web parent portal
2. Go to "My Children" section
3. Tap "Link New Child"
4. Enter this code

This code expires in 24 hours.`;
    
    navigator.clipboard.writeText(instructions);
    showToast('Instructions copied to clipboard');
  }

  return (
    <Modal title={`Generate Linking Code`} onClose={onClose}>
      {ToastComponent}
      {!generatedCode ? (
        <>
          <div className="bg-[var(--ack-surface-2)] rounded-xl p-4 mb-4">
            <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
              {displayName(student)}
            </p>
            <p className="text-xs text-[var(--ack-muted)]">
              Admission ID: {student.admission_id}
            </p>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl mb-4" style={{ background: `${ROYAL}0A` }}>
            <Shield size={16} color={ROYAL} className="shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--ack-text)]">
              <p className="font-semibold mb-1">About Linking Codes</p>
              <ul className="space-y-1 text-[var(--ack-muted)]">
                <li>• Code is valid for 24 hours</li>
                <li>• Parent uses it to link their account to this student</li>
                <li>• Code is shown only once - share via WhatsApp</li>
                <li>• Can be revoked before use if needed</li>
              </ul>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 mb-3 p-2 rounded-lg bg-red-50">{error}</p>
          )}

          <PrimaryButton onClick={generate} disabled={busy} className="w-full">
            {busy ? 'Generating…' : 'Generate Linking Code'}
          </PrimaryButton>
        </>
      ) : (
        <>
          <div className="text-center mb-4">
            <div className="flex items-center justify-center gap-2 mb-3">
              <CheckCircle size={24} color={SUCCESS} />
              <span className="text-sm font-semibold text-green-700">Code Generated</span>
            </div>
            
            <div 
              className="inline-flex items-center gap-3 px-6 py-4 rounded-xl mb-3"
              style={{ background: `${ROYAL}14`, border: `2px solid ${ROYAL}` }}
            >
              <Key size={20} color={ROYAL} />
              <span 
                className="text-2xl font-bold tracking-wider font-mono"
                style={{ color: ROYAL }}
              >
                {generatedCode}
              </span>
            </div>

            <div className="flex items-center justify-center gap-1 text-xs text-[var(--ack-muted)] mb-4">
              <Clock size={12} />
              <span>Expires in 24 hours</span>
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <button
              onClick={copyToClipboard}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition"
              style={{ background: `${ROYAL}14`, color: ROYAL }}
            >
              <Copy size={14} />
              Copy Code
            </button>
            
            <button
              onClick={copyInstructions}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition border"
              style={{ borderColor: ROYAL, color: ROYAL }}
            >
              <Copy size={14} />
              Copy Instructions for Parent
            </button>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs text-amber-800 font-semibold mb-1">⚠️ Important</p>
            <p className="text-xs text-amber-700">
              This code is shown only once. Share it with the parent immediately via WhatsApp or SMS.
              The code cannot be recovered later.
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}

// ============================================================================
// ADMIN: Manual Link Parent-Student Modal
// ============================================================================

export function ManualLinkParentStudentModal({ 
  student, 
  profiles, 
  parentLinks,
  onClose, 
  onLink 
}) {
  const [selectedParentId, setSelectedParentId] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [success, setSuccess] = React.useState(false);
  const { showToast, ToastComponent } = useToast();

  const parentProfiles = profiles.filter(p => p.role === 'parent');
  
  // Filter out parents already linked to this student
  const linkedParentIds = parentLinks
    .filter(l => l.student_id === student.id)
    .map(l => l.parent_id);
  
  const availableParents = parentProfiles.filter(p => !linkedParentIds.includes(p.id));

  async function link() {
    if (!selectedParentId) {
      setError('Please select a parent account');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await onLink(selectedParentId, student.id);
      if (result) {
        setSuccess(true);
        showToast('Parent linked to student successfully');
      } else {
        setError('This parent is already linked to this student');
      }
    } catch (e) {
      setError(e.message || 'Could not link parent to student');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Manually Link Parent" onClose={onClose}>
      {ToastComponent}
      {success ? (
        <div className="text-center py-4">
          <CheckCircle size={48} color={SUCCESS} className="mx-auto mb-3" />
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
            Link Created Successfully
          </p>
          <p className="text-xs text-[var(--ack-muted)]">
            The parent account can now view {displayName(student)}'s records.
          </p>
        </div>
      ) : (
        <>
          <div className="bg-[var(--ack-surface-2)] rounded-xl p-4 mb-4">
            <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
              {displayName(student)}
            </p>
            <p className="text-xs text-[var(--ack-muted)]">
              Admission ID: {student.admission_id}
            </p>
          </div>

          {availableParents.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-[var(--ack-muted)] mb-2">
                No available parent accounts to link
              </p>
              <p className="text-xs text-[var(--ack-muted)]">
                All existing parent accounts are already linked to this student,
                or no parent accounts exist yet.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
                  Select Parent Account
                </label>
                <select
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                  style={{ borderColor: 'var(--ack-border)', background: 'var(--ack-bg)' }}
                  value={selectedParentId}
                  onChange={e => setSelectedParentId(e.target.value)}
                >
                  <option value="">Choose a parent…</option>
                  {availableParents.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.id.substring(0, 8)} ({p.email || 'No email'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl mb-4" style={{ background: `${WARNING}0A` }}>
                <Shield size={16} color={WARNING} className="shrink-0 mt-0.5" />
                <p className="text-xs text-[var(--ack-text)]">
                  This creates an immediate link without a code. Use this for exceptional cases
                  or when the parent is physically present. Standard process is to generate a
                  linking code for the parent to redeem.
                </p>
              </div>

              {error && (
                <p className="text-xs text-red-600 mb-3 p-2 rounded-lg bg-red-50">{error}</p>
              )}

              <PrimaryButton onClick={link} disabled={busy || !selectedParentId} className="w-full">
                {busy ? 'Linking…' : 'Link Parent to Student'}
              </PrimaryButton>
            </>
          )}
        </>
      )}
    </Modal>
  );
}

// ============================================================================
// ADMIN: View Active Codes Modal
// ============================================================================

export function ViewActiveLinkingCodesModal({ 
  student, 
  onClose, 
  onRevoke,
  onGetCodes 
}) {
  const [codes, setCodes] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [revoking, setRevoking] = React.useState<string | null>(null);
  const { showToast, ToastComponent } = useToast();

  React.useEffect(() => {
    loadCodes();
  }, []);

  async function loadCodes() {
    setLoading(true);
    setError('');
    try {
      const data = await onGetCodes(student.id);
      setCodes(data);
    } catch (e) {
      setError(e.message || 'Could not load linking codes');
    } finally {
      setLoading(false);
    }
  }

  async function revoke(codeId: string) {
    setRevoking(codeId);
    try {
      await onRevoke(codeId);
      showToast('Code revoked successfully');
      await loadCodes(); // Refresh list
    } catch (e) {
      setError(e.message || 'Could not revoke code');
    } finally {
      setRevoking(null);
    }
  }

  return (
    <Modal title="Active Linking Codes" onClose={onClose}>
      {ToastComponent}
      <div className="bg-[var(--ack-surface-2)] rounded-xl p-4 mb-4">
        <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
          {displayName(student)}
        </p>
        <p className="text-xs text-[var(--ack-muted)]">
          Showing all unredeemed, non-revoked codes
        </p>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <RefreshCw size={24} color="var(--ack-muted)" className="animate-spin mx-auto mb-2" />
          <p className="text-xs text-[var(--ack-muted)]">Loading codes…</p>
        </div>
      ) : error ? (
        <div className="text-center py-8">
          <p className="text-xs text-red-600 mb-2">{error}</p>
          <button
            onClick={loadCodes}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg"
            style={{ background: `${ROYAL}14`, color: ROYAL }}
          >
            Retry
          </button>
        </div>
      ) : codes.length === 0 ? (
        <div className="text-center py-8">
          <Key size={32} color="var(--ack-muted)" className="mx-auto mb-2 opacity-30" />
          <p className="text-sm text-[var(--ack-muted)]">No active codes</p>
        </div>
      ) : (
        <div className="space-y-2">
          {codes.map((code: any) => {
            const isExpired = code.is_expired;
            return (
              <div
                key={code.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl"
                style={{ background: 'var(--ack-surface-2)' }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {isExpired ? (
                      <XCircle size={14} color={DANGER} />
                    ) : (
                      <Clock size={14} color={WARNING} />
                    )}
                    <span className="text-xs font-semibold" style={{ color: isExpired ? DANGER : WARNING }}>
                      {isExpired ? 'Expired' : 'Active'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--ack-muted)]">
                    Created by {code.created_by_name}
                  </p>
                  <p className="text-[11px] text-[var(--ack-muted)]">
                    {new Date(code.created_at).toLocaleDateString()} • 
                    Expires {new Date(code.expires_at).toLocaleString()}
                  </p>
                </div>
                {!isExpired && (
                  <button
                    onClick={() => revoke(code.id)}
                    disabled={revoking === code.id}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
                    style={{ background: `${DANGER}14`, color: DANGER }}
                  >
                    {revoking === code.id ? 'Revoking…' : 'Revoke'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

// ============================================================================
// PARENT: Redeem Linking Code Modal
// ============================================================================

export function RedeemLinkingCodeModal({ 
  parentId, 
  onClose, 
  onRedeem 
}) {
  const [code, setCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [result, setResult] = React.useState<any>(null);
  const { showToast, ToastComponent } = useToast();

  async function redeem() {
    if (!code.trim()) {
      setError('Please enter a linking code');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const data = await onRedeem(code.trim(), parentId);
      setResult(data);
      if (data.link_created) {
        showToast('Child linked successfully!');
      } else {
        showToast('This child was already linked to your account');
      }
    } catch (e) {
      setError(e.message || 'Invalid or expired linking code');
    } finally {
      setBusy(false);
    }
  }

  function formatCode(value: string) {
    // Auto-format as XXXX-XXXX
    const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (clean.length <= 4) return clean;
    return clean.slice(0, 4) + '-' + clean.slice(4, 8);
  }

  return (
    <Modal title="Link New Child" onClose={onClose}>
      {ToastComponent}
      {result ? (
        <div className="text-center py-4">
          <CheckCircle size={48} color={SUCCESS} className="mx-auto mb-3" />
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
            {result.link_created ? 'Child Linked Successfully!' : 'Already Linked'}
          </p>
          <p className="text-xs text-[var(--ack-muted)]">
            {result.link_created 
              ? 'You can now view their attendance records and achievements.'
              : 'This child was already linked to your account.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-3 p-3 rounded-xl mb-4" style={{ background: `${ROYAL}0A` }}>
            <Key size={16} color={ROYAL} className="shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--ack-text)]">
              <p className="font-semibold mb-1">About Linking Codes</p>
              <p className="text-[var(--ack-muted)]">
                Your coach will provide an 8-character code (format: XXXX-XXXX) to link
                your child's account. Codes expire after 24 hours.
              </p>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold mb-2" style={{ color: 'var(--ack-heading)' }}>
              Enter Linking Code
            </label>
            <input
              type="text"
              className="w-full px-4 py-3 rounded-xl border text-center text-lg font-mono font-bold tracking-wider"
              style={{ 
                borderColor: error ? DANGER : 'var(--ack-border)', 
                background: 'var(--ack-bg)',
                color: 'var(--ack-heading)'
              }}
              placeholder="XXXX-XXXX"
              value={code}
              onChange={e => setCode(formatCode(e.target.value))}
              maxLength={9}
              autoCapitalize="characters"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl mb-4 bg-red-50 border border-red-200">
              <XCircle size={16} color={DANGER} className="shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          <PrimaryButton onClick={redeem} disabled={busy || code.length < 8} className="w-full">
            {busy ? 'Verifying…' : 'Link Child'}
          </PrimaryButton>

          <div className="mt-4 p-3 rounded-xl" style={{ background: 'var(--ack-surface-2)' }}>
            <p className="text-xs text-[var(--ack-muted)]">
              <span className="font-semibold">Need help?</span> Contact your coach if you don't have
              a linking code or if your code has expired.
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}
