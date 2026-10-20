import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { fetchRooms, getOrCreateRoom, fetchMessages } from './chat.thunks';
import type { ChatRoom, Message } from '@/types/chat';

interface ChatState {
  rooms: ChatRoom[];
  activeRoomId: string | null;
  messages: Record<string, Message[]>;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  unreadCount: number;
  isChatOpen: boolean;
  
  // NEW STATE
  isTyping: boolean;
  otherUserOnline: boolean;
}

const initialState: ChatState = {
  rooms: [],
  activeRoomId: null,
  messages: {},
  isConnected: false,
  isLoading: false,
  error: null,
  unreadCount: 0,
  isChatOpen: false,
  isTyping: false,
  otherUserOnline: false,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setConnected: (state, action: PayloadAction<boolean>) => { state.isConnected = action.payload; },
    setActiveRoom: (state, action: PayloadAction<string | null>) => { state.activeRoomId = action.payload; },
    toggleChat: (state) => { state.isChatOpen = !state.isChatOpen; },
    resetChat: () => initialState,
    
    // NEW REDUCERS
    setTyping: (state, action: PayloadAction<boolean>) => { state.isTyping = action.payload; },
    setOtherUserOnline: (state, action: PayloadAction<boolean>) => { state.otherUserOnline = action.payload; },
    
    addMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      const roomId = message.room || state.activeRoomId;
      if (!roomId) return;

      if (!state.messages[roomId]) state.messages[roomId] = [];

      const exists = state.messages[roomId].some(m => m.messageId === message.messageId);
      if (!exists) {
        state.messages[roomId].push(message);
      }

      const room = state.rooms.find(r => r.chatRoomId === roomId);
      if (room) {
        room.lastMessage = message;
        room.updatedAt = message.createdAt;
        state.rooms.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      }
    },
    markMessagesRead: (state) => {
      const roomId = state.activeRoomId;
      if (roomId && state.messages[roomId]) {
        state.messages[roomId] = state.messages[roomId].map(msg => ({ ...msg, isRead: true }));
        const room = state.rooms.find(r => r.chatRoomId === roomId);
        if (room) room.unreadCount = 0;
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchRooms.fulfilled, (state, action) => {
      state.isLoading = false;
      state.rooms = action.payload;
    });
    builder.addCase(getOrCreateRoom.fulfilled, (state, action) => {
      const room = action.payload;
      const exists = state.rooms.some(r => r.chatRoomId === room.chatRoomId);
      if (!exists) state.rooms.unshift(room);
      state.activeRoomId = room.chatRoomId; 
    });
    builder.addCase(fetchMessages.fulfilled, (state, action) => {
      const { roomId, messages } = action.payload;
      state.messages[roomId] = messages;
    });
  }
});

export const { 
  setConnected, setActiveRoom, toggleChat, resetChat, 
  addMessage, markMessagesRead, setTyping, setOtherUserOnline 
} = chatSlice.actions;

export default chatSlice.reducer;
