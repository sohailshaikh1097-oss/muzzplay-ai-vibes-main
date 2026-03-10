import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Song } from '../models/Song.js';
import { LikedSong } from '../models/LikedSong.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = file.fieldname === 'audio' ? 'uploads/audio' : 'uploads/images';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Get all songs
router.get('/', async (req, res) => {
    try {
        const songs = await Song.find().sort({ createdAt: -1 });
        res.json(songs);
    } catch (err) {
        res.status(500).json({ error: 'Server error fetching songs' });
    }
});

// Search songs
router.get('/search', async (req, res) => {
    try {
        const query = req.query.q;
        if (!query) return res.json([]);
        const regex = new RegExp(query, 'i');
        const songs = await Song.find({
            $or: [
                { title: { $regex: regex } },
                { artist: { $regex: regex } },
                { genre: { $regex: regex } }
            ]
        }).limit(20);
        res.json(songs);
    } catch (err) {
        res.status(500).json({ error: 'Search failed' });
    }
});

// Upload a new song (Admin only, handled via logic or middleware in real app)
router.post('/upload', upload.fields([{ name: 'audio', maxCount: 1 }, { name: 'image', maxCount: 1 }]), async (req, res) => {
    try {
        const { title, artist, genre, mood_tags, duration, created_by } = req.body;

        if (!req.files || !req.files['audio']) {
            return res.status(400).json({ error: 'Audio file is required' });
        }

        const audioParam = req.files['audio'][0];
        const imageParam = req.files['image'] ? req.files['image'][0] : null;

        // Convert local path to a URL accessible path
        const audio_url = `/uploads/audio/${audioParam.filename}`;
        const image_url = imageParam ? `/uploads/images/${imageParam.filename}` : null;

        // Parse mood tags assuming they might come as a comma separated string
        let parsedTags = [];
        if (mood_tags) {
            if (typeof mood_tags === 'string') {
                parsedTags = mood_tags.split(',').map(t => t.trim());
            } else if (Array.isArray(mood_tags)) {
                parsedTags = mood_tags;
            }
        }

        const newSong = new Song({
            title,
            artist,
            genre,
            mood_tags: parsedTags,
            audio_url,
            image_url,
            duration: duration || 0,
            created_by
        });

        await newSong.save();
        res.status(201).json(newSong);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to upload song' });
    }
});

// Delete a song
router.delete('/:id', async (req, res) => {
    try {
        const song = await Song.findById(req.params.id);
        if (!song) return res.status(404).json({ error: 'Song not found' });

        // Delete files
        if (song.audio_url && fs.existsSync(path.join('.', song.audio_url))) {
            fs.unlinkSync(path.join('.', song.audio_url));
        }
        if (song.image_url && fs.existsSync(path.join('.', song.image_url))) {
            fs.unlinkSync(path.join('.', song.image_url));
        }

        await Song.findByIdAndDelete(req.params.id);
        res.json({ message: 'Song deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete song' });
    }
});

// Update a song
router.put('/:id', async (req, res) => {
    try {
        const { title, artist, genre, mood_tags } = req.body;
        let parsedTags = [];
        if (mood_tags) {
            if (typeof mood_tags === 'string') {
                parsedTags = mood_tags.split(',').map(t => t.trim());
            } else if (Array.isArray(mood_tags)) {
                parsedTags = mood_tags;
            }
        }

        const updated = await Song.findByIdAndUpdate(req.params.id, {
            title, artist, genre, mood_tags: parsedTags
        }, { new: true });

        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update song' });
    }
});

export default router;
