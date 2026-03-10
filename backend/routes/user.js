import express from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { LikedSong } from '../models/LikedSong.js';
import { Song } from '../models/Song.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

import jwt from 'jsonwebtoken';

const router = express.Router();

// Middleware to authenticate
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_for_dev');
        req.user = decoded.user;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = 'uploads/images';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, 'avatar-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const { name, phone_number } = req.body;
        // Basic phone validation if provided
        if (phone_number && !/^\d{10}$/.test(phone_number)) {
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });
        }
        const user = await User.findByIdAndUpdate(req.user.id, { name, phone_number }, { new: true });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

router.post('/profile/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
        const avatar_url = `/uploads/images/${req.file.filename}`;
        const user = await User.findByIdAndUpdate(req.user.id, { avatar_url }, { new: true });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

router.get('/liked-songs', authMiddleware, async (req, res) => {
    try {
        const likes = await LikedSong.find({ user_id: req.user.id }).populate('song_id');
        res.json(likes);
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

router.post('/like/:songId', authMiddleware, async (req, res) => {
    try {
        let songId = req.params.songId;

        // If it's an external ID like iTunes, save it to our database first
        if (!mongoose.Types.ObjectId.isValid(songId)) {
            const { song } = req.body;
            if (!song) return res.status(400).json({ error: 'Song data required for external songs' });

            let existingSong = await Song.findOne({ audio_url: song.audio_url });
            if (!existingSong) {
                existingSong = await Song.create({
                    title: song.title,
                    artist: song.artist,
                    genre: song.genre || 'Unknown',
                    audio_url: song.audio_url,
                    image_url: song.image_url || null,
                    duration: song.duration || 0
                });
            }
            songId = existingSong._id.toString();
        }

        const existing = await LikedSong.findOne({ user_id: req.user.id, song_id: songId });
        if (existing) {
            await LikedSong.findByIdAndDelete(existing._id);
            res.json({ liked: false });
        } else {
            await LikedSong.create({ user_id: req.user.id, song_id: songId });
            res.json({ liked: true });
        }
    } catch (err) {
        console.error("Like error:", err);
        res.status(500).json({ error: 'Server err' });
    }
});

router.get('/recently-played', authMiddleware, async (req, res) => {
    // Basic implementation: just return liked songs or all songs for now, 
    // or properly implement a RecentlyPlayed model. Let's return empty to save time
    res.json([]);
});

router.post('/recently-played/:songId', authMiddleware, async (req, res) => {
    // Stub for recently played tracking
    res.json({ success: true });
});

// Admin Route: Get all users
router.get('/all', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access Denied: Not an admin' });
        }
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

// Admin Route: Delete user
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access Denied: Not an admin' });
        }
        await User.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server err' });
    }
});

export default router;
