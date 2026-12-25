import React from 'react';
import { ChevronDown, Plus } from '../../icons';
import { Avatar } from '../../components/ui';
import { displayName } from '../../lib/identity';
import { ROYAL } from '../../lib/theme';
import { Student } from '../../types';

interface ChildSelectorProps {
  children: Student[];
  selectedChild: Student | null;
  onSelectChild: (child: Student) => void;
  onLinkAnother?: () => void;
}

export function ChildSelector({ children, selectedChild, onSelectChild, onLinkAnother }: ChildSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (children.length === 0) {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((open) => !open)}
        className="w-full flex items-center gap-3 p-3.5 rounded-2xl transition-all active:scale-[0.99] shadow-sm"
        style={{
          background: 'var(--ack-card)',
          border: `1px solid ${isOpen ? ROYAL : 'var(--ack-border)'}`,
        }}
      >
        <Avatar name={selectedChild ? displayName(selectedChild) : ''} size={40} />
        <div className="flex-1 text-left min-w-0">
          <p className="text-[11px] font-medium text-[var(--ack-muted)]">Viewing</p>
          <p className="font-bold text-sm truncate" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            {selectedChild ? displayName(selectedChild) : 'Select Child'}
          </p>
        </div>
        <ChevronDown
          size={18}
          color="var(--ack-muted)"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s',
          }}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute top-full left-0 right-0 mt-2 py-2 rounded-2xl shadow-xl z-40 max-h-[360px] overflow-y-auto"
          style={{
            background: 'var(--ack-card)',
            border: '1px solid var(--ack-glass-border)',
          }}
        >
          {children.map((child) => {
            const isSelected = selectedChild?.id === child.id;
            return (
              <button
                key={child.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectChild(child);
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--ack-surface-2)]"
                style={{
                  background: isSelected ? 'var(--ack-surface-2)' : 'transparent',
                }}
              >
                <Avatar name={displayName(child)} size={36} />
                <div className="flex-1 text-left min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: 'var(--ack-heading)' }}>
                    {displayName(child)}
                  </p>
                  <p className="text-xs text-[var(--ack-muted)]">
                    {[child.admission_id, child.grade ? `Grade ${child.grade}` : null].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {isSelected && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: ROYAL }} />}
              </button>
            );
          })}

          {onLinkAnother && (
            <>
              <div className="border-t border-[var(--ack-border)] mx-2 my-2" />
              <button
                type="button"
                onClick={() => {
                  onLinkAnother();
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--ack-surface-2)]"
              >
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: `${ROYAL}18` }}>
                  <Plus size={18} color={ROYAL} />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-semibold text-sm" style={{ color: ROYAL }}>
                    Link Another Child
                  </p>
                  <p className="text-xs text-[var(--ack-muted)]">Enter a linking code from a coach</p>
                </div>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
