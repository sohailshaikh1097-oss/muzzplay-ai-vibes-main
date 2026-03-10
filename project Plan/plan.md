

# Muzzplay — AI-Powered Music Streaming Platform

## Overview
A full-stack music streaming web app with user authentication, AI-powered mood search, admin panel for content management, and a persistent music player. Built with React + Tailwind CSS on the frontend and Supabase (PostgreSQL, Auth, Storage, Edge Functions) on the backend.

---

## Phase 1: Foundation & Database Setup

### Database Schema
- **profiles** table: id, name, avatar_url (linked to auth.users)
- **user_roles** table: user_id, role (admin/user) — separate for security
- **songs** table: id, title, artist, audio_url, image_url, mood_tags, genre, duration, created_by
- **playlists** table: id, name, user_id, created_at
- **playlist_songs** table: playlist_id, song_id, position
- **liked_songs** table: user_id, song_id
- **recently_played** table: user_id, song_id, played_at

### Storage Buckets
- `songs` bucket for audio files
- `song-images` bucket for cover art
- `avatars` bucket for user profile images

### Auth & Security
- Supabase Auth with email/password signup and login
- Row-Level Security on all tables
- Admin role checking via secure `has_role()` function

---

## Phase 2: Core UI & Music Player

### Pages
- **Home Page**: Featured songs, trending tracks, genre sections, recently played
- **Search Page**: Text search with AI mood-based search toggle
- **Playlist Page**: View and manage playlists, add/remove songs
- **User Profile Page**: Display name, liked songs, playlists, edit profile
- **Login / Signup Pages**: Clean auth forms with validation

### Persistent Music Player (Bottom Bar)
- Always visible at bottom of screen
- Play/Pause, Next/Previous controls
- Seekable progress bar with time display
- Song artwork, title, and artist name
- Volume control
- Continuous playback across page navigation (global audio state via React Context)
- Audio streamed from Supabase Storage URLs

---

## Phase 3: User Features

- **Search songs** by title, artist, or genre
- **Like/Unlike songs** with real-time UI updates
- **Create playlists** and add/remove songs
- **Recently played** tracking — auto-logged when a song plays
- **User profile** with editable name and avatar

---

## Phase 4: AI Mood-Based Search

- Edge function using muzzplay-ai AI Gateway
- User types a natural language query like "songs for a rainy evening" or "upbeat workout music"
- AI detects the mood and maps it to mood tags
- Returns matching songs from the database based on mood_tags
- Results displayed in the search page with a special "AI picks" label

---

## Phase 5: Admin Panel

### Admin Routes (protected by role check)
- `/admin/login` — Admin login page
- `/admin/dashboard` — Admin overview with stats

### Admin Song Management
- Upload songs: audio file + cover image upload to Supabase Storage
- Set title, artist, genre, duration, mood tags
- Audio and image URLs saved to database automatically
- View all songs in a table with edit/delete actions
- Edit song metadata
- Delete songs (removes from storage and database)

### Admin User Management
- View all registered users
- Delete users

---

## Phase 6: Responsive Design & Polish

- Fully responsive layout for mobile, tablet, and desktop
- Dark theme with music-app aesthetic (dark backgrounds, accent colors)
- Smooth transitions and loading states
- Toast notifications for user actions
- Empty states for playlists, search results, etc.

