import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
    X, 
    Send, 
    Loader2, 
    Sparkles, 
    Brain, 
    ChevronDown, 
    ChevronUp, 
    Paperclip, 
    Image as ImageIcon, 
    ShoppingCart, 
    Package, 
    Home,
    Trash2,
    User,
    Bot,
    AlertCircle,
    Landmark
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAuth } from '@/features/auth/auth.hooks';
import { useRecentlyViewed } from '@/features/customer/recently-viewed/recently-viewed.hooks';
import axios from 'axios';
import { toast } from 'sonner';
import { handleApiError } from '@/utils/errorHandler';
import { useNavigate } from "react-router-dom";

// ══════════════════════════════════════════════════════════════════════════════
// TYPES
// ══════════════════════════════════════════════════════════════════════════════

interface ChatMessage {
    role: 'user' | 'ai';
    content: string;
    thoughts?: string[];
    actions?: Array<{ text: string; action: string }>;
    isError?: boolean;
}

interface StreamDataThought {
    node?: string;
    thought?: string;
    content?: string;
}

interface StreamData {
    type: 'thought' | 'token' | 'metadata' | 'error';
    content?: string;
    node?: string;
    done?: boolean;
    session_id?: string;
    actions?: Array<{ text: string; action: string }>;
    thoughts?: StreamDataThought[];
}

// ══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Clean thought strings from the AI:
 * - Remove "THOUGHT:" prefixes
 * - Remove duplicate/similar thoughts
 * - Remove empty thoughts
 * - Trim whitespace
 */
const cleanThoughts = (thoughts: string[]): string[] => {
    if (!thoughts || thoughts.length === 0) return [];
    
    const cleaned: string[] = [];
    const seen = new Set<string>();
    
    for (const thought of thoughts) {
        // Split concatenated THOUGHT: blocks
        const splitThoughts = thought
            .split(/THOUGHT\s*\d*:\s*/gi)
            .map(t => t.trim())
            .filter(t => t.length > 0);
        
        for (let clean of splitThoughts) {
            clean = clean
                .replace(/^THOUGHT\s*\d*:\s*/gi, '')
                .replace(/ACTION:\s*[\w_]+/gi, '')
                .replace(/ARGS:\s*\{[^}]*\}/gi, '')
                .replace(/ANSWER:\s*/gi, '')
                .replace(/Observation:\s*/gi, '')
                .replace(/\[.*?\]\s*=>\s*/g, '')
                .replace(/^\s*[-•]\s*/g, '')
                .trim();
            
            if (!clean || clean.length < 15) continue;
            if (clean.startsWith('{') || clean.startsWith('[')) continue;
            if (clean.startsWith('Cart total:') || clean.startsWith('Error:')) continue;
            
            const normalized = clean.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 60);
            if (seen.has(normalized)) continue;
            seen.add(normalized);
            
            clean = clean.charAt(0).toUpperCase() + clean.slice(1);
            if (!/[.!?]$/.test(clean)) clean += '.';
            
            cleaned.push(clean);
        }
    }
    
    return cleaned;
};

/**
 * Format a single thought for display in the header status
 */
