import React from 'react';
import { Users, Link as LinkIcon } from '../../icons';
import { Card, PrimaryButton } from '../../components/ui';
import { NAVY, ROYAL } from '../../lib/theme';

interface EmptyStateProps {
  onLinkChild: () => void;
}

export function EmptyState({ onLinkChild }: EmptyStateProps) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6">
      <Card className="max-w-md w-full overflow-hidden text-center">
        <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${NAVY} 0%, ${ROYAL} 100%)` }} />
        <div className="p-6 sm:p-8">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center" style={{ background: `${ROYAL}14` }}>
            <Users size={32} color={ROYAL} />
          </div>

          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            Welcome to Parent Portal
          </h2>

          <p className="text-sm text-[var(--ack-muted)] mb-6 leading-relaxed">
            No students are linked to your account yet. Enter a linking code from the club to view your child&apos;s attendance,
            achievements, and student ID card.
          </p>

          <div className="p-4 rounded-xl mb-6 text-left" style={{ background: 'var(--ack-surface-2)' }}>
            <h3 className="text-xs font-bold uppercase tracking-wide mb-2.5" style={{ color: ROYAL }}>
              How to link your child
            </h3>
            <ol className="text-xs text-[var(--ack-muted)] space-y-2">
              {[
                'Request a linking code from your coach or captain',
                'Tap "Link Your Child" below and enter the code',
                'Your child’s profile, attendance & ID card appear immediately',
              ].map((step, i) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                    style={{ background: ROYAL }}
                  >
                    {i + 1}
                  </span>
                  <span className="leading-snug pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <PrimaryButton onClick={onLinkChild} className="w-full" style={{ background: ROYAL }}>
            <LinkIcon size={16} className="inline mr-2" />
            Link Your Child
          </PrimaryButton>

          <p className="text-[11px] text-[var(--ack-muted)] mt-4">Linking codes are secure and expire after 24 hours.</p>
        </div>
      </Card>
    </div>
  );
}
