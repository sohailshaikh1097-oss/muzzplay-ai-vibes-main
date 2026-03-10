import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Upload, Trash2, Edit, Music, Users, Loader2, Shield, LogOut } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";

type Song = {
  id: string;
  title: string;
  artist: string;
  genre: string | null;
  mood_tags: string[] | null;
  audio_url: string;
  image_url: string | null;
  duration: number | null;
  created_at: string;
};

const MOOD_OPTIONS = ["happy", "sad", "energetic", "chill", "romantic", "angry", "melancholic", "upbeat", "focus", "party"];

const AdminDashboard: React.FC = () => {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [songs, setSongs] = useState<Song[]>([]);
  const [users, setUsers] = useState<{ _id: string; name: string; email: string; role: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload form
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState("");
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editArtist, setEditArtist] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editMoodTags, setEditMoodTags] = useState<string[]>([]);

  const fetchSongs = async () => {
    try {
      const data = await api.get("/songs");
      setSongs(data || []);
    } catch (err) {
      toast.error("Failed to load songs");
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await api.get("/user/all");
      setUsers(data || []);
    } catch (err) {
      console.log(err);
      toast.error("Failed to load users");
    }
  };

  useEffect(() => {
    if (isAdmin) {
      Promise.all([fetchSongs(), fetchUsers()]).then(() => setLoading(false));
    }
  }, [isAdmin]);

  if (authLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user || !isAdmin) return <Navigate to="/admin/login" replace />;

  const uploadSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) { toast.error("Please select an audio file"); return; }
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("artist", artist);
      formData.append("genre", genre);
      if (moodTags.length > 0) formData.append("mood_tags", moodTags.join(','));
      formData.append("audio", audioFile);
      if (imageFile) formData.append("image", imageFile);

      let duration = 0;
      try {
        const audio = new Audio(URL.createObjectURL(audioFile));
        await new Promise<void>((resolve) => {
          audio.addEventListener("loadedmetadata", () => { duration = Math.round(audio.duration); resolve(); });
          audio.addEventListener("error", () => resolve());
        });
      } catch { }
      formData.append("duration", duration.toString());
      if (user) formData.append("created_by", user.id);

      await api.post("/songs/upload", formData);

      toast.success("Song uploaded successfully!");
      setTitle(""); setArtist(""); setGenre(""); setMoodTags([]);
      setAudioFile(null); setImageFile(null);
      fetchSongs();
    } catch (err: any) {
      toast.error("Upload failed: " + (err.message || "Unknown error"));
    }
    setUploading(false);
  };

  const deleteSong = async (song: Song) => {
    try {
      await api.delete(`/songs/${song.id}`);
      toast.success("Song deleted");
      fetchSongs();
    } catch (err: any) {
      toast.error("Delete failed: " + err.message);
    }
  };

  const startEdit = (song: Song) => {
    setEditingSong(song);
    setEditTitle(song.title);
    setEditArtist(song.artist);
    setEditGenre(song.genre || "");
    setEditMoodTags(song.mood_tags || []);
  };

  const saveEdit = async () => {
    if (!editingSong) return;
    try {
      await api.put(`/songs/${editingSong.id}`, {
        title: editTitle, artist: editArtist, genre: editGenre || null,
        mood_tags: editMoodTags.length > 0 ? editMoodTags : null,
      });
      toast.success("Song updated");
      setEditingSong(null);
      fetchSongs();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/user/${userId}`);
      toast.success("User deleted successfully");
      fetchUsers();
    } catch (err: any) {
      toast.error("Failed to delete user: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-destructive" />
          <h1 className="text-xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span><Music className="mr-1 inline h-4 w-4" />{songs.length} songs</span>
          <span><Users className="mr-1 inline h-4 w-4" />{users.length} users</span>
          <Button variant="ghost" size="icon" onClick={() => { signOut(); navigate("/"); }} className="text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="p-6">
        <Tabs defaultValue="upload">
          <TabsList className="mb-6">
            <TabsTrigger value="upload">Upload Song</TabsTrigger>
            <TabsTrigger value="songs">Manage Songs</TabsTrigger>
            <TabsTrigger value="users">Manage Users</TabsTrigger>
          </TabsList>

          <TabsContent value="upload">
            <form onSubmit={uploadSong} className="max-w-lg space-y-4">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Artist *</Label>
                <Input value={artist} onChange={(e) => setArtist(e.target.value)} required className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Genre</Label>
                <Input value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="pop, rock, jazz..." className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Mood Tags</Label>
                <div className="flex flex-wrap gap-2">
                  {MOOD_OPTIONS.map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setMoodTags((prev) => prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood])}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${moodTags.includes(mood) ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                    >
                      {mood}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Audio File *</Label>
                <Input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} className="bg-secondary border-border" />
              </div>
              <div className="space-y-2">
                <Label>Cover Image</Label>
                <Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="bg-secondary border-border" />
              </div>
              <Button type="submit" disabled={uploading} className="gap-2">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Upload Song
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="songs">
            {editingSong && (
              <div className="mb-6 rounded-lg border border-border bg-card p-4 space-y-3">
                <h3 className="font-semibold">Editing: {editingSong.title}</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Title</Label><Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="bg-secondary border-border" /></div>
                  <div><Label>Artist</Label><Input value={editArtist} onChange={(e) => setEditArtist(e.target.value)} className="bg-secondary border-border" /></div>
                  <div><Label>Genre</Label><Input value={editGenre} onChange={(e) => setEditGenre(e.target.value)} className="bg-secondary border-border" /></div>
                </div>
                <div>
                  <Label>Mood Tags</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {MOOD_OPTIONS.map((mood) => (
                      <button key={mood} type="button"
                        onClick={() => setEditMoodTags((prev) => prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood])}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${editMoodTags.includes(mood) ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                      >{mood}</button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={saveEdit}>Save Changes</Button>
                  <Button variant="ghost" onClick={() => setEditingSong(null)}>Cancel</Button>
                </div>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Artist</TableHead>
                  <TableHead>Genre</TableHead>
                  <TableHead>Mood Tags</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {songs.map((song) => (
                  <TableRow key={song.id}>
                    <TableCell className="font-medium">{song.title}</TableCell>
                    <TableCell>{song.artist}</TableCell>
                    <TableCell>{song.genre || "—"}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(song.mood_tags || []).map((tag) => (
                          <span key={tag} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{tag}</span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => startEdit(song)}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteSong(song)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="users">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.role === 'admin' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
                        {u.role}
                      </span>
                    </TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => deleteUser(u._id)} disabled={u.role === 'admin'} className="text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
