'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getAuthToken,
  removeAuthToken,
  getStoredUserEmail,
  apiGetMe,
  AUTH_CHANGE_EVENT,
  DEMO_EMAIL,
} from '@/lib/api';
import { SPRING_SNAPPY, SPRING_TACTILE } from '@/components/MotionProvider';
import {
  Briefcase,
  FileCheck2,
  FolderKanban,
  History,
  BookOpen,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  Compass,
} from 'lucide-react';

const NAV_LINKS = [
  { href: '/dashboard', label: 'Workspace', icon: Briefcase },
  { href: '/ats-checker', label: 'ATS Audit', icon: FileCheck2 },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/history', label: 'History', icon: History },
  { href: '/docs', label: 'Docs', icon: BookOpen },
];

export default function Navbar() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const syncAuth = async () => {
    const token = getAuthToken();
    setIsAuthenticated(!!token);
    if (token) {
      const cached = getStoredUserEmail();
      if (cached) {
        setUserEmail(cached);
      } else {
        try {
          const me = await apiGetMe();
          setUserEmail(me.email);
        } catch {
          setUserEmail(null);
        }
      }
    } else {
      setUserEmail(null);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      void syncAuth();
      setMobileOpen(false);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const handler = () => syncAuth();
    window.addEventListener(AUTH_CHANGE_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  const handleLogout = () => {
    removeAuthToken();
    setIsAuthenticated(false);
    setUserEmail(null);
    setMobileOpen(false);
    router.push('/login');
  };

  const isDemo = userEmail === DEMO_EMAIL;

  return (
    <header className="sticky top-0 z-40 border-b border-carbon-800 bg-carbon-950/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2.5 group">
            <motion.div
              whileHover={{ rotate: 16, scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_TACTILE}
              className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center"
            >
              <Compass className="w-4 h-4" strokeWidth={2} />
            </motion.div>
            <span className="text-base font-bold tracking-tight text-white group-hover:text-teal-400 transition-colors">
              JobFit
            </span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-1"
            aria-label="Primary"
            onMouseLeave={() => setHoveredHref(null)}
          >
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href === '/history' && pathname?.startsWith('/matches/'));
              const isHovered = hoveredHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setHoveredHref(item.href)}
                  className="relative px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg bg-carbon-850 border border-carbon-700"
                    />
                  )}
                  {isHovered && !active && (
                    <motion.span
                      layoutId="nav-hover-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg bg-carbon-850/70 border border-carbon-700/60"
                    />
                  )}
                  <motion.span
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_TACTILE}
                    className={`relative z-10 flex items-center gap-2 transition-colors ${
                      active
                        ? 'text-white font-semibold'
                        : isHovered
                        ? 'text-teal-400'
                        : 'text-zinc-400'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 transition-transform ${
                        active || isHovered ? 'text-teal-400' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                    {item.label}
                  </motion.span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <>
                <motion.div
                  whileHover={{ y: -1 }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-carbon-900 border border-carbon-700 text-xs text-zinc-300"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDemo ? 'bg-amber-400' : 'bg-teal-400'
                    }`}
                  />
                  <span className="font-medium max-w-[150px] truncate">
                    {isDemo ? 'Demo Workspace' : userEmail || 'Signed In'}
                  </span>
                </motion.div>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_TACTILE}
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </motion.button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-300 hover:text-white hover:bg-carbon-900 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Log In
                </Link>
                <Link href="/signup" className="btn-primary py-1.5 px-3.5 text-xs">
                  <UserPlus className="w-3.5 h-3.5" />
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg border border-carbon-700 text-zinc-200 hover:bg-carbon-850"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-carbon-800"
            >
              <div className="py-3 space-y-1">
                {NAV_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium active:scale-[0.98] transition-all ${
                        active
                          ? 'bg-carbon-850 text-white border border-carbon-700'
                          : 'text-zinc-400 hover:text-white hover:bg-carbon-900'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-teal-400' : ''}`} />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-2 mt-2 border-t border-carbon-800 flex items-center justify-between px-3">
                  {isAuthenticated ? (
                    <>
                      <span className="text-xs text-zinc-400 truncate max-w-[200px]">
                        {isDemo ? 'Demo Workspace' : userEmail || 'Signed In'}
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-400 bg-rose-500/10 active:scale-95 transition-transform"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 w-full">
                      <Link href="/login" className="btn-secondary flex-1 py-2 text-xs">
                        Log In
                      </Link>
                      <Link href="/signup" className="btn-primary flex-1 py-2 text-xs">
                        Sign Up
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
