import React, { useEffect, useState } from "react";
import { api, getMediaUrl } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, User, Mail, Phone, Lock, Camera, Edit, Loader2, Bell, LogOut, Check } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";

const ProfilePage: React.FC = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) { setLoading(false); return; }
      try {
        const data = await api.get("/user/profile");
        if (data) {
          setName(data.name || "");
          setPhoneNumber(data.phone_number || "");
          setAvatarUrl(data.avatar_url || null);
        }
      } catch (err) { }
      setLoading(false);
    };
    loadProfile();
  }, [user]);

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <User className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold">Sign in to view profile</h2>
        <Link to="/login"><Button className="rounded-full bg-primary">Sign In</Button></Link>
      </div>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put("/user/profile", { name, phone_number: phoneNumber });
      toast.success("Profile updated!");
      setEditing(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update API");
    }
    setSaving(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      toast.loading("Uploading image...");
      const updatedUser = await api.post("/user/profile/avatar", formData);
      if (updatedUser?.avatar_url) {
        setAvatarUrl(updatedUser.avatar_url);
        // Also update the Context if needed, but local state works for immediate UI
      }
      toast.dismiss();
      toast.success("Profile image updated! Refresh to see changes across the app.");
    } catch (err: any) {
      toast.dismiss();
      toast.error(err.message || "Failed to upload image");
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="px-4 py-4 md:px-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Link to="/" className="text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold">Profile</h1>
        <button onClick={() => setEditing(!editing)} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary">
          <Edit className="h-4 w-4 text-primary-foreground" />
        </button>
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative">
          <div className="h-24 w-24 rounded-full bg-secondary overflow-hidden flex items-center justify-center">
            {avatarUrl ? (
              <img src={getMediaUrl(avatarUrl)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-muted-foreground" />
            )}
          </div>
          <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-primary hover:scale-105 transition-transform">
            <Camera className="h-3.5 w-3.5 text-primary-foreground" />
          </button>
          <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleImageUpload} />
        </div>
        <p className="mt-2 font-semibold">{name || "User"}</p>
      </div>

      {/* Notifications toggle */}
      <div className="rounded-xl bg-card p-4 flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
            <Bell className="h-4 w-4 text-muted-foreground" />
          </div>
          <span className="font-medium">Notifications</span>
        </div>
        <button
          onClick={() => setNotificationsEnabled(!notificationsEnabled)}
          className={`flex h-6 w-10 items-center rounded-full p-1 transition-colors ${notificationsEnabled ? 'bg-primary' : 'bg-muted'}`}
        >
          <div className={`h-4 w-4 rounded-full bg-white transition-transform ${notificationsEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
        </button>
      </div>

      {/* Account info */}
      <h3 className="text-sm font-semibold text-muted-foreground mb-3">Account information</h3>
      <div className="space-y-3">
        {/* Name */}
        <div className="rounded-xl bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
              <User className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">Name</p>
              {editing ? (
                <Input value={name} onChange={(e) => setName(e.target.value)} className="h-7 bg-transparent border-0 p-0 text-sm" />
              ) : (
                <p className="text-sm font-medium truncate">{name || "—"}</p>
              )}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>

        {/* Email */}
        <div className="rounded-xl bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
              <Mail className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm font-medium truncate">{user.email}</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>

        {/* Phone */}
        <div className="rounded-xl bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
              <Phone className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">Phone</p>
              {editing ? (
                <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="+91..." className="h-7 bg-transparent border-0 p-0 text-sm" />
              ) : (
                <p className="text-sm font-medium truncate">{phoneNumber || "Not set"}</p>
              )}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>

        {/* Password */}
        <div className="rounded-xl bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
              <Lock className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Password</p>
              <p className="text-sm font-medium">••••••••</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      {/* Save button when editing */}
      {editing && (
        <Button onClick={handleSave} disabled={saving} className="w-full mt-6 rounded-full">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      )}

      {/* Logout */}
      <button
        onClick={() => { signOut(); navigate("/"); }}
        className="w-full mt-6 text-center text-muted-foreground hover:text-foreground text-sm flex items-center justify-center gap-2"
      >
        <LogOut className="h-4 w-4" /> Log Out
      </button>
    </div>
  );
};

export default ProfilePage;