import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Search, Send, User, Loader2, ArrowLeft } from 'lucide-react';
import type { RootState, AppDispatch } from '@/app/store';
import { fetchRooms, fetchMessages } from '@/features/chat/chat.thunks';
import { setActiveRoom, setConnected, addMessage, markMessagesRead, resetChat, setTyping, setOtherUserOnline } from '@/features/chat/chat.slice';
import { chatWebSocket } from '@/services/websocket';
import { PageHeader } from '@/components/admin/PageHeader';
import { Button } from '@/components/ui/button';

const AdminChatPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { rooms, activeRoomId, messages, isConnected, isLoading, isTyping, otherUserOnline } = useSelector((state: RootState) => state.chat);
  const { access: token } = useSelector((state: RootState) => state.auth);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000'; 
  const activeRoom = rooms.find(r => r.chatRoomId === activeRoomId);
  const roomMessages = activeRoomId ? messages[activeRoomId] || [] : [];

  useEffect(() => {
    dispatch(fetchRooms());
    return () => { dispatch(resetChat()); chatWebSocket.disconnect(); };
  }, [dispatch]);

  useEffect(() => {
    if (activeRoomId && token) {
      const wsUrl = `${WS_BASE_URL}/ws/customer-support/${activeRoomId}/`;

      chatWebSocket.connect(wsUrl, token).then(() => {
        dispatch(setConnected(true));
        dispatch(fetchMessages({ roomId: activeRoomId }));
        chatWebSocket.send({ type: 'mark_read' });
      }).catch(err => console.error(err));

      const cleanupAll = chatWebSocket.on('all', (data: any) => {
        if (data.type === 'new_message') {
           dispatch(addMessage({
            messageId: data.message_id || `${Date.now()}`,
            room: activeRoomId,
            content: data.content,
            senderEmail: data.sender_email,
            senderType: data.sender_type,
            isRead: false,
            createdAt: data.created_at || new Date().toISOString()
          } as any));
          setTimeout(() => { chatWebSocket.send({ type: 'mark_read' }); dispatch(markMessagesRead()); }, 800);
        }
        else if (data.type === 'typing') {
          if (data.sender_type === 'customer') dispatch(setTyping(data.is_typing));
        }
        else if (data.type === 'user_status') {
           if (data.sender_type === 'customer') dispatch(setOtherUserOnline(data.is_online));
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages, isTyping]);

  const handleSelectRoom = (roomId: string) => {
    if (roomId !== activeRoomId) dispatch(setActiveRoom(roomId));
  };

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

  const filteredRooms = rooms.filter(room => 
    room.customerEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    room.customerName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] md:h-[calc(100vh-8rem)]">
      <div className="hidden md:block">
        <PageHeader title="Support Chat" />
      </div>

      <div className="flex flex-1 border rounded-lg overflow-hidden bg-background shadow-sm relative">
        
        {/* Sidebar - Hidden on mobile if a room is active */}
        <div className={`w-full md:w-80 border-r flex-col bg-muted/10 ${activeRoomId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b shrink-0">
            <h2 className="font-bold text-lg mb-3 md:hidden">Support Messages</h2>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input type="text" placeholder="Search customers..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-8 pr-4 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"/>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoading && <div className="p-4 text-center"><Loader2 className="animate-spin h-5 w-5 mx-auto text-muted-foreground"/></div>}
            {filteredRooms.map(room => (
              <div key={room.chatRoomId} onClick={() => handleSelectRoom(room.chatRoomId)} className={`flex items-center gap-3 p-4 border-b cursor-pointer transition-colors ${activeRoomId === room.chatRoomId ? 'bg-primary/10 border-l-4 border-l-primary' : 'hover:bg-muted/50'}`}>
                <div className="w-12 h-12 shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                  {room.customerName ? room.customerName.charAt(0).toUpperCase() : <User className="w-6 h-6"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold truncate">{room.customerName || 'Customer'}</h4>
                  <p className="text-xs text-muted-foreground truncate">{room.customerEmail}</p>
                </div>
                {room.unreadCount > 0 && <span className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5 rounded-full">{room.unreadCount}</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area - Hidden on mobile if NO room is active */}
        <div className={`flex-1 flex-col bg-background h-full ${!activeRoomId ? 'hidden md:flex' : 'flex'}`}>
          {activeRoom ? (
            <>
              {/* Header */}
              <div className="p-3 md:p-4 border-b flex items-center gap-3 shrink-0">
                <Button variant="ghost" size="icon" className="md:hidden mr-1" onClick={() => dispatch(setActiveRoom(null))}>
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                  <h3 className="font-semibold text-base md:text-lg">{activeRoom.customerName || 'Customer'}</h3>
                  <p className="text-xs md:text-sm text-muted-foreground">{activeRoom.customerEmail}</p>
                </div>
                <div className="ml-auto flex items-center gap-2 text-xs">
                  {otherUserOnline ? (
                    <span className="flex items-center gap-1 text-green-600"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"/> <span className="hidden md:inline">Online</span></span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted-foreground"><span className="w-2 h-2 bg-gray-400 rounded-full"/> <span className="hidden md:inline">Offline</span></span>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-muted/5">
                {roomMessages.map((msg, idx) => {
                  const isAdmin = msg.senderType === 'admin';
                  return (
                    <div key={msg.messageId || idx} className={`flex w-full ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm ${isAdmin ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-background border rounded-bl-sm'}`}>
                        <p className="text-sm leading-relaxed">{msg.content}</p>
                        <div className={`text-[10px] mt-1 ${isAdmin ? 'text-primary-foreground/70 text-right' : 'text-muted-foreground'}`}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="text-xs text-muted-foreground italic flex items-center gap-1 bg-background px-3 py-2 rounded-2xl border shadow-sm">
                      typing
                      <span className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce"></span>
                      <span className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                      <span className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={sendMessage} className="p-3 md:p-4 border-t flex gap-2 shrink-0 bg-background">
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleTyping}
                  placeholder="Type your message..."
                  disabled={!isConnected}
                  className="flex-1 px-4 py-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 text-sm md:text-base"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || !isConnected}
                  className="w-12 h-12 md:w-auto md:h-auto md:px-6 md:py-2 shrink-0 bg-primary text-primary-foreground rounded-full md:rounded-md disabled:opacity-50 flex items-center justify-center md:gap-2 active:scale-95 transition-transform"
                >
                  <span className="hidden md:inline">Send</span> <Send className="w-5 h-5 md:w-4 md:h-4 md:ml-1" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 hidden md:flex items-center justify-center text-muted-foreground">
              Select a customer to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminChatPage;
