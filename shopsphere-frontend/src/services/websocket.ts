type EventHandler = (data: any) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Record<string, EventHandler[]> = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(url: string, token: string): Promise<void> {
    console.log(`[WebSocket] Attempting to connect: ${url}?token=${token}`);
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        console.log("[WebSocket] Already connected.");
        resolve();
        return;
      }

      this.ws = new WebSocket(`${url}?token=${token}`);

      this.ws.onopen = () => {
        console.log("[WebSocket] Connection established.");
        this.reconnectAttempts = 0;
        resolve();
      };

      this.ws.onmessage = (event) => {
        console.log("[WebSocket] Message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          this.notifyListeners('all', data);
          if (data.type) {
            this.notifyListeners(data.type, data);
          }
        } catch (e) {
          console.error("[WebSocket] Parsing error:", e);
        }
      };

      this.ws.onerror = (error) => {
        console.error("[WebSocket] Error occurred:", error);
        reject(error);
      };

      this.ws.onclose = (event) => {
        console.warn(`[WebSocket] Connection closed. Code=${event.code}, Reason=${event.reason}, Clean=${event.wasClean}`);
        if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const delay = 2000 * this.reconnectAttempts;
          console.log(`[WebSocket] Attempting reconnect #${this.reconnectAttempts} in ${delay}ms...`);
          setTimeout(() => {
            this.connect(url, token).catch(err => {
              console.error("[WebSocket] Reconnect failed:", err);
            });
          }, delay);
        } else {
          console.error("[WebSocket] Max reconnect attempts reached or clean close.");
        }
      };
    });
  }

  disconnect() {
    if (this.ws) {
      console.log("[WebSocket] Disconnecting...");
      this.ws.close(1000, "User disconnected");
      this.ws = null;
    }
  }

  send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      console.log("[WebSocket] Sending data:", data);
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn("[WebSocket] Cannot send, connection not open.");
    }
  }

  on(event: string, handler: EventHandler) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(handler);
    console.log(`[WebSocket] Listener added for event: ${event}`);

    return () => {
      this.listeners[event] = this.listeners[event].filter(h => h !== handler);
      console.log(`[WebSocket] Listener removed for event: ${event}`);
    };
  }

  private notifyListeners(event: string, data: any) {
    console.log(`[WebSocket] Notifying listeners for event: ${event}`, data);
    if (this.listeners[event]) {
      this.listeners[event].forEach(handler => handler(data));
    }
  }
}

export const chatWebSocket = new WebSocketService();
