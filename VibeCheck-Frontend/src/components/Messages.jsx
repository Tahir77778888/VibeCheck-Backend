import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';

const API_BASE = 'https://vibecheck-backend-n4yi.onrender.com/api';

function Messages() {
    const { targetUsername: rawTarget } = useParams();
    const navigate = useNavigate();

    const loggedInUser = (
        localStorage.getItem('vibe_username') ||
        localStorage.getItem('username') ||
        ''
    )
        .replace('@', '')
        .trim()
        .toLowerCase();

    const activePartner = (rawTarget || '').replace('@', '').trim().toLowerCase();

    const [conversations, setConversations] = useState([]);
    const [friendsList, setFriendsList] = useState([]);
    const [leftTab, setLeftTab] = useState('chats'); // 'chats' | 'friends'
    const [messages, setMessages] = useState([]);
    const [partnerInfo, setPartnerInfo] = useState(null);
    const [draftText, setDraftText] = useState('');
    const [sending, setSending] = useState(false);
    const [loadingInbox, setLoadingInbox] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobile, setIsMobile] = useState(
        typeof window !== 'undefined' ? window.innerWidth < 720 : false
    );

    const chatBottomRef = useRef(null);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 720);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const fetchInbox = async () => {
        if (!loggedInUser) return;
        try {
            const res = await axios.get(`${API_BASE}/messages/inbox/${loggedInUser}`);
            setConversations(res.data.conversations || []);
        } catch (err) {
            console.error('Inbox error:', err);
        } finally {
            setLoadingInbox(false);
        }
    };

    const fetchFriends = async () => {
        if (!loggedInUser) return;
        try {
            const res = await axios.get(`${API_BASE}/users/${loggedInUser}/connections`);
            const mutual = res.data.friends || [];
            const following = res.data.following || [];
            // Mutual friends priority, baaki following bhi fallback mein taaki khali na lage
            const combined = mutual.length > 0 ? mutual : following;
            setFriendsList(combined);
        } catch (err) {
            console.error('Friends fetch error:', err);
        }
    };

    const fetchThread = async (partner, scroll = false) => {
        if (!loggedInUser || !partner) return;
        try {
            const res = await axios.get(`${API_BASE}/messages/thread/${loggedInUser}/${partner}`);
            setMessages(res.data.messages || []);
            setPartnerInfo(res.data.partner || { username: partner, name: partner });
            if (scroll) {
                setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
            }
        } catch (err) {
            console.error('Thread error:', err);
        }
    };

    useEffect(() => {
        fetchInbox();
        fetchFriends();
    }, [loggedInUser]);

    useEffect(() => {
        if (activePartner) {
            fetchThread(activePartner, true);
        } else {
            setMessages([]);
            setPartnerInfo(null);
        }
    }, [activePartner, loggedInUser]);

    // Live 4-second polling for real-time feel
    useEffect(() => {
        if (!loggedInUser) return;
        const interval = setInterval(() => {
            fetchInbox();
            fetchFriends();
            if (activePartner) {
                fetchThread(activePartner, false);
            }
        }, 4000);

        return () => clearInterval(interval);
    }, [loggedInUser, activePartner]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const cleanText = draftText.trim();
        if (!cleanText || !loggedInUser || !activePartner || sending) return;

        setSending(true);
        setDraftText('');

        const tempMsg = {
            _id: `temp-${Date.now()}`,
            sender: loggedInUser,
            receiver: activePartner,
            text: cleanText,
            createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, tempMsg]);
        setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);

        try {
            await axios.post(`${API_BASE}/messages/send`, {
                sender: loggedInUser,
                receiver: activePartner,
                text: cleanText
            });
            await fetchThread(activePartner, true);
            await fetchInbox();
        } catch (err) {
            console.error('Send DM error:', err);
        } finally {
            setSending(false);
        }
    };

    const formatTime = (iso) => {
        if (!iso) return '';
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const q = searchQuery.trim().toLowerCase();

    const filteredConversations = conversations.filter(
        (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.username?.toLowerCase().includes(q)
    );

    const filteredFriends = friendsList.filter(
        (f) =>
            f.name?.toLowerCase().includes(q) ||
            f.username?.toLowerCase().includes(q)
    );

    if (!loggedInUser) {
        return (
            <div style={{
                minHeight: '100vh',
                background: '#040408',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
            }}>
                <div style={{
                    maxWidth: '380px',
                    width: '100%',
                    textAlign: 'center',
                    background: 'rgba(10,10,18,0.82)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '24px',
                    padding: '28px 22px'
                }}>
                    <h2 style={{ margin: '0 0 8px 0', fontSize: '20px' }}>Vibe Direct 💬</h2>
                    <p style={{ color: '#a1a1aa', fontSize: '13px', marginBottom: '18px' }}>
                        Messages dekhne aur bhejne ke liye pehle login karo.
                    </p>
                    <button
                        onClick={() => navigate('/')}
                        style={{
                            padding: '11px 22px',
                            borderRadius: '999px',
                            border: 'none',
                            background: 'linear-gradient(45deg, #f09433, #bc1888)',
                            color: '#fff',
                            fontWeight: '800',
                            cursor: 'pointer'
                        }}
                    >
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at 50% 15%, rgba(255, 46, 147, 0.14), #040408 60%)',
            color: '#fafafa',
            fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            padding: '16px 12px'
        }}>
            <div style={{
                maxWidth: '920px',
                height: 'calc(100vh - 32px)',
                margin: '0 auto',
                background: 'rgba(10, 10, 18, 0.78)',
                backdropFilter: 'blur(22px)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '26px',
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '310px 1fr',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)'
            }}>

                {/* LEFT PANEL: INBOX & FRIENDS LIST */}
                <div style={{
                    display: isMobile && activePartner ? 'none' : 'flex',
                    flexDirection: 'column',
                    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                    height: '100%',
                    overflow: 'hidden'
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '16px 16px 12px 16px',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <button
                                onClick={() => navigate(`/${loggedInUser}`)}
                                style={{
                                    background: 'rgba(255,255,255,0.06)',
                                    border: '1px solid rgba(255,255,255,0.14)',
                                    color: '#fff',
                                    borderRadius: '999px',
                                    padding: '6px 12px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                ← Profile
                            </button>
                            <span style={{ fontSize: '15px', fontWeight: '900' }}>
                                Vibe Direct <span style={{ color: '#ff2e93' }}>💬</span>
                            </span>
                            <span style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: '700' }}>
                                @{loggedInUser}
                            </span>
                        </div>

                        {/* Quick Friends Strip */}
                        {friendsList.length > 0 && (
                            <div style={{ marginBottom: '12px' }}>
                                <div style={{ fontSize: '10px', fontWeight: '800', color: '#ff85a2', letterSpacing: '0.8px', marginBottom: '8px', textTransform: 'uppercase' }}>
                                    Friends 🤝
                                </div>
                                <div style={{
                                    display: 'flex',
                                    gap: '10px',
                                    overflowX: 'auto',
                                    paddingBottom: '4px'
                                }}>
                                    {friendsList.map((f) => {
                                        const isSelected = f.username?.toLowerCase() === activePartner;
                                        return (
                                            <div
                                                key={f.username}
                                                onClick={() => navigate(`/messages/${f.username}`)}
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    cursor: 'pointer',
                                                    minWidth: '54px'
                                                }}
                                            >
                                                <img
                                                    src={f.profilePic || 'https://via.placeholder.com/80'}
                                                    alt={f.name}
                                                    style={{
                                                        width: '42px',
                                                        height: '42px',
                                                        borderRadius: '50%',
                                                        objectFit: 'cover',
                                                        border: isSelected ? '2px solid #1ed760' : '2px solid #ff2e93'
                                                    }}
                                                />
                                                <span style={{
                                                    fontSize: '10px',
                                                    fontWeight: '700',
                                                    color: isSelected ? '#1ed760' : '#e4e4e7',
                                                    maxWidth: '58px',
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis'
                                                }}>
                                                    {f.name?.split(' ')[0] || f.username}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Chats vs Friends Tab Switch */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setLeftTab('chats')}
                                style={{
                                    padding: '7px 8px',
                                    borderRadius: '10px',
                                    border: leftTab === 'chats' ? '1px solid #ff2e93' : '1px solid rgba(255,255,255,0.1)',
                                    background: leftTab === 'chats' ? 'rgba(255,46,147,0.18)' : 'rgba(255,255,255,0.03)',
                                    color: leftTab === 'chats' ? '#fff' : '#a1a1aa',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                Chats ({conversations.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setLeftTab('friends')}
                                style={{
                                    padding: '7px 8px',
                                    borderRadius: '10px',
                                    border: leftTab === 'friends' ? '1px solid #ff2e93' : '1px solid rgba(255,255,255,0.1)',
                                    background: leftTab === 'friends' ? 'rgba(255,46,147,0.18)' : 'rgba(255,255,255,0.03)',
                                    color: leftTab === 'friends' ? '#fff' : '#a1a1aa',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                Friends ({friendsList.length})
                            </button>
                        </div>

                        <input
                            type="text"
                            placeholder={leftTab === 'chats' ? 'Search chats...' : 'Search friends...'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 13px',
                                borderRadius: '12px',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                background: 'rgba(0, 0, 0, 0.45)',
                                color: '#fff',
                                fontSize: '13px',
                                outline: 'none'
                            }}
                        />
                    </div>

                    {/* List Body */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
                        {leftTab === 'chats' ? (
                            loadingInbox ? (
                                <div style={{ textAlign: 'center', padding: '30px 10px', color: '#a1a1aa', fontSize: '13px' }}>
                                    Loading chats...
                                </div>
                            ) : filteredConversations.length > 0 ? (
                                filteredConversations.map((c) => {
                                    const isSelected = c.username === activePartner;
                                    return (
                                        <div
                                            key={c.username}
                                            onClick={() => navigate(`/messages/${c.username}`)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '11px',
                                                padding: '11px 12px',
                                                borderRadius: '16px',
                                                marginBottom: '6px',
                                                cursor: 'pointer',
                                                background: isSelected
                                                    ? 'rgba(255, 46, 147, 0.16)'
                                                    : 'rgba(255, 255, 255, 0.02)',
                                                border: isSelected
                                                    ? '1px solid rgba(255, 46, 147, 0.45)'
                                                    : '1px solid transparent'
                                            }}
                                        >
                                            <img
                                                src={c.profilePic || 'https://via.placeholder.com/80'}
                                                alt={c.name}
                                                style={{
                                                    width: '44px',
                                                    height: '44px',
                                                    borderRadius: '50%',
                                                    objectFit: 'cover',
                                                    border: '1.5px solid rgba(255, 46, 147, 0.5)'
                                                }}
                                            />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {c.name}
                                                    </span>
                                                    {c.unreadCount > 0 && (
                                                        <span style={{
                                                            background: '#ff2e93',
                                                            color: '#fff',
                                                            fontSize: '10px',
                                                            fontWeight: '900',
                                                            padding: '2px 7px',
                                                            borderRadius: '999px'
                                                        }}>
                                                            {c.unreadCount}
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{
                                                    fontSize: '12px',
                                                    color: c.unreadCount > 0 ? '#fff' : '#a1a1aa',
                                                    fontWeight: c.unreadCount > 0 ? '700' : '400',
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    marginTop: '2px'
                                                }}>
                                                    {c.isLastFromMe ? `You: ${c.lastMessage}` : c.lastMessage}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div style={{ textAlign: 'center', padding: '32px 14px', color: '#a1a1aa', fontSize: '13px' }}>
                                    Abhi koi DM nahi hai. <b>Friends</b> tab se kisi friend par click karke chat shuru karo!
                                </div>
                            )
                        ) : filteredFriends.length > 0 ? (
                            filteredFriends.map((f) => {
                                const isSelected = f.username?.toLowerCase() === activePartner;
                                return (
                                    <div
                                        key={f.username}
                                        onClick={() => navigate(`/messages/${f.username}`)}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '10px',
                                            padding: '10px 12px',
                                            borderRadius: '16px',
                                            marginBottom: '6px',
                                            cursor: 'pointer',
                                            background: isSelected
                                                ? 'rgba(255, 46, 147, 0.16)'
                                                : 'rgba(255, 255, 255, 0.02)',
                                            border: isSelected
                                                ? '1px solid rgba(255, 46, 147, 0.45)'
                                                : '1px solid rgba(255, 255, 255, 0.06)'
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                            <img
                                                src={f.profilePic || 'https://via.placeholder.com/80'}
                                                alt={f.name}
                                                style={{
                                                    width: '42px',
                                                    height: '42px',
                                                    borderRadius: '50%',
                                                    objectFit: 'cover',
                                                    border: '1.5px solid #ff2e93'
                                                }}
                                            />
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {f.name}
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#a1a1aa' }}>@{f.username}</div>
                                            </div>
                                        </div>
                                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#ff85a2' }}>
                                            Chat →
                                        </span>
                                    </div>
                                );
                            })
                        ) : (
                            <div style={{ textAlign: 'center', padding: '32px 14px', color: '#a1a1aa', fontSize: '13px' }}>
                                Abhi koi friend/following list mein nahi hai. Profiles par ja kar follow karo!
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT PANEL: ACTIVE CHAT THREAD */}
                <div style={{
                    display: isMobile && !activePartner ? 'none' : 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    overflow: 'hidden'
                }}>
                    {activePartner ? (
                        <>
                            {/* Chat Header */}
                            <div style={{
                                padding: '14px 18px',
                                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: 'rgba(255, 255, 255, 0.02)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {isMobile && (
                                        <button
                                            onClick={() => navigate('/messages')}
                                            style={{
                                                background: 'rgba(255,255,255,0.08)',
                                                border: 'none',
                                                color: '#fff',
                                                borderRadius: '999px',
                                                padding: '6px 10px',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            ←
                                        </button>
                                    )}
                                    <img
                                        src={partnerInfo?.profilePic || 'https://via.placeholder.com/80'}
                                        alt={activePartner}
                                        onClick={() => navigate(`/${activePartner}`)}
                                        style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '50%',
                                            objectFit: 'cover',
                                            cursor: 'pointer',
                                            border: '1.5px solid #ff2e93'
                                        }}
                                    />
                                    <div onClick={() => navigate(`/${activePartner}`)} style={{ cursor: 'pointer' }}>
                                        <div style={{ fontSize: '14px', fontWeight: '800', color: '#fff' }}>
                                            {partnerInfo?.name || activePartner}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#ff85a2' }}>@{activePartner}</div>
                                    </div>
                                </div>

                                <button
                                    onClick={() => navigate(`/${activePartner}`)}
                                    style={{
                                        padding: '6px 12px',
                                        borderRadius: '999px',
                                        background: 'rgba(255,255,255,0.06)',
                                        border: '1px solid rgba(255,255,255,0.14)',
                                        color: '#fff',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        cursor: 'pointer'
                                    }}
                                >
                                    View Profile
                                </button>
                            </div>

                            {/* Message Bubbles */}
                            <div style={{
                                flex: 1,
                                overflowY: 'auto',
                                padding: '18px 16px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px'
                            }}>
                                {messages.length > 0 ? (
                                    messages.map((m, idx) => {
                                        const isMine = m.sender === loggedInUser;
                                        const isAmaReply = typeof m.text === 'string' && m.text.startsWith('🎙️ AMA Reply');

                                        return (
                                            <div
                                                key={m._id || idx}
                                                style={{
                                                    alignSelf: isMine ? 'flex-end' : 'flex-start',
                                                    maxWidth: '78%',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: isMine ? 'flex-end' : 'flex-start'
                                                }}
                                            >
                                                {isAmaReply && (
                                                    <span
                                                        style={{
                                                            fontSize: '10px',
                                                            fontWeight: '800',
                                                            color: '#ff85a2',
                                                            marginBottom: '4px',
                                                            padding: '2px 8px',
                                                            borderRadius: '999px',
                                                            background: 'rgba(255, 46, 147, 0.14)',
                                                            border: '1px solid rgba(255, 46, 147, 0.35)'
                                                        }}
                                                    >
                                                        AMA ANSWER
                                                    </span>
                                                )}

                                                <div style={{
                                                    padding: '11px 15px',
                                                    borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                                                    background: isMine
                                                        ? 'linear-gradient(45deg, #f09433, #bc1888)'
                                                        : isAmaReply
                                                            ? 'rgba(255, 46, 147, 0.12)'
                                                            : 'rgba(255, 255, 255, 0.08)',
                                                    border: isMine
                                                        ? 'none'
                                                        : isAmaReply
                                                            ? '1px solid rgba(255, 46, 147, 0.45)'
                                                            : '1px solid rgba(255, 255, 255, 0.1)',
                                                    color: '#fff',
                                                    fontSize: '14px',
                                                    lineHeight: '1.4',
                                                    wordBreak: 'break-word'
                                                }}>
                                                    {m.text}
                                                </div>
                                                <span style={{ fontSize: '10px', color: '#71717a', marginTop: '3px', padding: '0 4px' }}>
                                                    {formatTime(m.createdAt)}
                                                </span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div style={{ margin: 'auto', textAlign: 'center', color: '#a1a1aa', fontSize: '13px' }}>
                                        Say hi to <b>@{activePartner}</b> 👋
                                    </div>
                                )}
                                <div ref={chatBottomRef} />
                            </div>

                            {/* Input Bar */}
                            <form
                                onSubmit={handleSendMessage}
                                style={{
                                    padding: '12px 14px',
                                    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                                    display: 'flex',
                                    gap: '10px',
                                    background: 'rgba(0, 0, 0, 0.35)'
                                }}
                            >
                                <input
                                    type="text"
                                    placeholder="Message..."
                                    value={draftText}
                                    onChange={(e) => setDraftText(e.target.value)}
                                    style={{
                                        flex: 1,
                                        padding: '12px 16px',
                                        borderRadius: '999px',
                                        border: '1px solid rgba(255, 255, 255, 0.16)',
                                        background: 'rgba(255, 255, 255, 0.06)',
                                        color: '#fff',
                                        fontSize: '14px',
                                        outline: 'none'
                                    }}
                                />
                                <button
                                    type="submit"
                                    disabled={!draftText.trim() || sending}
                                    style={{
                                        padding: '12px 20px',
                                        borderRadius: '999px',
                                        border: 'none',
                                        background: 'linear-gradient(45deg, #f09433, #bc1888)',
                                        color: '#fff',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        opacity: !draftText.trim() ? 0.5 : 1
                                    }}
                                >
                                    Send 🚀
                                </button>
                            </form>
                        </>
                    ) : (
                        <div style={{ margin: 'auto', textAlign: 'center', padding: '20px' }}>
                            <div style={{ fontSize: '42px', marginBottom: '10px' }}>💌</div>
                            <h3 style={{ margin: '0 0 6px 0', fontSize: '18px' }}>Your Vibe Messages</h3>
                            <p style={{ color: '#a1a1aa', fontSize: '13px', margin: 0 }}>
                                Left list ya <b>Friends</b> strip se kisi ko select karke chat shuru karo.
                            </p>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

export default Messages;