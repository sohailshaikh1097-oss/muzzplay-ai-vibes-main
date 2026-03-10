import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema({
    name: { type: String, required: true },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    songs: [{
        song_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Song' },
        position: Number
    }],
}, { timestamps: true });

export const Playlist = mongoose.model('Playlist', playlistSchema);
