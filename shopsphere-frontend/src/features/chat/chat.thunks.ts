import { createAsyncThunk } from '@reduxjs/toolkit';
import { chatAPI } from './services/chat.api';
import type { ChatRoom, Message } from '@/types/chat';

export const fetchRooms = createAsyncThunk<ChatRoom[]>(
  'chat/fetchRooms',
  async (_, { rejectWithValue }) => {
    try {
      return await chatAPI.getRooms();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch chat rooms');
    }
  }
);

export const getOrCreateRoom = createAsyncThunk<ChatRoom>(
  'chat/getOrCreateRoom',
  async (_, { rejectWithValue }) => {
    try {
      return await chatAPI.getOrCreateRoom();
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to initialize chat');
    }
  }
);

export const fetchMessages = createAsyncThunk<{ roomId: string; messages: Message[] }, { roomId: string }>(
  'chat/fetchMessages',
  async ({ roomId }, { rejectWithValue }) => {
    try {
      const messages = await chatAPI.getMessages(roomId);
      return { roomId, messages };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to load messages');
    }
  }
);
