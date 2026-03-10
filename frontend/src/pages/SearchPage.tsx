import React, { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { SongCard } from "@/components/songs/SongCard";
import { Input } from "@/components/ui/input";
import { Search, Loader2, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { Link, useSearchParams } from "react-router-dom";

type Song = {
  _id?: string;
  id?: string;
  title: string;
  artist: string;
  genre?: string | null;
  audio_url: string;
  image_url?: string | null;
};

const BROWSE_CATEGORIES = [
  { name: "Music", color: "from-red-600 to-red-800" },
  { name: "K-Pop", color: "from-purple-600 to-purple-800" },
  { name: "Podcast", color: "from-blue-600 to-blue-800" },
  { name: "Indie", color: "from-emerald-600 to-emerald-800" },
  { name: "Rock", color: "from-orange-600 to-orange-900" },
  { name: "Jazz", color: "from-yellow-600 to-yellow-800" },
];

const SearchPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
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

  React.useEffect(() => {
    if (initialQuery && !searched) {
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSearch = async (searchQuery?: string | React.MouseEvent) => {
    const q = typeof searchQuery === 'string' ? searchQuery : query;
    if (!q.trim()) return;

    if (typeof searchQuery === 'string') {
      setQuery(q);
      setSearchParams({ q });
    } else if (q !== initialQuery) {
      setSearchParams({ q });
    }

    setLoading(true);
    setSearched(true);

    try {
      // Use the global iTunes API we built in /ai/search
      const data = await api.post("/ai/search", { query: q.trim() });
      setResults(data?.songs || []);
      await fetchLikes();
    } catch (err) {
      toast.error("Search failed");
    }

    setLoading(false);
  };

  return (
    <div className="space-y-4 px-3 py-3 sm:px-5 sm:py-4 md:px-6 md:py-5 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Link to="/" className="text-muted-foreground hover:text-foreground p-1">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-base sm:text-lg font-bold flex-1 text-center">Search</h1>
        <div className="w-5" />
      </div>

      {/* Search input */}
      <div className="relative">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Search songs, artists, genres..."
          className="rounded-full bg-primary py-2 pl-4 pr-10 text-primary-foreground placeholder:text-primary-foreground/60 border-0 h-9 text-sm"
        />
        <button
          onClick={handleSearch}
          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-primary-foreground"
        >
          <Search className="h-3 w-3 text-primary" />
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      {searched && !loading && (
        <div>
          <h2 className="mb-3 text-lg font-bold">
            {results.length > 0 ? `${results.length} result${results.length > 1 ? "s" : ""}` : "No results found"}
          </h2>
          <div className="space-y-1">
            {results.map((song) => (
              <SongCard key={song._id || song.id} song={song} songs={results} isLiked={likedIds.has(song._id || song.id || '')} onLikeToggle={fetchLikes} variant="row" />
            ))}
          </div>
        </div>
      )}

      {!searched && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm sm:text-base font-bold">Browse Categories</h2>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {BROWSE_CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                onClick={() => handleSearch(cat.name)}
                className={`bg-gradient-to-br ${cat.color} h-16 sm:h-20 rounded-xl flex items-end p-2.5 text-left transition-transform hover:scale-105 active:scale-95`}
              >
                <span className="text-white text-xs sm:text-sm font-bold drop-shadow">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;