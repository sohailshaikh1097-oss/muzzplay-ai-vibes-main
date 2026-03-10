import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { SongCard } from "@/components/songs/SongCard";
import { ChevronLeft, Heart, Loader2 } from "lucide-react";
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

const FavouritesPage: React.FC = () => {
  const { user } = useAuth();
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      const data = await api.get("/user/liked-songs");
      const songs = data?.map((d: any) => d.song_id).filter(Boolean) || [];
      setLikedSongs(songs);
      setLikedIds(new Set(songs.map((s: Song) => s._id || s.id || '')));
    } catch (err) { }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <Heart className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold">Sign in to see favourites</h2>
        <Link to="/login"><Button className="rounded-full bg-primary">Sign In</Button></Link>
      </div>
    );
  }

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="px-4 py-4 md:px-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold flex-1 text-center">Favourite</h1>
        <div className="w-5" />
      </div>

      {likedSongs.length === 0 ? (
        <p className="text-center text-muted-foreground mt-12">No liked songs yet. Start exploring and like some tracks!</p>
      ) : (
        <>
          <p className="text-sm font-semibold text-muted-foreground mb-4">This Month</p>
          <div className="space-y-1">
            {likedSongs.map((song) => (
              <SongCard key={song._id || song.id} song={song} songs={likedSongs} isLiked={likedIds.has(song._id || song.id || '')} onLikeToggle={fetchData} variant="row" />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default FavouritesPage;