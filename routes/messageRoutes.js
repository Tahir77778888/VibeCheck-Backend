const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');

const cleanHandle = (val = '') => String(val).replace(/^@/, '').trim().toLowerCase();
const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 1. Send a DM: POST /api/messages/send
router.post('/send', async (req, res) => {
    try {
        const sender = cleanHandle(req.body.sender);
        const receiver = cleanHandle(req.body.receiver);
        const text = (req.body.text || '').trim();

        if (!sender || !receiver || !text) {
            return res.status(400).json({ message: 'Sender, receiver, aur message text zaroori hai.' });
        }
        if (sender === receiver) {
            return res.status(400).json({ message: 'Khud ko DM nahi bhej sakte.' });
        }
        if (text.length > 2000) {
            return res.status(400).json({ message: 'Message 2000 characters se zyada nahi ho sakta.' });
        }

        const newMsg = new Message({ sender, receiver, text });
        await newMsg.save();

        return res.status(201).json({ message: 'Sent!', data: newMsg });
    } catch (err) {
        console.error('DM send error:', err);
        return res.status(500).json({ message: 'Message send fail ho gaya.' });
    }
});

// 2. Get Inbox / Recent Conversations: GET /api/messages/inbox/:username
router.get('/inbox/:username', async (req, res) => {
    try {
        const me = cleanHandle(req.params.username);
        if (!me) return res.status(400).json({ message: 'Username required.' });

        const allMsgs = await Message.find({
            $or: [{ sender: me }, { receiver: me }]
        }).sort({ createdAt: -1 });

        const convoMap = new Map();
        const unreadMap = {};

        for (const msg of allMsgs) {
            const partner = msg.sender === me ? msg.receiver : msg.sender;
            if (!convoMap.has(partner)) {
                convoMap.set(partner, msg);
            }
            if (msg.receiver === me && !msg.read) {
                unreadMap[partner] = (unreadMap[partner] || 0) + 1;
            }
        }

        const partnerUsernames = Array.from(convoMap.keys());
        const users = await User.find(
            {
                username: {
                    $in: partnerUsernames.map((u) => new RegExp(`^${escapeRegex(u)}$`, 'i'))
                }
            },
            'name username profilePic'
        );

        const userLookup = {};
        users.forEach((u) => {
            userLookup[cleanHandle(u.username)] = u;
        });

        const conversations = partnerUsernames.map((partner) => {
            const lastMsg = convoMap.get(partner);
            const uDoc = userLookup[partner];
            return {
                username: partner,
                name: uDoc?.name || partner,
                profilePic: uDoc?.profilePic || '',
                lastMessage: lastMsg.text,
                lastMessageAt: lastMsg.createdAt,
                isLastFromMe: lastMsg.sender === me,
                unreadCount: unreadMap[partner] || 0
            };
        });

        const totalUnread = Object.values(unreadMap).reduce((a, b) => a + b, 0);

        return res.status(200).json({ conversations, totalUnread });
    } catch (err) {
        console.error('Inbox fetch error:', err);
        return res.status(500).json({ message: 'Inbox load nahi ho paaya.' });
    }
});

// 3. Get 1-on-1 Chat Thread & Mark Read: GET /api/messages/thread/:me/:other
router.get('/thread/:me/:other', async (req, res) => {
    try {
        const me = cleanHandle(req.params.me);
        const other = cleanHandle(req.params.other);

        if (!me || !other) {
            return res.status(400).json({ message: 'Both usernames are required.' });
        }

        await Message.updateMany(
            { sender: other, receiver: me, read: false },
            { $set: { read: true } }
        );

        const [messages, partnerUser] = await Promise.all([
            Message.find({
                $or: [
                    { sender: me, receiver: other },
                    { sender: other, receiver: me }
                ]
            }).sort({ createdAt: 1 }),
            User.findOne({ username: new RegExp(`^${escapeRegex(other)}$`, 'i') }, 'name username profilePic')
        ]);

        return res.status(200).json({
            messages,
            partner: partnerUser || { username: other, name: other, profilePic: '' }
        });
    } catch (err) {
        console.error('Thread fetch error:', err);
        return res.status(500).json({ message: 'Chat load nahi ho paayi.' });
    }
});

module.exports = router;