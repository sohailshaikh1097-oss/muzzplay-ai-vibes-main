import React, { useState, useRef } from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Volume1, Loader2 } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import { Slider } from "@/components/ui/slider";
import { getMediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

const formatTime = (s: number) => {
  if (!s || isNaN(s) || !isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

// ── Volume Popover Component ──────────────────────────────────────────────────
const VolumeControl: React.FC<{
  volume: number;
  setVolume: (v: number) => void;
  isMobile?: boolean;
}> = ({ volume, setVolume, isMobile = false }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  // Close when clicking outside
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  if (isMobile) {
    return (
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen(!open)}
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-all",
            "bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground",
            open && "bg-primary-foreground/30"
          )}
          aria-label="Volume"
        >
          <VolumeIcon className="h-3.5 w-3.5" />
        </button>
        {open && (
          <div className="absolute bottom-10 right-0 bg-card border border-border rounded-2xl shadow-2xl p-3 w-36 z-[100]">
            <p className="text-[10px] text-muted-foreground mb-2 font-medium">Volume</p>
            <div className="flex items-center gap-2">
              <VolumeX className="h-3 w-3 text-muted-foreground flex-shrink-0" />
              <Slider
                value={[volume]}
                max={1}
                step={0.01}
                onValueChange={([v]) => setVolume(v)}
                className="flex-1"
              />
              <Volume2 className="h-3 w-3 text-muted-foreground flex-shrink-0" />
            </div>
            <p className="text-center text-[10px] text-muted-foreground mt-1.5">
              {Math.round(volume * 100)}%
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative flex items-center gap-2">
      <button
        onClick={() => setVolume(volume > 0 ? 0 : 0.7)}
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full transition-all flex-shrink-0",
          "bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground"
        )}
        aria-label={volume === 0 ? "Unmute" : "Mute"}
      >
        <VolumeIcon className="h-3.5 w-3.5" />
      </button>
      <div className="w-20 lg:w-28">
        <Slider
          value={[volume]}
          max={1}
          step={0.01}
          onValueChange={([v]) => setVolume(v)}
        />
      </div>
      <span className="text-[10px] text-primary-foreground/60 w-6 text-right">
        {Math.round(volume * 100)}
      </span>
    </div>
  );
};

// ── Main Player ───────────────────────────────────────────────────────────────
export const MusicPlayer: React.FC = () => {
  const { currentSong, isPlaying, currentTime, duration, volume, togglePlay, nextSong, prevSong, seek, setVolume } = usePlayer();

  if (!currentSong) return null;

  const isLoading = isPlaying && currentTime === 0 && duration === 0;
  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <>
      {/* ══ MOBILE PLAYER ══════════════════════════════════════════════════════ */}
      <div className="fixed bottom-16 left-0 right-0 z-50 md:hidden px-2">
        <div className="bg-primary rounded-2xl shadow-2xl overflow-hidden">

          {/* Thin progress bar - tap to seek */}
          <div className="relative h-1 bg-primary-foreground/20 cursor-pointer"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              seek(ratio * (duration || 0));
            }}
          >
            <div
              className="absolute left-0 top-0 h-full bg-primary-foreground rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center px-3 py-2 gap-2">
            {/* Album art */}
            <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-xl bg-primary-foreground/20">
              {currentSong.image_url ? (
                <img
                  src={getMediaUrl(currentSong.image_url)}
                  alt={currentSong.title}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm">🎵</div>
              )}
            </div>

            {/* Song info */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-primary-foreground leading-tight">{currentSong.title}</p>
              <p className="truncate text-[10px] text-primary-foreground/70 leading-tight">{currentSong.artist}</p>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={prevSong} className="p-1 text-primary-foreground/70 hover:text-primary-foreground transition-colors">
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                onClick={togglePlay}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-foreground text-primary hover:scale-105 transition-transform shadow-lg"
              >
                {isLoading
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : isPlaying
                    ? <Pause className="h-3.5 w-3.5" />
                    : <Play className="h-3.5 w-3.5 ml-0.5" />
                }
              </button>

              <button onClick={nextSong} className="p-1 text-primary-foreground/70 hover:text-primary-foreground transition-colors">
                <SkipForward className="h-4 w-4" />
              </button>

              <VolumeControl volume={volume} setVolume={setVolume} isMobile />
            </div>
          </div>
        </div>
      </div>

      {/* ══ DESKTOP / TABLET PLAYER ════════════════════════════════════════════ */}
      <div className="hidden md:block fixed bottom-0 left-0 right-0 z-50">
        <div className="bg-primary">

          {/* Progress bar */}
          <div
            className="relative h-1 bg-primary-foreground/20 cursor-pointer group"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              seek(ratio * (duration || 0));
            }}
          >
            <div
              className="absolute left-0 top-0 h-full bg-primary-foreground rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
            {/* Scrubber dot */}
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-primary-foreground shadow-md opacity-0 group-hover:opacity-100 transition-opacity -ml-1.5"
              style={{ left: `${pct}%` }}
            />
          </div>

          <div className="flex items-center px-5 py-2.5 gap-4">

            {/* Left: song info */}
            <div className="flex items-center gap-3 min-w-0 w-[30%]">
              <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-xl bg-primary-foreground/20 shadow">
                {currentSong.image_url ? (
                  <img
                    src={getMediaUrl(currentSong.image_url)}
                    alt={currentSong.title}
                    className="h-full w-full object-cover"
                    loading="eager"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg">🎵</div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary-foreground">{currentSong.title}</p>
                <p className="truncate text-xs text-primary-foreground/70">{currentSong.artist}</p>
              </div>
            </div>

            {/* Center: controls + time */}
            <div className="flex-1 flex flex-col items-center gap-1">
              <div className="flex items-center gap-4">
                <button onClick={prevSong}
                  className="text-primary-foreground/70 hover:text-primary-foreground transition-colors hover:scale-110">
                  <SkipBack className="h-5 w-5" />
                </button>

                <button onClick={togglePlay}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground text-primary hover:scale-110 transition-transform shadow-lg">
                  {isLoading
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : isPlaying
                      ? <Pause className="h-4 w-4" />
                      : <Play className="h-4 w-4 ml-0.5" />
                  }
                </button>

                <button onClick={nextSong}
                  className="text-primary-foreground/70 hover:text-primary-foreground transition-colors hover:scale-110">
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>
              <p className="text-[10px] text-primary-foreground/50 tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </p>
            </div>

            {/* Right: volume */}
            <div className="flex items-center justify-end w-[30%]">
              <VolumeControl volume={volume} setVolume={setVolume} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};