import React from 'react';
import type { NavTab } from '../types/inspection';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onNewInspection: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'inspector', label: 'Inspector' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'training', label: 'Training' },
  { id: 'reports', label: 'Reports' },
];

export const TopNav: React.FC<TopNavProps> = ({ activeTab, onSelectTab, onNewInspection }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand lockup with logo mark */}
        <button
          type="button"
          onClick={() => onSelectTab('inspector')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold not-italic no-underline tracking-tight text-[#120f2b] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-sm"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="#120f2b" />
            <path
              d="M9 12.5V10.5C9 9.67157 9.67157 9 10.5 9H12.5M19.5 9H21.5C22.3284 9 23 9.67157 23 10.5V12.5M23 19.5V21.5C23 22.3284 22.3284 23 21.5 23H19.5M12.5 23H10.5C9.67157 23 9 22.3284 9 21.5V19.5"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M11.5 20.5C11.5 15 15.2 11.2 21 11C20.8 16.8 17 20.5 11.5 20.5Z"
              fill="#10b981"
            />
            <path
              d="M12.5 19.5L18.2 13.8"
              stroke="#120f2b"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </svg>
          <span>FreshVision AI</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] bg-emerald-700 transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onNewInspection}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
        >
          Upload Image
        </button>
      </div>

      {/* Compact mobile navigation row */}
      <nav aria-label="Mobile navigation" className="flex md:hidden items-center justify-around border-t border-slate-100 px-3">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive ? 'border-emerald-700 text-slate-900' : 'border-transparent text-slate-500'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
