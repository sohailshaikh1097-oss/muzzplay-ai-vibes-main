import mongoose from 'mongoose';

const songSchema = new mongoose.Schema({
    title: { type: String, required: true },
    artist: { type: String, required: true },
    genre: { type: String, default: null },
    mood_tags: [{ type: String }],
    audio_url: { type: String, required: true },
    image_url: { type: String, default: null },
    duration: { type: Number, default: 0 },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    likesCount: { type: Number, default: 0 },
}, { timestamps: true });

export const Song = mongoose.model('Song', songSchema);