const formatActiveThought = (thought: string): string => {
    if (!thought) return 'Thinking...';
    
    let clean = thought
        .replace(/^THOUGHT\s*\d*:\s*/gi, '')
        .replace(/THOUGHT\s*\d*:\s*/gi, ' ')
        .replace(/ACTION:\s*[\w_]+.*/gi, '')
        .replace(/ARGS:\s*\{.*/gi, '')
        .replace(/\[.*?\]\s*=>\s*/g, '')
        .trim();
    
    // Truncate if too long for status display
    if (clean.length > 45) {
        clean = clean.substring(0, 42) + '...';
    }
    
    return clean || 'Thinking...';
};

/**
 * Get icon for action button
 */
const getActionIcon = (actionType: string) => {
    switch (actionType) {
        case 'view_cart': 
            return <ShoppingCart className="h-3 w-3" />;
        case 'browse':
        case 'browse_products': 
            return <Package className="h-3 w-3" />;
        case 'login': 
            return <Home className="h-3 w-3" />;
        case 'my_orders':
            return <Package className="h-3 w-3" />;
        default: 
            return null;
    }
};

// ══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════════

export function FloatingChatbot() {
    const { user } = useAuth();
    const { productIds } = useRecentlyViewed();
    
    // UI State
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [sessionId, setSessionId] = useState<string>('');
    const [expandedThoughts, setExpandedThoughts] = useState<Record<number, boolean>>({});
    const [currentStatus, setCurrentStatus] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [selectedModel, setSelectedModel] = useState<string>('openai/gpt-oss-120b');
    
    // Refs
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();

    // ══════════════════════════════════════════════════════════════════════════
    // SESSION MANAGEMENT
    // ══════════════════════════════════════════════════════════════════════════

    // Initialize or retrieve session ID
    useEffect(() => {
        let storedId = localStorage.getItem('ai_chat_session_id');
        if (!storedId) {
            storedId = crypto.randomUUID?.() || Math.random().toString(36).substring(2, 15);
            localStorage.setItem('ai_chat_session_id', storedId);
        }
        setSessionId(storedId);
    }, []);

    // Load persisted chat history
    useEffect(() => {
        if (sessionId && isOpen && messages.length === 0) {
            const stored = localStorage.getItem(`chat_history_${sessionId}`);
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setMessages(parsed);
                        return;
                    }
                } catch (e) {
                    console.error('Failed to parse chat history:', e);
                }
            }
            
            // Show initial greeting if no history
            setMessages([
                {
                    role: 'ai',
                    content: user
                        ? `Hi ${user.firstName || user.email?.split('@')[0] || 'there'}! 👋 I'm ShopSphere AI. I can help you with:\n\n• **Orders** - Track, view history, returns\n• **Products** - Search, recommendations, availability\n• **Documents** - Analyze uploaded PDFs or images\n\nHow can I assist you today?`
                        : "Hello! 👋 I'm **ShopSphere AI**. I can help you:\n\n• Find products and check prices\n• Answer questions about policies\n• Analyze documents you upload\n\nWhat would you like to know?",
                },
            ]);
        }
    }, [sessionId, isOpen, messages.length, user]);

    // Save messages to localStorage
    useEffect(() => {
        if (sessionId && messages.length > 0) {
            localStorage.setItem(
                `chat_history_${sessionId}`, 
                JSON.stringify(messages.slice(-50)) // Keep last 50 messages
            );
        }
    }, [messages, sessionId]);

    // ══════════════════════════════════════════════════════════════════════════
    // UI HELPERS
    // ══════════════════════════════════════════════════════════════════════════

    // Auto-scroll to bottom
    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading, currentStatus]);

    // Focus input when chat opens
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 300);
        }
    }, [isOpen]);

    const toggleThoughts = (idx: number) => {
        setExpandedThoughts(prev => ({ ...prev, [idx]: !prev[idx] }));
    };

    // ══════════════════════════════════════════════════════════════════════════
    // MESSAGE HANDLING
    // ══════════════════════════════════════════════════════════════════════════

    const handleSendMessage = async () => {
        const text = inputValue.trim();
        if (!text || isLoading) return;

        // Add user message to UI
        const newMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
        setMessages(newMessages);
        setInputValue('');
        setIsLoading(true);
        setCurrentStatus('Analyzing your request...');

        // Add placeholder AI message
        setMessages(prev => [...prev, { 
            role: 'ai', 
            content: '', 
            thoughts: [],
            actions: []
        }]);
        const currentMsgIdx = newMessages.length;

        // Variables for accumulating streamed data
        let accumulatedContent = '';
        let accumulatedThoughts: string[] = [];

        try {
            // Build API URL
            const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/';
            const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
            const apiUrl = `${normalizedBase}support/chatbot/stream_message/`;
            
            console.log('📡 Calling API:', apiUrl);
            
            // Build conversation history (last 12 messages = 6 turns)
            const conversationHistory = messages
                .filter(m => m.content && !m.isError)
                .map(m => ({
                    role: m.role === 'ai' ? 'assistant' : 'user',
                    content: m.content
                }))
                .slice(-12);

            // Make the request
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': localStorage.getItem('access') 
                        ? `Bearer ${localStorage.getItem('access')}` 
                        : '',
                },
                body: JSON.stringify({
                    message: text,
                    session_id: sessionId,
                    recently_visited: productIds || [],
                    history: conversationHistory,
                    config: {
                        model: selectedModel
                    }
                }),
            });

            // Check for HTML response (wrong URL)
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('text/html')) {
                console.error('❌ Received HTML instead of JSON. API URL is incorrect.');
                throw new Error('Cannot connect to AI service. Please check that the backend server is running.');
            }

            // Check response status
            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error('Session expired. Please log in again.');
                }
                if (response.status === 404) {
                    throw new Error('AI service endpoint not found. Check server configuration.');
                }
                if (response.status === 500) {
                    throw new Error('Server error. Please try again later.');
                }
                throw new Error(`Server error: ${response.status}`);
            }

            if (!response.body) {
                throw new Error('No response body from server');
            }

            // Process the stream
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                buffer += chunk;
                
                // Split by newlines to get complete JSON objects
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line in buffer

                for (const line of lines) {
                    if (!line.trim()) continue;
                    
                    // Skip HTML lines (safety check)
                    if (line.trim().startsWith('<')) {
                        console.warn('⚠️ Skipping HTML line:', line.substring(0, 50));
                        continue;
                    }
                    
                    try {
                        const data: StreamData = JSON.parse(line);
                        
                        // ─────────────────────────────────────────────────
                        // THOUGHT STREAM
                        // ─────────────────────────────────────────────────
                        if (data.type === 'thought') {
                            const thoughtContent = data.content || '';
                            if (thoughtContent) {
                                accumulatedThoughts.push(thoughtContent);
                                setCurrentStatus(thoughtContent);
                                
                                setMessages(prev => {
                                    const updated = [...prev];
                                    if (updated[currentMsgIdx]) {
                                        updated[currentMsgIdx] = { 
                                            ...updated[currentMsgIdx],
                                            thoughts: [...accumulatedThoughts]
                                        };
                                    }
                                    return updated;
                                });
                            }
                        } 
                        
                        // ─────────────────────────────────────────────────
                        // TOKEN STREAM
                        // ─────────────────────────────────────────────────
                        else if (data.type === 'token') {
                            // Handle done flag
                            if (data.done) {
                                setIsLoading(false);
                                setCurrentStatus(null);
                                continue;
                            }
                            
                            // Clear status when content starts
                            if (accumulatedContent === '' && data.content) {
                                setCurrentStatus(null);
                            }
                            
                            accumulatedContent += data.content || '';
                            
                            setMessages(prev => {
                                const updated = [...prev];
                                if (updated[currentMsgIdx]) {
                                    updated[currentMsgIdx] = { 
                                        ...updated[currentMsgIdx],
                                        content: accumulatedContent 
                                    };
                                }
                                return updated;
                            });
                        }
                        
                        // ─────────────────────────────────────────────────
                        // METADATA STREAM
                        // ─────────────────────────────────────────────────
                        else if (data.type === 'metadata') {
                            // Sync session ID
                            if (data.session_id && data.session_id !== sessionId) {
                                setSessionId(data.session_id);
                                localStorage.setItem('ai_chat_session_id', data.session_id);
                            }
                            
                            // Handle thoughts from metadata
                            if (data.thoughts && data.thoughts.length > 0) {
                                const newThoughts = data.thoughts.map((t: StreamDataThought | string) => {
                                    if (typeof t === 'string') return t;
                                    return t.thought || t.content || '';
                                }).filter(Boolean);
                                
                                const uniqueThoughts = Array.from(
                                    new Set([...accumulatedThoughts, ...newThoughts])
                                );
                                
                                accumulatedThoughts = uniqueThoughts;
                                
                                setMessages(prev => {
                                    const updated = [...prev];
                                    if (updated[currentMsgIdx]) {
                                        updated[currentMsgIdx] = { 
                                            ...updated[currentMsgIdx],
                                            thoughts: uniqueThoughts
                                        };
                                    }
                                    return updated;
                                });
                            }
                            
                            // Handle suggested actions
                            if (data.actions && data.actions.length > 0) {
                                setMessages(prev => {
                                    const updated = [...prev];
                                    if (updated[currentMsgIdx]) {
                                        updated[currentMsgIdx] = { 
                                            ...updated[currentMsgIdx],
                                            actions: data.actions
                                        };
                                    }
                                    return updated;
                                });
                            }
                        }
                        
                        // ─────────────────────────────────────────────────
                        // ERROR STREAM
                        // ─────────────────────────────────────────────────
                        else if (data.type === 'error') {
                            throw new Error(data.content || 'Unknown server error');
                        }
                        
                    } catch (parseError) {
                        // Only log non-HTML parse errors
                        if (!line.trim().startsWith('<') && !line.includes('<!DOCTYPE')) {
                            console.error('Error parsing SSE line:', line.substring(0, 100), parseError);
                        }
                    }
                }
            }
            
        } catch (error: any) {
            console.error('Chatbot streaming error:', error);
            
            // Determine error message
            let errorMsg = "Sorry, I'm having trouble connecting to the server.";
            
            if (error.message?.includes('HTML') || error.message?.includes('Cannot connect')) {
                errorMsg = "Cannot connect to AI service. Please ensure the backend server is running.";
            } else if (error.name === 'TypeError' && error.message?.includes('fetch')) {
                errorMsg = "Network error. Please check your internet connection.";
            } else if (error.message?.includes('401') || error.message?.includes('Session expired')) {
                errorMsg = "Your session has expired. Please log in again.";
            } else if (error.message?.includes('404')) {
                errorMsg = "AI service not found. Please contact support.";
            } else if (error.message?.includes('500')) {
                errorMsg = "Server error. Our team has been notified. Please try again later.";
            } else if (error.message) {
                errorMsg = error.message;
            }
            
            // Update the placeholder message with error
            setMessages((prev) => {
                const updated = [...prev];
                if (updated.length > 0) {
                    updated[updated.length - 1] = { 
                        role: 'ai', 
                        content: errorMsg,
                        thoughts: accumulatedThoughts.length > 0 ? accumulatedThoughts : undefined,
                        isError: true
                    };
                }
                return updated;
            });
            
            toast.error(errorMsg);
            
        } finally {
            setIsLoading(false);
            setCurrentStatus(null);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // ══════════════════════════════════════════════════════════════════════════
    // FILE UPLOAD HANDLING
    // ══════════════════════════════════════════════════════════════════════════

    const handleFileUpload = async (
        e: React.ChangeEvent<HTMLInputElement>, 
        type: 'document' | 'image'
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file size (10MB limit)
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            toast.error('File too large. Maximum size is 10MB.');
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/';
            const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
            const endpoint = type === 'document' 
                ? 'support/upload-doc/' 
                : 'support/upload-image/';
                
            const response = await axios.post(
                normalizedBase + endpoint, 
                formData, 
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                        'Authorization': `Bearer ${localStorage.getItem('access')}`,
                    }
                }
            );

            if (response.status === 201 || response.status === 200) {
                toast.success(`${type === 'document' ? 'Document' : 'Image'} uploaded successfully!`);
                
                // Add upload marker to chat
                setMessages(prev => [...prev, { 
                    role: 'user', 
                    content: `📎 Uploaded ${type}: **${file.name}**` 
                }]);
                
                // Auto-fill a prompt suggestion
                setTimeout(() => {
                    const suggestion = type === 'document' 
                        ? `What information can you find in the document I just uploaded?`
                        : `What can you see in the image I just uploaded?`;
                    setInputValue(suggestion);
                    inputRef.current?.focus();
                }, 300);
            }
            
        } catch (error) {
            console.error('Upload error:', error);
            handleApiError(error);
            toast.error(`Failed to upload ${type}. Please try again.`);
            
        } finally {
            setIsUploading(false);
            if (e.target) e.target.value = ''; // Reset file input
        }
    };

    // ══════════════════════════════════════════════════════════════════════════
    // ACTION BUTTON HANDLER
    // ══════════════════════════════════════════════════════════════════════════

    const handleActionClick = (action: string) => {
        switch (action) {
            case 'view_cart':
                window.location.href = '/cart';
                break;
            case 'browse':
            case 'browse_products':
                window.location.href = '/products';
                break;
            case 'login':
                window.location.href = '/auth/login';
                break;
            case 'my_orders':
                window.location.href = '/customer/orders';
                break;
            case 'contact_support':
                window.location.href = '/support';
                break;
            default:
                // If action is a question/prompt, auto-fill input
                setInputValue(action);
                inputRef.current?.focus();
                break;
        }
    };

    // ══════════════════════════════════════════════════════════════════════════
    // CLEAR CHAT HANDLER
    // ══════════════════════════════════════════════════════════════════════════

    const handleClearChat = () => {
        if (confirm('Clear all chat history? This cannot be undone.')) {
            setMessages([]);
            setExpandedThoughts({});
            localStorage.removeItem(`chat_history_${sessionId}`);
            
            // Show fresh greeting
            setTimeout(() => {
                setMessages([
                    {
                        role: 'ai',
                        content: user
                            ? `Chat cleared! How can I help you, ${user.firstName || user.email?.split('@')[0]}?`
                            : "Chat cleared! How can I help you today?",
                    },
                ]);
            }, 100);
            
            toast.success('Chat history cleared');
        }
    };

    const handleRedirectArch = () => {
        navigate("/arch");
    };

    // ══════════════════════════════════════════════════════════════════════════
    // RENDER GUARD
    // ══════════════════════════════════════════════════════════════════════════

    // Hide chatbot for admin users
    if (user?.userType === 'admin') return null;

    // ══════════════════════════════════════════════════════════════════════════
    // RENDER
    // ══════════════════════════════════════════════════════════════════════════

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* CHAT WINDOW */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {isOpen && (
                <Card className="w-[360px] sm:w-[440px] md:w-[500px] h-[600px] sm:h-[650px] max-h-[85vh] flex flex-col shadow-2xl mb-4 border border-border/50 animate-in slide-in-from-bottom-5 duration-300 overflow-hidden rounded-2xl">
                    
                    {/* ─────────────────────────────────────────────────────────── */}
                    {/* HEADER */}
                    {/* ─────────────────────────────────────────────────────────── */}
                    <CardHeader className="bg-gradient-to-r from-primary via-primary to-primary/90 text-primary-foreground px-4 py-3 flex flex-row items-center justify-between space-y-0 shrink-0">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="relative">
                                <div className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center">
                                    <Bot className="h-5 w-5" />
                                </div>
                                <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-400 border-2 border-primary" />
                            </div>
                            <div className="flex flex-col min-w-0 flex-1">
                                <h3 className="font-semibold text-sm">ShopSphere AI</h3>
                                {isLoading && currentStatus ? (
                                    <p className="text-[11px] text-primary-foreground/80 flex items-center gap-1.5 truncate">
                                        <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                                        <span className="truncate">
                                            {formatActiveThought(currentStatus)}
                                        </span>
                                    </p>
                                ) : (
                                    <p className="text-[11px] text-primary-foreground/70">
                                        Always here to help
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/20 rounded-full"
                                onClick={handleRedirectArch}
                                title="View Chatbot Architecture"
                            >
                                <Landmark className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/20 rounded-full"
                                onClick={handleClearChat}
                                title="Clear chat history"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/20 rounded-full"
                                onClick={() => setIsOpen(false)}
                                title="Close chat"
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>
                    </CardHeader>
                    
                    {/* ─────────────────────────────────────────────────────────── */}
                    {/* QUICK CONFIG STRIP */}
                    {/* ─────────────────────────────────────────────────────────── */}
                    {/* <div className="bg-muted/30 border-b px-4 py-2 flex items-center justify-end text-xs">
                        <Select value={selectedModel} onValueChange={setSelectedModel}>
                            <SelectTrigger className="w-[180px] h-7 text-xs bg-transparent border-primary/20">
                                <SelectValue placeholder="Select Model" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="openai/gpt-oss-120b" className="text-xs">
                                    GPT-OSS 120B (Default)
                                </SelectItem>
                                <SelectItem value="llama-3.3-70b-versatile" className="text-xs">
                                    LLaMA-3.3 70B
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div> */}

                    {/* ─────────────────────────────────────────────────────────── */}
                    {/* MESSAGES AREA */}
                    {/* ─────────────────────────────────────────────────────────── */}
                    <CardContent className="flex-1 p-4 overflow-y-auto space-y-4 bg-gradient-to-b from-muted/30 to-background">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex flex-col ${
                                    msg.role === 'user' ? 'items-end' : 'items-start'
                                }`}
                            >
                                {/* ─────────────────────────────────────────────── */}
                                {/* REASONING LOG (for AI messages) */}
                                {/* ─────────────────────────────────────────────── */}
                                {msg.role === 'ai' && (() => {
                                    const displayThoughts = cleanThoughts(msg.thoughts || []);
                                    const hasThoughts = displayThoughts.length > 0;
                                    const isCurrentlyThinking = isLoading && idx === messages.length - 1;
                                    
                                    // Don't show if no thoughts and not thinking
                                    if (!hasThoughts && !isCurrentlyThinking) return null;
                                    
                                    return (
                                        <div className="mb-2 w-[92%] border border-primary/15 rounded-xl bg-gradient-to-r from-primary/5 via-primary/3 to-transparent overflow-hidden shadow-sm">
                                            <button 
                                                onClick={() => toggleThoughts(idx)}
                                                className="w-full px-3 py-2.5 flex items-center justify-between text-[11px] font-medium text-primary/80 hover:bg-primary/5 transition-colors"
                                            >
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <Brain className={`h-3.5 w-3.5 shrink-0 ${
                                                        isCurrentlyThinking 
                                                            ? 'animate-pulse text-primary' 
                                                            : 'text-primary/60'
                                                    }`} />
                                                    
                                                    {isCurrentlyThinking && currentStatus ? (
                                                        <span className="truncate text-primary font-medium">
                                                            {formatActiveThought(currentStatus)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            {hasThoughts 
                                                                ? `Reasoning (${displayThoughts.length} step${displayThoughts.length > 1 ? 's' : ''})`
                                                                : 'Processing...'
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                                
                                                {hasThoughts && (
                                                    <div className="flex items-center gap-1.5 ml-2 shrink-0 text-muted-foreground">
                                                        <span className="text-[10px]">
                                                            {expandedThoughts[idx] ? 'Hide' : 'Show'}
                                                        </span>
                                                        {expandedThoughts[idx] 
                                                            ? <ChevronUp className="h-3.5 w-3.5" /> 
                                                            : <ChevronDown className="h-3.5 w-3.5" />
                                                        }
                                                    </div>
                                                )}
                                            </button>
                                            
                                            {/* Expanded thoughts list */}
                                            {expandedThoughts[idx] && hasThoughts && (
                                                <div className="px-3 py-3 bg-white/70 dark:bg-black/20 space-y-2.5 border-t border-primary/10 animate-in fade-in slide-in-from-top-1 duration-200">
                                                    {displayThoughts.map((thought, tIdx) => (
                                                        <div 
                                                            key={tIdx} 
                                                            className="flex items-start gap-3 text-[12px] text-muted-foreground leading-relaxed"
                                                        >
                                                            <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center mt-0.5">
                                                                {tIdx + 1}
                                                            </span>
                                                            <span className="flex-1 text-foreground/80">{thought}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            
                                            {/* Loading animation when thinking but no thoughts yet */}
                                            {isCurrentlyThinking && !hasThoughts && (
                                                <div className="px-3 py-2.5 bg-white/50 border-t border-primary/5">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex space-x-1">
                                                            <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                                            <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                                            <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                                        </div>
                                                        <span className="text-[11px] text-muted-foreground">
                                                            Analyzing your request...
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                {/* ─────────────────────────────────────────────── */}
                                {/* MESSAGE BUBBLE */}
                                {/* ─────────────────────────────────────────────── */}
                                <div
                                    className={`max-w-[92%] px-4 py-3 rounded-2xl text-[13px] leading-relaxed shadow-sm transition-all ${
                                        msg.role === 'user'
                                            ? 'bg-primary text-primary-foreground rounded-br-md'
                                            : msg.isError
                                                ? 'bg-destructive/10 border border-destructive/30 rounded-bl-md text-destructive'
                                                : 'bg-background border border-border/50 rounded-bl-md text-foreground'
                                    }`}
                                >
                                    {/* User message */}
                                    {msg.role === 'user' ? (
                                        <div className="whitespace-pre-wrap break-words">
                                            {msg.content}
                                        </div>
                                    ) : (
                                        /* AI message with Markdown */
                                        <div className="prose prose-sm dark:prose-invert max-w-none break-words prose-p:my-1.5 prose-headings:my-2">
                                            {msg.isError && (
                                                <div className="flex items-center gap-2 mb-2 text-destructive">
                                                    <AlertCircle className="h-4 w-4" />
                                                    <span className="font-medium text-xs uppercase tracking-wide">Error</span>
                                                </div>
                                            )}
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                    // ── TABLE COMPONENTS ──
                                                    table: ({ children }) => (
                                                        <div className="overflow-x-auto my-3 -mx-1 rounded-lg border border-border/50">
                                                            <table className="min-w-full text-[12px] border-collapse">
                                                                {children}
                                                            </table>
                                                        </div>
                                                    ),
                                                    thead: ({ children }) => (
                                                        <thead className="bg-muted/70">
                                                            {children}
                                                        </thead>
                                                    ),
                                                    tbody: ({ children }) => (
                                                        <tbody className="divide-y divide-border/30">
                                                            {children}
                                                        </tbody>
                                                    ),
                                                    tr: ({ children }) => (
                                                        <tr className="hover:bg-muted/40 transition-colors">
                                                            {children}
                                                        </tr>
                                                    ),
                                                    th: ({ children }) => (
                                                        <th className="px-2.5 py-2 text-left font-semibold text-muted-foreground border-b border-border/50 whitespace-nowrap">
                                                            {children}
                                                        </th>
                                                    ),
                                                    td: ({ children }) => (
                                                        <td className="px-2.5 py-2 border-b border-border/20">
                                                            {children}
                                                        </td>
                                                    ),
                                                    
                                                    // ── CODE COMPONENTS ──
                                                    code: ({ inline, className, children, ...props }: any) => {
                                                        if (inline) {
                                                            return (
                                                                <code 
                                                                    className="bg-muted/80 px-1.5 py-0.5 rounded text-primary text-[11px] font-mono" 
                                                                    {...props}
                                                                >
                                                                    {children}
                                                                </code>
                                                            );
                                                        }
                                                        return (
                                                            <pre className="bg-muted/80 p-3 rounded-lg overflow-x-auto my-2 text-[11px] font-mono">
                                                                <code className={className} {...props}>
                                                                    {children}
                                                                </code>
                                                            </pre>
                                                        );
                                                    },
                                                    
                                                    // ── LIST COMPONENTS ──
                                                    ul: ({ children }) => (
                                                        <ul className="list-disc list-outside ml-4 space-y-1 my-2">
                                                            {children}
                                                        </ul>
                                                    ),
                                                    ol: ({ children }) => (
                                                        <ol className="list-decimal list-outside ml-4 space-y-1 my-2">
                                                            {children}
                                                        </ol>
                                                    ),
                                                    li: ({ children }) => (
                                                        <li className="leading-relaxed pl-1">
                                                            {children}
                                                        </li>
                                                    ),
                                                    
                                                    // ── TEXT COMPONENTS ──
                                                    p: ({ children }) => (
                                                        <p className="my-1.5 leading-relaxed">
                                                            {children}
                                                        </p>
                                                    ),
                                                    strong: ({ children }) => (
                                                        <strong className="font-semibold text-foreground">
                                                            {children}
                                                        </strong>
                                                    ),
                                                    em: ({ children }) => (
                                                        <em className="italic">
                                                            {children}
                                                        </em>
                                                    ),
                                                    
                                                    // ── HEADING COMPONENTS ──
                                                    h1: ({ children }) => (
                                                        <h1 className="text-base font-bold mt-3 mb-2 text-foreground">
                                                            {children}
                                                        </h1>
                                                    ),
                                                    h2: ({ children }) => (
                                                        <h2 className="text-sm font-bold mt-2.5 mb-1.5 text-foreground">
                                                            {children}
                                                        </h2>
                                                    ),
                                                    h3: ({ children }) => (
                                                        <h3 className="text-sm font-semibold mt-2 mb-1 text-foreground">
                                                            {children}
                                                        </h3>
                                                    ),
                                                    
                                                    // ── LINK COMPONENTS ──
                                                    a: ({ href, children }) => (
                                                        <a 
                                                            href={href} 
                                                            className="text-primary underline underline-offset-2 hover:no-underline" 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                        >
                                                            {children}
                                                        </a>
                                                    ),
                                                    
                                                    // ── BLOCKQUOTE ──
                                                    blockquote: ({ children }) => (
                                                        <blockquote className="border-l-3 border-primary/30 pl-3 my-2 italic text-muted-foreground">
                                                            {children}
                                                        </blockquote>
                                                    ),
                                                    
                                                    // ── HORIZONTAL RULE ──
                                                    hr: () => (
                                                        <hr className="my-3 border-border/50" />
                                                    ),
                                                }}
                                            >
                                                {msg.content || (
                                                    isLoading && 
                                                    idx === messages.length - 1 && 
                                                    !currentStatus 
                                                        ? "..." 
                                                        : ""
                                                )}
                                            </ReactMarkdown>
                                        </div>
                                    )}
                                </div>

                                {/* ─────────────────────────────────────────────── */}
                                {/* ACTION BUTTONS (for AI messages) */}
                                {/* ─────────────────────────────────────────────── */}
                                {/* {msg.role === 'ai' && msg.actions && msg.actions.length > 0 && !msg.isError && (
                                    <div className="flex flex-wrap gap-2 mt-2.5 ml-1">
                                        {msg.actions.map((action, aIdx) => (
                                            <Button
                                                key={aIdx}
                                                variant="outline"
                                                size="sm"
                                                className="h-7 text-[11px] rounded-full border-primary/25 hover:bg-primary/5 hover:border-primary/40 transition-all px-3 gap-1.5"
                                                onClick={() => handleActionClick(action.action)}
                                            >
                                                {getActionIcon(action.action)}
                                                <span>{action.text}</span>
                                            </Button>
                                        ))}
                                    </div>
                                )} */}
                            </div>
                        ))}
                        
                        {/* Scroll anchor */}
                        <div ref={messagesEndRef} />
                    </CardContent>

                    {/* ─────────────────────────────────────────────────────────── */}
                    {/* INPUT FOOTER */}
                    {/* ─────────────────────────────────────────────────────────── */}
                    <CardFooter className="p-3 bg-background border-t border-border/50 shrink-0">
                        <div className="flex flex-col w-full gap-2">
                            {/* Main input row */}
                            <div className="flex w-full items-center gap-2">
                                <Input
                                    ref={inputRef}
                                    placeholder="Ask me anything..."
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    disabled={isLoading || isUploading}
                                    className="flex-1 bg-muted/30 border-border/50 focus-visible:ring-primary/30 rounded-xl h-10"
                                />
                                <Button
                                    size="icon"
                                    onClick={handleSendMessage}
                                    disabled={isLoading || isUploading || !inputValue.trim()}
                                    className={`h-10 w-10 shrink-0 transition-all rounded-xl ${
                                        isLoading || isUploading 
                                            ? 'scale-95 opacity-70' 
                                            : 'hover:scale-105 active:scale-95 shadow-md hover:shadow-lg'
                                    }`}
                                >
                                    {isLoading ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Send className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            
                            {/* File upload controls */}
                            <div className="flex items-center gap-1 px-1">
                                {/* Hidden file inputs */}
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept=".pdf,.docx,.txt,.csv,.odt,.doc"
                                    onChange={(e) => handleFileUpload(e, 'document')}
                                />
                                <input
                                    type="file"
                                    ref={imageInputRef}
                                    className="hidden"
                                    accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
                                    onChange={(e) => handleFileUpload(e, 'image')}
                                />
                                
                                {/* Document upload button */}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={isLoading || isUploading}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="h-7 px-2.5 text-muted-foreground hover:text-primary hover:bg-primary/5 text-[11px] gap-1.5 rounded-lg"
                                >
                                    <Paperclip className="h-3.5 w-3.5" />
                                    <span>Document</span>
                                </Button>
                                
                                {/* Image upload button */}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={isLoading || isUploading}
                                    onClick={() => imageInputRef.current?.click()}
                                    className="h-7 px-2.5 text-muted-foreground hover:text-primary hover:bg-primary/5 text-[11px] gap-1.5 rounded-lg"
                                >
                                    <ImageIcon className="h-3.5 w-3.5" />
                                    <span>Image</span>
                                </Button>

                                {/* Upload progress indicator */}
                                {isUploading && (
                                    <div className="flex items-center gap-2 ml-auto">
                                        <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                                        <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                                            Uploading...
                                        </span>
                                    </div>
                                )}

                                <div>
                                    <Select value={selectedModel} onValueChange={setSelectedModel}>
                                        <SelectTrigger className="w-[180px] h-7 text-xs bg-transparent border-primary/20">
                                        <SelectValue placeholder="Select Model" />
                                        </SelectTrigger>
                                        <SelectContent>
                                        <SelectItem value="openai/gpt-oss-120b" className="text-xs">
                                            GPT-OSS 120B (Default)
                                        </SelectItem>
                                        <SelectItem value="llama-3.3-70b-versatile" className="text-xs">
                                            LLaMA-3.3 70B
                                        </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                
                                {/* Powered by badge
                                {!isUploading && (
                                    <div className="ml-auto text-[9px] text-muted-foreground/50 uppercase tracking-widest">
                                        Powered by AI
                                    </div>
                                )} */}
                            </div>
                        </div>
                    </CardFooter>
                </Card>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* FLOATING ACTION BUTTON */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {!isOpen && (
                <Button
                    size="icon"
                    className="h-14 w-14 rounded-full shadow-2xl hover:shadow-primary/40 transition-all duration-300 hover:scale-110 active:scale-95 bg-gradient-to-br from-primary to-primary/80 group relative overflow-hidden"
                    onClick={() => setIsOpen(true)}
                    title="Chat with ShopSphere AI"
                >
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    
                    {/* Icon */}
                    <Sparkles className="h-6 w-6 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
                    
                    {/* Notification dot (shows when there are unread AI messages) */}
                    {messages.length > 1 && !isOpen && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-green-500 border-2 border-white" />
                        </span>
                    )}
                </Button>
            )}
        </div>
    );
}