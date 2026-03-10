import React from "react";
import { Play, Pause, Heart, MoreVertical } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { useAuth } from "@/contexts/AuthContext";
import { api, getMediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

type Song = {
  _id?: string;
  id?: string;
  title: string;
  artist: string;
  genre?: string | null;
  audio_url: string;
  image_url?: string | null;
};

interface SongCardProps {
  song: Song;
  songs: Song[];
  isLiked?: boolean;
  onLikeToggle?: () => void;
  variant?: "card" | "row";
}

export const SongCard: React.FC<SongCardProps> = ({ song, songs, isLiked, onLikeToggle, variant = "card" }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const { user } = useAuth();
  const songId = song._id || song.id || '';
  const isActive = !!(currentSong && (currentSong._id || currentSong.id) === songId);

  const handlePlay = () => {
    if (isActive) { togglePlay(); } else { playSong(song, songs); }
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await api.post(`/user/like/${song._id || song.id}`, { song });
      onLikeToggle?.();
    } catch (err) {
      console.error("Failed to toggle like", err);
    }
  };

  if (variant === "row") {
    return (
      <div
        onClick={handlePlay}
        className={cn(
          "group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-card",
          isActive && "bg-card"
        )}
      >
        <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-secondary">
          {song.image_url ? (
            <img src={getMediaUrl(song.image_url)} alt={song.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm">🎵</div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
            {isActive && isPlaying ? <Pause className="h-4 w-4 text-white" /> : <Play className="h-4 w-4 text-white ml-0.5" />}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm font-medium", isActive && "text-primary")}>{song.title}</p>
          <p className="truncate text-xs text-muted-foreground">{song.artist}</p>
        </div>
        {user && (
          <button onClick={handleLike} className="transition-colors">
            <Heart className={cn("h-5 w-5", isLiked ? "fill-primary text-primary" : "text-muted-foreground hover:text-primary")} />
          </button>
        )}
        <MoreVertical className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  }

  return (
    <div
      onClick={handlePlay}
      className="group cursor-pointer rounded-xl bg-card p-2 transition-all hover:bg-secondary/60"
    >
      <div className="relative mb-2 aspect-square overflow-hidden rounded-lg bg-secondary">
        {song.image_url ? (
          <img src={getMediaUrl(song.image_url)} alt={song.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl">🎵</div>
        )}
        <button
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition-all group-hover:opacity-100 hover:scale-105"
          onClick={(e) => { e.stopPropagation(); handlePlay(); }}
        >
          {isActive && isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
        </button>
        {user && (
          <button
            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100"
            onClick={handleLike}
          >
            <Heart className={cn("h-4 w-4", isLiked ? "fill-primary text-primary" : "text-white")} />
          </button>
        )}
      </div>
      <p className={cn("truncate text-xs font-medium", isActive && "text-primary")}>{song.title}</p>
      <p className="truncate text-[10px] text-muted-foreground">{song.artist}</p>
    </div>
  );
};