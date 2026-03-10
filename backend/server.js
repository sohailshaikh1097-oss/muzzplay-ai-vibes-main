import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import songRoutes from './routes/songs.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';
import playlistRoutes from './routes/playlists.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/muzzplay';

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// ── Static: uploaded audio / images ──────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── API Routes (these MUST come before the catch-all) ────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/songs', songRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/user', userRoutes);
app.use('/api/playlists', playlistRoutes);

// ── Serve React frontend ──────────────────────────────────────────────────────
const frontendDist = path.join(__dirname, '../frontend/dist');

if (fs.existsSync(frontendDist)) {
    // Production: serve the built frontend
    app.use(express.static(frontendDist));

    // SPA fallback: for ANY non-API route, return index.html
    // This makes refresh work on /search, /profile, /favourites, etc.
    app.get(/^(.*)$/, (req, res) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.sendFile(path.resolve(frontendDist, 'index.html'));
    });

    console.log('Serving React frontend from:', frontendDist);
} else {
    // Development: Vite dev server is running on port 8081
    // SPA fallback for the backend port (in case someone hits port 5000 directly)
    app.get(/^(.*)$/, (req, res) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
            return res.status(404).json({ error: 'Not found' });
        }
        // Redirect to the Vite dev server
        const viteUrl = `http://localhost:8081${req.path}${req.search || ''}`;
        res.redirect(302, viteUrl);
    });
}

// ── Database + Start Server ───────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB');
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Frontend: http://localhost:8081`);
            console.log(`Backend API: http://localhost:${PORT}/api`);
        });
    })
    .catch(err => {
        console.error('Failed to connect to MongoDB:', err.message);
        process.exit(1);
    });
