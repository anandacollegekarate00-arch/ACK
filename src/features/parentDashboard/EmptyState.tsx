import React from 'react';
import { Users, Link as LinkIcon } from '../../icons';
import { Card, PrimaryButton } from '../../components/ui';
import { ROYAL } from '../../lib/theme';

interface EmptyStateProps {
  onLinkChild: () => void;
}

export function EmptyState({ onLinkChild }: EmptyStateProps) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-8 text-center">
        <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: `${ROYAL}18` }}>
          <Users size={40} color={ROYAL} />
        </div>

        <h2 className="text-xl font-bold mb-3" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
          Welcome to ACK Parent Dashboard
        </h2>

        <p className="text-sm text-[var(--ack-muted)] mb-6 leading-relaxed">
          No students are currently linked to your account. To view your child's attendance, achievements, and training information, you'll
          need a linking code from the karate administration.
        </p>

        <div className="p-4 rounded-xl mb-6" style={{ background: 'var(--ack-surface-2)' }}>
          <h3 className="text-xs font-bold mb-2 text-[var(--ack-heading)]">How to link your child:</h3>
          <ol className="text-xs text-[var(--ack-muted)] text-left space-y-1.5">
            <li className="flex gap-2">
              <span className="font-bold text-[var(--ack-heading)]">1.</span>
              <span>Contact the karate coach or administration</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-[var(--ack-heading)]">2.</span>
              <span>Request a student linking code for your child</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-[var(--ack-heading)]">3.</span>
              <span>Click the button below and enter the code</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-[var(--ack-heading)]">4.</span>
              <span>Your child's information will appear immediately</span>
            </li>
          </ol>
        </div>

        <PrimaryButton onClick={onLinkChild} className="w-full">
          <LinkIcon size={16} className="inline mr-2" />
          Link Your Child
        </PrimaryButton>

        <p className="text-xs text-[var(--ack-muted)] mt-4">Linking codes are secure and expire after 24 hours.</p>
      </Card>
    </div>
  );
}
