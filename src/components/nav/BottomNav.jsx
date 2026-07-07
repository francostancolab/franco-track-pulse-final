import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutList, User } from 'lucide-react';

const TABS = [
  { to: '/',              tab: 'pending',  label: 'Home',     icon: Home },
  { to: '/?tab=listings', tab: 'listings', label: 'Listings', icon: LayoutList },
  { to: '/profile',       tab: null,       label: 'Profile',  icon: User },
];

export default function BottomNav() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const isListings = search.includes('tab=listings');

  const isActive = (tab) => {
    if (tab.to === '/?tab=listings') return isListings;
    if (tab.to === '/') return pathname === '/' && !isListings;
    return pathname === tab.to;
  };

  return (
    <nav
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border/50 flex md:hidden"
    >
      {TABS.map(tab => {
        const Icon = tab.icon;
        const active = isActive(tab);

        return (
          <button
            key={tab.to}
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
            onPointerDown={() => navigate(tab.to)}
            className={`
              flex-1 flex flex-col items-center justify-center gap-1 py-3
              relative transition-all duration-100 outline-none
              active:scale-90 active:opacity-70
              ${active ? 'text-orange-400' : 'text-muted-foreground'}
            `}
            style={{ minHeight: '56px', userSelect: 'none', WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' }}
          >
            <Icon className={`w-5 h-5 transition-colors ${active ? 'text-orange-400' : 'text-muted-foreground'}`} />
            <span className={`text-[11px] font-semibold transition-colors ${active ? 'text-orange-400' : 'text-muted-foreground'}`}>
              {tab.label}
            </span>
            {active && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-orange-400 rounded-full" />
            )}
          </button>
        );
      })}
    </nav>
  );
}