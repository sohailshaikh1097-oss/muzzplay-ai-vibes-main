import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: false }, // Optional for Google Auth users
  googleId: { type: String, default: null }, // To store Google ID
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  phone_number: { type: String, default: null },
  avatar_url: { type: String, default: null },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
