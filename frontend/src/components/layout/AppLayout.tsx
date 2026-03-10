import React from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Home, Search, Mic, Heart, User, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { MusicPlayer } from "@/components/player/MusicPlayer";
import { usePlayer } from "@/contexts/PlayerContext";
import { cn } from "@/lib/utils";

// Public nav items - always visible
const publicNavItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/ai-mood", icon: Mic, label: "AI Mood" },
];

// Auth-only nav items - only shown when logged in
const authNavItems = [
  { to: "/favourites", icon: Heart, label: "Favourites" },
  { to: "/profile", icon: User, label: "Profile" },
];

export const AppLayout: React.FC = () => {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const { currentSong } = usePlayer();
  const navigate = useNavigate();

  // Build nav items based on auth state
  const navItems = user ? [...publicNavItems, ...authNavItems] : publicNavItems;

  return (
    <div className="flex h-screen flex-col bg-background">

      {/* ── Top bar ── */}
      <header className="hidden md:flex items-center justify-between border-b border-border px-4 lg:px-6 py-2.5 gap-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
            <span className="text-xs font-bold text-primary-foreground">♫</span>
          </div>
          <h1 className="text-lg font-bold tracking-tight">MuzzPlay.</h1>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-0.5">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors",
                pathname === item.to
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Auth actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {user ? (
            <button
              onClick={() => { signOut(); navigate("/"); }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Sign Out</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-full border border-primary/30 px-4 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ── Main content ── */}
      <main className={cn(
        "flex-1 overflow-y-auto",
        currentSong
          ? "pb-40 md:pb-28"   // mobile: bottom-nav(64) + player(88) + gap; desktop: player bar
          : "pb-20 md:pb-4"    // mobile: bottom-nav only; desktop: nothing
      )}>
        <Outlet />
      </main>

      {/* ── Bottom nav - mobile only ── */}
      <nav className={cn(
        "fixed bottom-0 left-0 right-0 flex items-center justify-around bg-card border-t border-border py-2 md:hidden z-40",
        currentSong && "bottom-20"
      )}>
        {navItems.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex flex-col items-center gap-0.5 text-[10px] transition-colors p-1 min-w-[44px]",
              pathname === item.to ? "text-primary" : "text-muted-foreground"
            )}
          >
            <item.icon className={cn("h-5 w-5", pathname === item.to && "fill-primary/20 stroke-primary")} />
            {item.label}
          </Link>
        ))}

        {/* Show Sign In button in mobile nav when not logged in */}
        {!user && (
          <Link
            to="/login"
            className="flex flex-col items-center gap-0.5 text-[10px] transition-colors p-1 min-w-[44px] text-primary"
          >
            <User className="h-5 w-5" />
            Sign In
          </Link>
        )}
      </nav>

      {/* ── Persistent player ── */}
      <MusicPlayer />
    </div>
  );
};