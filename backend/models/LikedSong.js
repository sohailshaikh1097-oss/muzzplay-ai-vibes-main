import mongoose from 'mongoose';

const likedSongSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    song_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Song', required: true },
}, { timestamps: true });

export const LikedSong = mongoose.model('LikedSong', likedSongSchema);
