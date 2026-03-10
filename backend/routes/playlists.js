import express from 'express';
import { Playlist } from '../models/Playlist.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(401).json({ error: 'No token' });
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_for_dev');
        req.user = decoded.user;
        next();
    } catch (err) { res.status(401).json({ error: 'Invalid token' }); }
};

router.get('/', authMiddleware, async (req, res) => {
    try {
        const pl = await Playlist.find({ user_id: req.user.id }).sort({ createdAt: -1 });
        res.json(pl);
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

router.post('/', authMiddleware, async (req, res) => {
    try {
        const pl = await Playlist.create({ name: req.body.name, user_id: req.user.id });
        res.json(pl);
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await Playlist.findOneAndDelete({ _id: req.params.id, user_id: req.user.id });
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

router.get('/:id/songs', authMiddleware, async (req, res) => {
    try {
        const pl = await Playlist.findOne({ _id: req.params.id, user_id: req.user.id }).populate('songs.song_id');
        if (!pl) return res.status(404).json({ error: 'Not found' });
        // Return just the songs formatted
        const formattedSongs = pl.songs.map(s => s.song_id).filter(Boolean);
        res.json(formattedSongs);
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

router.post('/:id/songs', authMiddleware, async (req, res) => {
    try {
        const pl = await Playlist.findOne({ _id: req.params.id, user_id: req.user.id });
        if (!pl) return res.status(404).json({ error: 'Not found' });
        const { song_id } = req.body;
        // Add if not already present
        if (!pl.songs.find(s => s.song_id.toString() === song_id)) {
            pl.songs.push({ song_id, position: pl.songs.length });
            await pl.save();
        }
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

router.delete('/:id/songs/:songId', authMiddleware, async (req, res) => {
    try {
        const pl = await Playlist.findOne({ _id: req.params.id, user_id: req.user.id });
        if (!pl) return res.status(404).json({ error: 'Not found' });
        pl.songs = pl.songs.filter(s => s.song_id.toString() !== req.params.songId);
        await pl.save();
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Server err' }); }
});

export default router;
