import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from "react";
import { api, getMediaUrl } from "@/lib/api";
import { useAuth } from "./AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

type Song = {
  _id?: string;
  id?: string;
  title: string;
  artist: string;
  genre?: string | null;
  audio_url: string;
  image_url?: string | null;
};

interface PlayerContextType {
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playSong: (song: Song, queue?: Song[]) => void;
  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.7);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = 0.7;
    audio.preload = 'auto';          // pre-buffer as soon as src is set
    audio.crossOrigin = 'anonymous'; // avoid CORS issues with external URLs
    audio.addEventListener("timeupdate", () => setCurrentTime(audio.currentTime));
    audio.addEventListener("loadedmetadata", () => setDuration(audio.duration));
    audio.addEventListener("durationchange", () => {
      if (audio.duration && !isNaN(audio.duration)) setDuration(audio.duration);
    });
    audioRef.current = audio;
    return () => { audio.pause(); audio.src = ""; };
  }, []);


  const logPlay = async (songId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await api.post(`/user/recently-played/${songId}`, {});
      }
    } catch (err) {
      console.error(err);
    }
  };

  const playSong = useCallback((song: Song, newQueue?: Song[]) => {
    if (!user) {
      const plays = parseInt(localStorage.getItem("guestPlays") || "0");
      if (plays >= 2) {
        setShowLimitModal(true);
        return;
      }
      localStorage.setItem("guestPlays", (plays + 1).toString());
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (newQueue) setQueue(newQueue);
    setCurrentSong(song);
    setCurrentTime(0);
    setDuration(0);

    const url = getMediaUrl(song.audio_url);

    // Swap src and immediately trigger load + play
    audio.pause();
    audio.src = url;
    audio.load();

    // Play as soon as enough data is buffered
    const tryPlay = () => {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch((e) => {
            // Autoplay blocked – retry on next user interaction
            console.warn('Autoplay blocked:', e);
            setIsPlaying(false);
          });
      }
    };

    // canplay fires as soon as a few frames are buffered (much faster than canplaythrough)
    audio.addEventListener('canplay', tryPlay, { once: true });

    logPlay(song._id || song.id || '');
  }, [user]);

  // Update ended handler when queue/currentSong changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      const idx = queue.findIndex((s) => (s._id || s.id) === (currentSong?._id || currentSong?.id));
      if (idx >= 0 && idx < queue.length - 1) {
        const next = queue[idx + 1];
        playSong(next, queue);
      } else {
        setIsPlaying(false);
      }
    };
    audio.removeEventListener("ended", handleEnded);
    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, [queue, currentSong, playSong]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (isPlaying) { audio.pause(); } else { audio.play(); }
    setIsPlaying(!isPlaying);
  }, [isPlaying, currentSong]);

  const nextSong = useCallback(() => {
    const idx = queue.findIndex((s) => (s._id || s.id) === (currentSong?._id || currentSong?.id));
    if (idx >= 0 && idx < queue.length - 1) playSong(queue[idx + 1], queue);
  }, [queue, currentSong, playSong]);

  const prevSong = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    const idx = queue.findIndex((s) => (s._id || s.id) === (currentSong?._id || currentSong?.id));
    if (idx > 0) playSong(queue[idx - 1], queue);
  }, [queue, currentSong, playSong]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) audioRef.current.currentTime = time;
  }, []);

  const setVolume = useCallback((vol: number) => {
    setVolumeState(vol);
    if (audioRef.current) audioRef.current.volume = vol;
  }, []);

  return (
    <PlayerContext.Provider value={{ currentSong, queue, isPlaying, currentTime, duration, volume, playSong, togglePlay, nextSong, prevSong, seek, setVolume }}>
      {children}

      <Dialog open={showLimitModal} onOpenChange={setShowLimitModal}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center text-primary">Free Limit Reached 🎶</DialogTitle>
            <DialogDescription className="text-center text-base pt-2 text-muted-foreground">
              You've enjoyed your 2 free demo songs! Sign in or create a free account to listen to unlimited music, save your favourites, and discover new vibes.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-4 text-center">
            <div className="rounded-2xl bg-secondary/50 p-4">
              <p className="font-semibold text-foreground mb-1">Unlock Everything</p>
              <p className="text-sm text-muted-foreground">Unlimited skips • High quality audio • Ad-free</p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-col gap-2">
            <Link to="/signup" className="w-full" onClick={() => setShowLimitModal(false)}>
              <Button className="w-full rounded-full h-12 text-lg font-bold">Sign Up Free</Button>
            </Link>
            <p className="text-xs text-center text-muted-foreground mt-2">
              Already have an account? <Link to="/login" className="text-primary hover:underline font-medium" onClick={() => setShowLimitModal(false)}>Log in</Link>
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
};
