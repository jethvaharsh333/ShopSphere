import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Send, Loader2, Info } from 'lucide-react';
import type { RootState, AppDispatch } from '@/app/store';
import { getOrCreateRoom, fetchMessages } from '@/features/chat/chat.thunks';
import { setConnected, addMessage, markMessagesRead, setTyping, setOtherUserOnline } from '@/features/chat/chat.slice';
import { chatWebSocket } from '@/services/websocket';
import { useAuth } from '@/features/auth/auth.hooks';

const CustomerChatPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { activeRoomId, messages, isConnected, isTyping, otherUserOnline } = useSelector((state: RootState) => state.chat);
  const { user } = useAuth();
  
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000';
  const roomMessages = activeRoomId ? messages[activeRoomId] || [] : [];

  const token = localStorage.getItem('access');

  // 1. Initialize room
  useEffect(() => {
    if (!activeRoomId && user) {
      dispatch(getOrCreateRoom());
    }
  }, [activeRoomId, dispatch, user]);

  // 2. WebSocket Connection
  useEffect(() => {
    if (activeRoomId && token) {
      const wsUrl = `${WS_BASE_URL}/ws/customer-support/${activeRoomId}/`;

      chatWebSocket.connect(wsUrl, token).then(() => {
        dispatch(setConnected(true));
        dispatch(fetchMessages({ roomId: activeRoomId }));
        chatWebSocket.send({ type: 'mark_read' });
      }).catch(console.error);

      const cleanupAll = chatWebSocket.on('all', (data: any) => {
        if (data.type === 'new_message') {
          dispatch(addMessage({
            messageId: data.message_id || `${Date.now()}`,
            room: activeRoomId,
            content: data.content,
            sender: data.sender_id,
            senderEmail: data.sender_email,
            senderType: data.sender_type,
            isRead: false,
            createdAt: data.created_at || new Date().toISOString()
          } as any));
          
          setTimeout(() => { chatWebSocket.send({ type: 'mark_read' }); dispatch(markMessagesRead()); }, 800);
        } 
        else if (data.type === 'typing') {
          if (data.sender_type !== 'customer') dispatch(setTyping(data.is_typing));
        } 
        else if (data.type === 'user_status') {
          if (data.sender_type !== 'customer') dispatch(setOtherUserOnline(data.is_online));
        }
      });

      return () => {
        cleanupAll();
        chatWebSocket.disconnect();
        dispatch(setConnected(false));
        dispatch(setOtherUserOnline(false));
      };
    }
  }, [activeRoomId, token, dispatch]);

  // 3. Auto Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages, isTyping]);

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (!isConnected) return;
    
    chatWebSocket.send({ type: 'typing', is_typing: true });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      chatWebSocket.send({ type: 'typing', is_typing: false });
    }, 2000);
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !isConnected) return;
    chatWebSocket.send({ type: 'chat_message', message: newMessage.trim() });
    chatWebSocket.send({ type: 'typing', is_typing: false });
    setNewMessage('');
  };

  const formatTime = (dateString: string) => {
    try { return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ""; }
  };

  if (!user) {
    return <div className="flex h-[60vh] items-center justify-center">Please login to access support.</div>;
  }

  return (
    <div className="container max-w-4xl mx-auto py-4 md:py-8 h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex flex-col bg-background border rounded-lg shadow-sm overflow-hidden h-full">
        {/* Header */}
        <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg">Customer Support</h1>
            <p className="text-sm opacity-90 flex items-center gap-2">
              {otherUserOnline ? (
                <><span className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse"/> Support Agent Online</>
              ) : (
                <><span className="w-2.5 h-2.5 bg-primary-foreground/50 rounded-full"/> We'll reply as soon as possible</>
              )}
            </p>
          </div>
          <Info className="w-5 h-5 opacity-80" />
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-muted/10">
          {!activeRoomId ? (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground gap-3">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p>Initializing your secure chat...</p>
            </div>
          ) : roomMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4 text-2xl">👋</div>
              <p>Hi {user.firstName}! How can we help you today?</p>
            </div>
          ) : (
            roomMessages.map((msg, idx) => {
              const isCustomer = msg.senderType === 'customer';
              return (
                <div key={msg.messageId || idx} className={`flex w-full ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${isCustomer ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-background border rounded-bl-sm'}`}>
                    {!isCustomer && <div className="text-[11px] font-semibold text-primary mb-1 tracking-wide">SUPPORT</div>}
                    <p className="leading-relaxed text-sm md:text-base break-words whitespace-pre-wrap">{msg.content}</p>
                    <div className={`text-[10px] mt-2 text-right ${isCustomer ? 'opacity-70' : 'text-muted-foreground'}`}>
                      {formatTime(msg.createdAt)}
                    </div>
                  </div>
                </div>
              )
            })
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-background border rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form onSubmit={sendMessage} className="p-3 md:p-4 bg-background border-t flex items-center gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={handleTyping}
            placeholder={isConnected ? "Type your message..." : "Connecting..."}
            disabled={!isConnected}
            className="flex-1 px-4 py-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-sm md:text-base"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || !isConnected}
            className="w-12 h-12 shrink-0 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-50 hover:shadow-md transition-all active:scale-95"
          >
            {isConnected ? <Send className="h-5 w-5 ml-1" /> : <Loader2 className="h-5 w-5 animate-spin"/>}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CustomerChatPage;
