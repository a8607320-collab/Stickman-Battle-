type Listener = (msg: any) => void;

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  public playerId: string | null = null;
  public connected = false;
  private intentionalClose = false;

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    this.intentionalClose = false;
    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(this.getWsUrl());
        this.ws = ws;

        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 7000);

        ws.onopen = () => {
          clearTimeout(timeout);
          this.connected = true;
          this.emit({ type: '_ws_open' });
          resolve();
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === 'connected' && msg.playerId) {
              this.playerId = msg.playerId;
            }
            this.emit(msg);
          } catch {
            // ignore malformed
          }
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          this.connected = false;
          this.emit({ type: '_ws_close' });
          if (!this.intentionalClose && !this.reconnectTimer) {
            this.reconnectTimer = setTimeout(() => {
              this.reconnectTimer = null;
              this.connect().catch(() => {});
            }, 2500);
          }
        };

        ws.onerror = () => {
          clearTimeout(timeout);
          this.connected = false;
          reject(new Error('Unable to reach multiplayer server'));
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  disconnect() {
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }

  onMessage(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(msg: any) {
    for (const fn of this.listeners) {
      fn(msg);
    }
  }

  send(payload: object) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}

export const mpClient = new MultiplayerClient();
