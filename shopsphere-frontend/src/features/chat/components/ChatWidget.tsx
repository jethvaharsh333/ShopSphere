import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import type { RootState, AppDispatch } from '@/app/store';
import { getOrCreateRoom, fetchMessages } from '../chat.thunks';
import { setConnected, addMessage, markMessagesRead, toggleChat } from '../chat.slice';
import { chatWebSocket } from '@/services/websocket';

const ChatWidget: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { activeRoomId, messages, isConnected, isChatOpen, unreadCount } = useSelector((state: RootState) => state.chat);
  const { user, access: token } = useSelector((state: RootState) => state.auth);
  
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000';

  const roomMessages = activeRoomId ? messages[activeRoomId] || [] : [];

  // 1. Fetch Room via HTTP (Returns CamelCase)
  useEffect(() => {
    if (isChatOpen && !activeRoomId && user) {
      dispatch(getOrCreateRoom());
    }
  }, [isChatOpen, activeRoomId, dispatch, user]);

  // 2. Connect WebSocket
  useEffect(() => {
    if (activeRoomId && isChatOpen && token) {
      const wsUrl = `${WS_BASE_URL}/ws/customer-support/${activeRoomId}/`;

      chatWebSocket.connect(wsUrl, token).then(() => {
        dispatch(setConnected(true));
        dispatch(fetchMessages({ roomId: activeRoomId }));
        chatWebSocket.send({ type: 'mark_read' });
      }).catch(console.error);

      // Listen for WebSocket messages (Returns Snake_Case)
      const unsubscribe = chatWebSocket.on('new_message', (data: any) => {
        // MAP SNAKE_CASE TO CAMELCASE HERE
        dispatch(addMessage({
          messageId: data.message_id || `${Date.now()}`,
          room: activeRoomId,
          content: data.content,
          sender: data.sender_id, // Ensure your consumer sends this
          senderEmail: data.sender_email,
          senderType: data.sender_type,
          isRead: false,
          createdAt: data.created_at || new Date().toISOString()
        }));
        
        if (isChatOpen) {
          setTimeout(() => {
            chatWebSocket.send({ type: 'mark_read' });
            dispatch(markMessagesRead());
          }, 800);
        }
      });

      return () => {
        unsubscribe();
        // chatWebSocket.disconnect(); // Keep alive for navigation
      };
    }
  }, [activeRoomId, isChatOpen, token, dispatch]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages, isChatOpen]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !isConnected) return;

    chatWebSocket.send({
      type: 'chat_message',
      content: newMessage.trim(), // Consumer expects 'content'
    });
    setNewMessage('');
  };

  const formatTime = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ""; }
  };

  if (!user || user.userType === 'admin') return null;

  return (
    <>
      <button
        onClick={() => dispatch(toggleChat())}
        className="fixed bottom-5 right-5 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl transition z-50 flex items-center justify-center"
      >
        {isChatOpen ? <X className="h-6 w-6" /> : (
          <>
            <MessageCircle className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </>
        )}
      </button>

      {isChatOpen && (
        <div className="fixed bottom-24 right-5 w-[350px] h-[500px] bg-background border rounded-2xl shadow-2xl flex flex-col z-40 overflow-hidden">
          <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between shadow-sm">
            <div>
              <h3 className="font-semibold">Customer Support</h3>
              <p className="text-xs opacity-90 flex items-center gap-1">
                 {isConnected ? (
                   <><span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/> Online</>
                 ) : (
                   <><span className="w-2 h-2 bg-red-400 rounded-full"/> Connecting...</>
                 )}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-muted/30 space-y-4">
            {/* Messages Logic */}
            {roomMessages.map((msg, idx) => {
              const isCustomer = msg.senderType === 'customer'; // Uses CamelCase now
              return (
                <div key={msg.messageId || idx} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm shadow-sm ${isCustomer ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-background border rounded-bl-sm'}`}>
                    {!isCustomer && <div className="text-[10px] font-semibold text-primary mb-1">Support</div>}
                    <p className="leading-relaxed break-words">{msg.content}</p>
                    <div className={`text-[10px] mt-1 text-right opacity-70`}>
                      {formatTime(msg.createdAt)}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={sendMessage} className="p-3 bg-background border-t flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              disabled={!isConnected}
              className="flex-1 px-4 py-2 text-sm border rounded-full focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || !isConnected}
              className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-50 transition"
            >
              <Send className="h-4 w-4 ml-1" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
