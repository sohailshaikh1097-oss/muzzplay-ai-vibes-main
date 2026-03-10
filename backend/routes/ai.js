import express from 'express';
import { Song } from '../models/Song.js';

const router = express.Router();

router.post('/search', async (req, res) => {
    try {
        const { query } = req.body;
        if (!query || !query.trim()) {
            return res.status(400).json({ error: 'Query is required' });
        }

        const q = query.trim();

        // 1️⃣ First, search our own MongoDB library (full songs, uploaded by admin)
        const regex = new RegExp(q, 'i');
        const localSongs = await Song.find({
            $or: [
                { title: { $regex: regex } },
                { artist: { $regex: regex } },
                { genre: { $regex: regex } },
                { mood_tags: { $in: [regex] } }
            ]
        }).limit(10);

        // 2️⃣ Then, fetch iTunes previews (30-sec) as supplementary content
        let itunesSongs = [];
        try {
            const response = await fetch(
                `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=20&country=IN`
            );
            const data = await response.json();

            itunesSongs = (data.results || [])
                .filter(track => track.previewUrl)
                .map(track => ({
                    _id: `itunes_${track.trackId}`,
                    id: `itunes_${track.trackId}`,
                    title: track.trackName,
                    artist: track.artistName,
                    genre: track.primaryGenreName,
                    audio_url: track.previewUrl,
                    image_url: track.artworkUrl100?.replace('100x100bb', '600x600bb'),
                    mood_tags: [q],
                    isPreview: true,
                    duration: track.trackTimeMillis ? Math.round(track.trackTimeMillis / 1000) : 30
                }));
        } catch (fetchErr) {
            console.warn('iTunes fetch failed, using local only:', fetchErr.message);
        }

        // 3️⃣ Merge: local songs first (full songs), then iTunes previews
        const localFormatted = localSongs.map(s => ({
            _id: s._id,
            id: s._id,
            title: s.title,
            artist: s.artist,
            genre: s.genre,
            audio_url: s.audio_url,
            image_url: s.image_url,
            mood_tags: s.mood_tags,
            isPreview: false
        }));

        // Deduplicate iTunes songs that match local songs by title+artist
        const localKeys = new Set(localFormatted.map(s => `${s.title}|${s.artist}`.toLowerCase()));
        const filteredItunes = itunesSongs.filter(s =>
            !localKeys.has(`${s.title}|${s.artist}`.toLowerCase())
        );

        const songs = [...localFormatted, ...filteredItunes];

        res.json({ songs });
    } catch (err) {
        console.error('AI search error:', err);
        res.status(500).json({ error: 'Failed to perform AI search' });
    }
});

export default router;
