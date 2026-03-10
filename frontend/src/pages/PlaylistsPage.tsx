import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { SongCard } from "@/components/songs/SongCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, ListMusic, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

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

type Playlist = {
  _id: string;
  id?: string;
  name: string;
  user_id: string;
};

const PlaylistsPage: React.FC = () => {
  const { user } = useAuth();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [playlistSongs, setPlaylistSongs] = useState<Song[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  const fetchPlaylists = async () => {
    if (!user) return;
    try {
      const data = await api.get("/playlists");
      setPlaylists(data || []);
    } catch (err) { }
    setLoading(false);
  };

  const fetchPlaylistSongs = async (playlistId: string) => {
    try {
      const data = await api.get(`/playlists/${playlistId}/songs`);
      setPlaylistSongs(data || []);
    } catch (err) { }
  };

  const fetchLikes = async () => {
    if (!user) return;
    try {
      const data = await api.get("/user/liked-songs");
      setLikedIds(new Set(data?.map((l: any) => l.song_id?._id || l.song_id) || []));
    } catch (err) { }
  };

  useEffect(() => {
    if (user) { fetchPlaylists(); fetchLikes(); }
    else { setLoading(false); }
  }, [user]);

  useEffect(() => { if (selectedPlaylist) fetchPlaylistSongs(selectedPlaylist._id || selectedPlaylist.id || ''); }, [selectedPlaylist]);

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <ListMusic className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Sign in to see playlists</h2>
        <Link to="/login"><Button>Sign In</Button></Link>
      </div>
    );
  }

  const createPlaylist = async () => {
    if (!newName.trim()) return;
    try {
      await api.post("/playlists", { name: newName.trim() });
      toast.success("Playlist created!");
      setNewName("");
      fetchPlaylists();
    } catch (err: any) {
      toast.error(err.message || "Failed");
    }
  };

  const deletePlaylist = async (id: string) => {
    try {
      await api.delete(`/playlists/${id}`);
      if ((selectedPlaylist?._id || selectedPlaylist?.id) === id) { setSelectedPlaylist(null); setPlaylistSongs([]); }
      toast.success("Playlist deleted");
      fetchPlaylists();
    } catch (err: any) {
      toast.error(err.message || "Failed");
    }
  };

  const removeSong = async (songId: string) => {
    if (!selectedPlaylist) return;
    try {
      await api.delete(`/playlists/${selectedPlaylist._id || selectedPlaylist.id}/songs/${songId}`);
      toast.success("Song removed");
      fetchPlaylistSongs(selectedPlaylist._id || selectedPlaylist.id || '');
    } catch (err: any) {
      toast.error("Failed to remove");
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="flex h-full flex-col gap-6 px-4 py-6 md:flex-row md:px-8">
      <div className="w-full space-y-4 md:w-72">
        <h1 className="text-2xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Playlists</h1>
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New playlist name" className="bg-secondary border-border" onKeyDown={(e) => e.key === "Enter" && createPlaylist()} />
          <Button size="icon" onClick={createPlaylist}><Plus className="h-4 w-4" /></Button>
        </div>
        <div className="space-y-1">
          {playlists.map((pl) => (
            <div key={pl._id || pl.id} onClick={() => setSelectedPlaylist(pl)}
              className={`group flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 transition-colors ${(selectedPlaylist?._id || selectedPlaylist?.id) === (pl._id || pl.id) ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/50"}`}>
              <div className="flex items-center gap-2 min-w-0">
                <ListMusic className="h-4 w-4 flex-shrink-0" />
                <span className="truncate text-sm">{pl.name}</span>
              </div>
              <button onClick={(e) => { e.stopPropagation(); deletePlaylist(pl._id || pl.id || ''); }} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {playlists.length === 0 && <p className="px-3 text-sm text-muted-foreground">No playlists yet</p>}
        </div>
      </div>
      <div className="flex-1">
        {selectedPlaylist ? (
          <div>
            <h2 className="mb-4 text-xl font-semibold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{selectedPlaylist.name}</h2>
            {playlistSongs.length === 0 ? (
              <p className="text-muted-foreground">No songs in this playlist. Search for songs and add them!</p>
            ) : (
              <div className="space-y-1">
                {playlistSongs.map((song) => (
                  <div key={song._id || song.id} className="flex items-center gap-2">
                    <div className="flex-1"><SongCard song={song} songs={playlistSongs} isLiked={likedIds.has(song._id || song.id || '')} onLikeToggle={fetchLikes} variant="row" /></div>
                    <button onClick={() => removeSong(song._id || song.id || '')} className="text-muted-foreground hover:text-destructive transition-colors p-2"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">Select a playlist or create a new one</div>
        )}
      </div>
    </div>
  );
};

export default PlaylistsPage;
