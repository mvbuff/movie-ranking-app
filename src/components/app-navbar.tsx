'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signIn, signOut } from 'next-auth/react';
import { useUser } from '@/context/user-context';
import { usePwaInstall } from '@/components/pwa-provider';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
  Clapperboard,
  UtensilsCrossed,
  MessageSquareText,
  Activity,
  Trophy,
  Shield,
  LogOut,
  KeyRound,
  LogIn,
  UserPlus,
  ChevronDown,
  Download,
  Mail,
} from 'lucide-react';

interface AppNavbarProps {
  onOpenActivity?: () => void;
  onOpenContributions?: () => void;
}

export default function AppNavbar({
  onOpenActivity,
  onOpenContributions,
}: AppNavbarProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { currentUser, isAdmin } = useUser();
  const { canInstall, promptInstall } = usePwaInstall();
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useClickOutside<HTMLDivElement>({
    onClickOutside: () => setMenuOpen(false),
    enabled: menuOpen,
  });

  const isAuthenticated = status === 'authenticated';

  const navItems = [
    {
      href: '/',
      label: 'Cinema',
      icon: Clapperboard,
      active: pathname === '/',
      activeClasses: 'bg-amber-500/15 text-amber-300 border-amber-400/30 shadow-[0_0_20px_-6px_rgba(245,158,11,0.5)]',
    },
    {
      href: '/food',
      label: 'Dining',
      icon: UtensilsCrossed,
      active: pathname.startsWith('/food'),
      activeClasses: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]',
    },
    {
      href: '/forum',
      label: 'Forum',
      icon: MessageSquareText,
      active: pathname.startsWith('/forum'),
      activeClasses: 'bg-purple-500/15 text-purple-300 border-purple-400/30 shadow-[0_0_20px_-6px_rgba(168,85,247,0.5)]',
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090d]/85 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <Clapperboard size={18} className="text-zinc-950 stroke-[2.25]" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-2xl tracking-tight text-zinc-50">
                Peer<span className="italic text-amber-400">Rank</span>
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 hidden sm:block">
                Curated by Friends
              </span>
            </div>
          </Link>

          {/* Center Nav Pills (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.07]">
            {navItems.map(({ href, label, icon: Icon, active, activeClasses }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 px-3 lg:px-4 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 whitespace-nowrap ${
                  active
                    ? activeClasses
                    : 'border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon size={15} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {canInstall && (
              <button
                onClick={promptInstall}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                title="Install PeerRank App"
              >
                <Download size={14} className="shrink-0" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}

            {onOpenContributions && (
              <button
                onClick={onOpenContributions}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-amber-300 border border-white/[0.08] transition-all cursor-pointer"
                title="Leaderboard & Contributions"
              >
                <Trophy size={15} className="text-amber-400" />
                <span className="hidden lg:inline">Stats</span>
              </button>
            )}

            {onOpenActivity && (
              <button
                onClick={onOpenActivity}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 hover:text-zinc-100 border border-white/[0.08] transition-all cursor-pointer"
                title="Recent Community Updates"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                </span>
                <Activity size={14} className="text-zinc-400 hidden sm:block" />
                <span className="hidden lg:inline">Updates</span>
              </button>
            )}

            {isAuthenticated && currentUser ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] transition-all cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-400/25 to-orange-500/25 border border-amber-400/40 flex items-center justify-center text-xs font-bold text-amber-300">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-zinc-100 max-w-[110px] truncate hidden sm:block">
                    {currentUser.name}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-zinc-400 transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#14141e] border border-white/[0.1] shadow-2xl shadow-black/60 py-1.5 animate-fade-in-down z-50">
                    <div className="px-4 py-2.5 border-b border-white/[0.07]">
                      <p className="text-xs uppercase tracking-wider text-zinc-500">Signed in as</p>
                      <p className="text-sm font-semibold text-zinc-100 truncate mt-0.5">{currentUser.name}</p>
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/25">
                          <Shield size={10} /> Admin
                        </span>
                      )}
                    </div>

                    <div className="py-1">
                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors"
                        >
                          <Shield size={15} className="text-amber-400" />
                          Admin Panel
                        </Link>
                      )}
                      <Link
                        href="/account/settings"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center justify-between gap-2 px-4 py-2 text-sm text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <Mail size={15} className="text-zinc-400" />
                          Email & Account
                        </span>
                        {!session?.user?.email && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                            Add
                          </span>
                        )}
                      </Link>
                      <Link
                        href="/account/change-password"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-300 hover:text-zinc-50 hover:bg-white/[0.05] transition-colors"
                      >
                        <KeyRound size={15} className="text-zinc-400" />
                        Change Password
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-white/[0.07]">
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          signOut();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut size={15} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : status !== 'loading' ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => signIn()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-all shadow-md shadow-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn size={14} className="shrink-0" />
                  <span>Sign In</span>
                </button>
                <Link
                  href="/register"
                  className="hidden lg:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200 border border-white/[0.09] transition-all whitespace-nowrap shrink-0"
                >
                  <UserPlus size={14} className="shrink-0" />
                  <span>Join</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Mobile Bottom-Row Nav Pills */}
        <div className="md:hidden flex items-center gap-1.5 pb-3 overflow-x-auto">
          {navItems.map(({ href, label, icon: Icon, active, activeClasses }) => (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                active
                  ? activeClasses
                  : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
