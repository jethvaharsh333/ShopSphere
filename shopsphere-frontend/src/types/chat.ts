export interface Message {
  messageId: string;   // Changed from message_id
  room: string;
  sender: string;
  senderEmail: string; // Changed from sender_email
  senderType: 'customer' | 'admin'; // Changed from sender_type
  content: string;
  isRead: boolean;     // Changed from is_read
  createdAt: string;   // Changed from created_at
}

export interface ChatRoom {
  chatRoomId: string;    // Changed from chat_room_id
  customer: string;
  customerEmail: string; // Changed
  customerName: string;  // Changed
  isActive: boolean;     // Changed
  lastMessage: Message | null; // Changed
  unreadCount: number;   // Changed
  updatedAt: string;     // Changed
}
