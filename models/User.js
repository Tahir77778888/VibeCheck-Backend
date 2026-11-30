const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true }, // Jaise: mahir123
    name: { type: String, required: true },
    profilePic: { type: String, default: "" }, // Cloudinary URL ya base64
    title: { type: String, default: "Mysterious Soul" }, // Psychological title
    customQuestion: { type: String, default: "Farewell mein mujhe kya pehenna chahiye?" },
    followers: [{ type: String, lowercase: true, trim: true }],
    following: [{ type: String, lowercase: true, trim: true }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);