import React from 'react';
import { Home, Users, Calendar, Trophy, User, Bell, ArrowLeft, PieChartIcon } from '../icons';
import { Avatar } from './/ui';

export const GlassHeader = React.memo(function GlassHeader({
  title,
  subtitle = undefined,
  avatarName,
  avatarPhoto,
  onAvatarClick,
  onBellClick,
  unread,
  onBack,
}: {
  title: string;
  subtitle?: string;
  avatarName?: string;
  avatarPhoto?: string;
  onAvatarClick?: () => void;
  onBellClick?: () => void;
  unread?: number;
  onBack?: () => void;
}) {
  return (
    <header
      className="sticky top-0 z-30 backdrop-blur-xl border-b border-[var(--ack-glass-border)] px-4 sm:px-5 py-3 flex items-center gap-3 safe-top"
      style={{
        background: 'var(--ack-glass-bg)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-full bg-[var(--ack-surface-2)] flex items-center justify-center shrink-0 active:scale-95 transition"
        >
          <ArrowLeft size={17} color="var(--ack-heading)" />
        </button>
      ) : (
        <img src="/logos/crest.png" alt="Ananda College crest" className="w-6 h-6 object-contain shrink-0" draggable={false} />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-lg font-extrabold leading-tight truncate ack-grad-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
          {title}
        </p>
        {subtitle && <p className="text-xs text-[var(--ack-muted)]">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        {onBellClick && (
          <button
            type="button"
            onClick={onBellClick}
            aria-label={unread > 0 ? `Notifications (${unread} unread)` : 'Notifications'}
            className="relative w-10 h-10 rounded-full bg-[var(--ack-surface-2)] flex items-center justify-center active:scale-95 transition"
          >
            <Bell size={16} color="var(--ack-heading)" />
            {unread > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--ack-card)]"
                style={{ background: '#FF3B30' }}
              />
            )}
          </button>
        )}
        {onAvatarClick && (
          <button type="button" onClick={onAvatarClick} aria-label="Open my profile" className="active:scale-90 transition rounded-full">
            <Avatar name={avatarName || ''} photo={avatarPhoto} size={38} />
          </button>
        )}
      </div>
    </header>
  );
});

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'attendance', label: 'Attendance', icon: Calendar },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
  { id: 'analytics', label: 'Analytics', icon: PieChartIcon },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav = React.memo(function BottomNav({ tab, setTab }: { tab: string; setTab: (tab: string) => void }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-3 left-3 right-3 sm:sticky sm:top-0 sm:h-screen sm:w-20 sm:left-0 sm:right-auto sm:bottom-auto z-40 backdrop-blur-xl border border-[var(--ack-glass-border)] sm:border-r sm:border-t-0 sm:border-b-0 rounded-2xl sm:rounded-none flex sm:flex-col justify-around sm:justify-start sm:pt-8 sm:gap-5 shadow-[0_8px_28px_rgba(0,0,0,0.18)] sm:shadow-none safe-bottom"
      style={{ background: 'var(--ack-glass-bg)', WebkitBackdropFilter: 'blur(16px)' }}
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-current={active ? 'page' : undefined}
            aria-label={item.label}
            className="flex flex-col items-center justify-center gap-0.5 py-2 sm:py-1 min-h-[44px] flex-1 sm:flex-none active:scale-95 transition"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-200"
              style={{
                background: active ? 'var(--ack-primary)' : 'transparent',
              }}
            >
              <Icon size={18} color={active ? '#fff' : 'var(--ack-muted)'} />
            </div>
            <span
              className="text-[10px] font-medium transition-colors duration-200"
              style={{ color: active ? 'var(--ack-primary)' : 'var(--ack-muted)' }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
});
