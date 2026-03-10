import React, { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { SongCard } from "@/components/songs/SongCard";
import { Input } from "@/components/ui/input";
import { Search, Loader2, Sparkles, Lock } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

type Song = {
  _id?: string;
  id?: string;
  title: string;
  artist: string;
  genre?: string | null;
  audio_url: string;
  image_url?: string | null;
};

const AiMoodPage: React.FC = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [searched, setSearched] = useState(false);

  const fetchLikes = async () => {
    if (!user) return;
    try {
      const data = await api.get("/user/liked-songs");
      setLikedIds(new Set(data?.map((l: any) => l.song_id?._id || l.song_id) || []));
    } catch (err) { }
  };

  const handleSearch = async () => {
    if (!query.trim()) return; // Guard: do not search on empty
    setLoading(true);
    setSearched(true);

    try {
      const data = await api.post("/ai/search", { query: query.trim() });
      setResults(data?.songs || []);
      await fetchLikes();
    } catch (err: any) {
      toast.error("AI search failed: " + (err.message || "Unknown error"));
      setResults([]);
    }

    setLoading(false);
  };

  return (
    <div className="relative min-h-full px-4 py-4 md:px-8">
      {/* Radial lines background effect */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-50">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px]">
          {[...Array(16)].map((_, i) => (
            <div
              key={i}
              className="absolute top-1/2 left-1/2 h-[1px] w-[300px] origin-left bg-gradient-to-r from-primary/30 to-transparent"
              style={{ transform: `rotate(${i * 22.5}deg)` }}
            />
          ))}
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center pt-8 space-y-6">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <span className="text-2xl text-primary">♫</span>
          <span className="text-xl font-bold">MuzzPlay AI.</span>
        </div>

        {/* Title */}
        <h1 className="text-xl font-medium text-muted-foreground text-center px-4">AI Mood Selector</h1>

        {!user ? (
          <div className="flex flex-col items-center justify-center pt-10 pb-8 px-6 text-center max-w-md mx-auto space-y-6 bg-card/80 backdrop-blur-md rounded-2xl border border-white/5 shadow-xl mt-8">
            <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
              <Lock className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">Premium Feature</h2>
              <p className="text-muted-foreground">
                Discover the magic of AI generated playlists! Just tell me how you're feeling, and I'll build the perfect soundtrack.
              </p>
            </div>
            <div className="flex flex-col w-full gap-3 pt-4">
              <Link to="/signup" className="w-full">
                <Button className="w-full rounded-full h-12 text-md font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] transition-transform">
                  Create Free Account
                </Button>
              </Link>
              <Link to="/login" className="w-full">
                <Button variant="outline" className="w-full rounded-full h-12 text-md border-primary/20 hover:bg-primary/10 transition-colors">
                  I already have an account
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Search input */}

            {/* Search input */}
            <div className="relative w-full max-w-sm">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Enter Your Mood (e.g., Happy, Sad, Romantic)"
                className="rounded-full bg-primary py-3 pl-4 pr-12 text-primary-foreground placeholder:text-primary-foreground/60 border-0 h-11"
              />
              <button
                onClick={handleSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground"
              >
                <Search className="h-3.5 w-3.5 text-primary" />
              </button>
            </div>

            {loading && (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}

            {!searched && !loading && (
              <div className="text-center mt-16 space-y-2">
                <p className="text-foreground font-medium">Tell me how you're feeling</p>
                <p className="text-muted-foreground text-sm">i've got the right music for it</p>
              </div>
            )}

            {searched && query.trim() && !loading && (
              <div className="w-full max-w-3xl pb-24">
                <h2 className="mb-3 text-base font-bold flex items-center gap-2 px-2">
                  <Sparkles className="h-4 w-4 text-primary flex-shrink-0" />
                  {results.length > 0
                    ? `${results.length} AI picks for "${query}"`
                    : `No songs found for "${query}"`
                  }
                </h2>
                <div className="space-y-1 bg-card/60 backdrop-blur p-2 rounded-2xl border border-white/5">
                  {results.map((song: any) => (
                    <div key={song._id || song.id} className="relative">
                      <SongCard
                        song={song}
                        songs={results}
                        isLiked={likedIds.has(song._id || song.id || '')}
                        onLikeToggle={fetchLikes}
                        variant="row"
                      />
                      {song.isPreview && (
                        <span className="absolute top-2 right-10 text-[9px] bg-primary/20 text-primary rounded px-1 py-0.5 pointer-events-none">
                          30s preview
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AiMoodPage;