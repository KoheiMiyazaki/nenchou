import React from 'react';
import { PWAInstallButton } from './PWAInstallButton';

export type AppSection = 'simulator' | 'reform2026' | 'glossary';

interface HeaderProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onResetInputs: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'simulator', label: 'シミュレーション' },
  { id: 'reform2026', label: '令和8年税制改正' },
  { id: 'glossary', label: '🔰 初心者ガイド' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onSelectSection,
  onResetInputs,
}) => {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('simulator')}
          className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          年末調整ナビ2026
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="メインナビゲーション">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  active
                    ? 'text-blue-700 border-blue-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <PWAInstallButton fallbackAction={onResetInputs} fallbackLabel="入力クリア" />
        </div>
      </div>
    </header>
  );
};
