import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { User } from '../models/User.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_dev';
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID');

// Admin Login Route
router.post('/admin-login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if user is an admin
        let user = await User.findOne({ email });

        // For initial setup: create an admin if login with 'admin@muzzplay.com' / 'admin123'
        if (!user && email === 'admin@muzzplay.com' && password === 'admin123') {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            user = await User.create({
                name: 'System Admin',
                email,
                password: hashedPassword,
                role: 'admin'
            });
        }

        if (!user) {
            return res.status(400).json({ error: 'Admin account not found. Are you using admin@muzzplay.com?' });
        }

        if (user.role !== 'admin') {
            return res.status(403).json({ error: 'Access Denied: Not an admin' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Incorrect Admin Password!' });
        }

        const token = jwt.sign({ user: { id: user.id, role: user.role } }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// User Login Route
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user) return res.status(400).json({ error: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: 'Invalid Credentials' });

        const token = jwt.sign({ user: { id: user.id, role: user.role } }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// User Signup Route
router.post('/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        let user = await User.findOne({ email });

        if (user) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        user = new User({
            name,
            email,
            password: hashedPassword,
            role: 'user'
        });

        await user.save();

        const token = jwt.sign({ user: { id: user.id, role: user.role } }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Google Login Route
router.post('/google-login', async (req, res) => {
    try {
        const { token } = req.body;
        if (!token) {
            return res.status(400).json({ error: 'Google token is required' });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID',
        });

        const payload = ticket.getPayload();
        const { email, name, sub: googleId, picture: avatar_url } = payload;

        let user = await User.findOne({ email });

        if (!user) {
            // Create a new user for Google login
            user = new User({
                name,
                email,
                googleId,
                avatar_url,
                role: 'user'
            });
            await user.save();
        } else if (!user.googleId) {
            // Update existing user to include googleId
            user.googleId = googleId;
            if (!user.avatar_url && avatar_url) {
                user.avatar_url = avatar_url;
            }
            await user.save();
        }

        const jwtToken = jwt.sign({ user: { id: user.id, role: user.role } }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token: jwtToken, user: { id: user.id, email: user.email, name: user.name, role: user.role, avatar_url: user.avatar_url } });
    } catch (err) {
        console.error('Google login error:', err);
        res.status(500).json({ error: 'Failed to authenticate with Google' });
    }
});

export default router;
