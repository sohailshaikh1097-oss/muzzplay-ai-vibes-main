import React, { useEffect, useState } from "react";
import { api, getMediaUrl } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { SongCard } from "@/components/songs/SongCard";
import { Loader2, Music, Search, Menu } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";

type Song = {
  _id?: string;
  id?: string;
  title: string;
  artist: string;
  genre: string | null;
  mood_tags: string[] | null;
  audio_url: string;
  image_url: string | null;
  duration: number | null;
  createdAt?: string;
};

const BROWSE_CATEGORIES = [
  { name: "Music", color: "from-red-600 to-red-800" },
  { name: "K-Pop", color: "from-purple-600 to-purple-800" },
  { name: "Podcast", color: "from-blue-600 to-blue-800" },
  { name: "Indie", color: "from-emerald-600 to-emerald-800" },
  { name: "Rock", color: "from-orange-600 to-orange-900" },
  { name: "Jazz", color: "from-yellow-600 to-yellow-800" },
];

const Index: React.FC = () => {
  const { user, profile } = useAuth();
  const [songs, setSongs] = useState<Song[]>([]);
  const [recentSongs, setRecentSongs] = useState<Song[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    try {
      const allSongs = await api.get("/songs");
      setSongs(allSongs || []);

      if (user) {
        try {
          const likes = await api.get("/user/liked-songs");
          setLikedIds(new Set(likes?.map((l: any) => l.song_id?._id || l.song_id) || []));
        } catch { /* ignore */ }

        try {
          const recent = await api.get("/user/recently-played");
          setRecentSongs(recent || []);
        } catch { setRecentSongs([]); }
      }
    } catch (err) {
      console.error("Error fetching songs:", err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  /* ── No songs ── */
  if (songs.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
          <Music className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-bold">Welcome to MuzzPlay</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          No songs yet. An admin needs to upload some music to get started!
        </p>
        {!user && (
          <Link to="/login" className="mt-1 rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
            Sign In
          </Link>
        )}
      </div>
    );
  }

  const recentOrNew = recentSongs.length > 0 ? recentSongs : songs.slice(0, 8);
  const recentLabel = recentSongs.length > 0 ? "Recently Played" : "New Releases";
  const uniqueArtists = [...new Map(songs.map(s => [s.artist, s])).values()].slice(0, 10);

  return (
    <div className="space-y-5 px-3 py-3 sm:px-5 sm:py-4 md:px-6 md:py-5 lg:px-8 lg:py-6 max-w-7xl mx-auto">

      {/* ── Greeting row ── */}
      <section className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Avatar / icon */}
          <div className="h-9 w-9 flex-shrink-0 rounded-full bg-secondary overflow-hidden flex items-center justify-center">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} className="h-full w-full object-cover" alt="avatar" />
            ) : user ? (
              <span className="text-sm font-bold text-primary">
                {(profile?.name || "U").charAt(0).toUpperCase()}
              </span>
            ) : (
              <Music className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground leading-none mb-0.5">
              {user ? "Hello," : "Welcome,"}
            </p>
            <h1 className="text-base sm:text-lg font-bold leading-tight truncate">
              {user ? `${profile?.name || "Music Lover"} 🎶` : "MuzzPlay 🎵"}
            </h1>
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {!user && (
            <>
              <Link to="/login"
                className="hidden sm:inline-flex rounded-full border border-primary/30 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 transition-colors">
                Sign In
              </Link>
              <Link to="/signup"
                className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </section>

      {/* ── Compact Search Bar ── */}
      <div
        className="relative cursor-pointer group"
        onClick={() => navigate("/search")}
        role="button"
        aria-label="Search songs"
      >
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary-foreground/80 pointer-events-none" />
        <div className="w-full rounded-full bg-primary/90 hover:bg-primary transition-colors py-2 pl-8 pr-4 text-xs sm:text-sm text-primary-foreground/70 group-hover:text-primary-foreground/90">
          Search songs, artists, genres...
        </div>
      </div>

      {/* ── Artists ── */}
      {uniqueArtists.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm sm:text-base font-bold">Artists</h2>
            <span className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground">See All</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {uniqueArtists.map((song) => (
              <div
                key={song.artist}
                className="flex-shrink-0 flex flex-col items-center gap-1 cursor-pointer group"
                onClick={() => navigate(`/search?q=${encodeURIComponent(song.artist)}`)}
              >
                <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full overflow-hidden bg-secondary ring-2 ring-transparent group-hover:ring-primary/40 transition-all">
                  {song.image_url ? (
                    <img src={getMediaUrl(song.image_url)} alt={song.artist} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-base text-muted-foreground">♫</div>
                  )}
                </div>
                <span className="text-[9px] sm:text-[10px] text-muted-foreground truncate w-12 sm:w-14 text-center group-hover:text-foreground transition-colors">
                  {song.artist}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Browse Categories ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm sm:text-base font-bold">Browse All</h2>
          <span className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground">See All</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {BROWSE_CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              className={`bg-gradient-to-br ${cat.color} rounded-xl h-16 sm:h-20 flex items-end p-2.5 cursor-pointer overflow-hidden transition-transform hover:scale-105 active:scale-95`}
              onClick={() => navigate(`/search?q=${encodeURIComponent(cat.name)}`)}
            >
              <span className="text-white text-xs sm:text-sm font-bold drop-shadow">{cat.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Recently Played / New Releases ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm sm:text-base font-bold">{recentLabel}</h2>
          <span className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground">See All</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
          {recentOrNew.slice(0, 8).map((song) => (
            <SongCard
              key={song._id || song.id}
              song={song}
              songs={recentOrNew}
              isLiked={likedIds.has(song._id || song.id || '')}
              onLikeToggle={fetchData}
            />
          ))}
        </div>
      </section>

      {/* ── Latest Songs ── */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm sm:text-base font-bold">Latest Play</h2>
          <span className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground">See All</span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8">
          {songs.slice(0, 24).map((song) => (
            <SongCard
              key={song._id || song.id}
              song={song}
              songs={songs}
              isLiked={likedIds.has(song._id || song.id || '')}
              onLikeToggle={fetchData}
            />
          ))}
        </div>
      </section>

      {/* ── Guest sign-up banner ── */}
      {!user && (
        <section className="rounded-2xl bg-gradient-to-r from-primary/15 to-purple-600/10 border border-primary/20 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="text-center sm:text-left">
            <p className="font-bold text-foreground text-sm sm:text-base">🎶 Unlock Full MuzzPlay</p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Save favourites, create playlists &amp; get unlimited plays
            </p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Link to="/signup"
              className="rounded-full bg-primary px-4 py-2 text-xs sm:text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors">
              Sign Up Free
            </Link>
            <Link to="/login"
              className="rounded-full border border-primary/40 px-4 py-2 text-xs sm:text-sm font-medium text-primary hover:bg-primary/10 transition-colors">
              Sign In
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default Index;