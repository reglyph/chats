import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ChatMessage, SendPayload } from '@reglyph/chats';

export type Role = 'customer' | 'agent';
export type Receipt = Pick<ChatMessage, 'id' | 'createdAt'>;
type Reply = { seq: number; result?: unknown; error?: string };
type Broadcast = { event: 'message'; row: ChatMessage; operationId?: string };
type Pending = {
  operationId: string | undefined;
  finish: (reply: Reply) => void;
};

export function useRoom(role: Role) {
  const cache = useQueryClient();
  const key = useMemo(() => ['order', '4821', role] as const, [role]);
  const [connected, setConnected] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const sequence = useRef(0);
  const pending = useRef(new Map<number, Pending>());
  const attempt = useRef<{ body: string; id: string } | null>(null);

  useEffect(() => {
    let retry: number;
    const queue = pending.current;
    function disconnect(ws: WebSocket) {
      if (socket.current !== ws) return;
      socket.current = null;
      for (const [seq, request] of queue)
        request.finish({ seq, error: 'Disconnected' });
    }
    function connect() {
      const ws = new WebSocket('/ws/' + role);
      socket.current = ws;
      ws.onopen = () => {
        if (socket.current === ws) setConnected(true);
      };
      ws.onmessage = ({ data }) => {
        if (socket.current !== ws) return;
        const frame: Broadcast | Reply = JSON.parse(data);
        if (!('event' in frame)) {
          queue.get(frame.seq)?.finish(frame);
          return;
        }
        // Only a server event appends a row. Its sender can also use it as a receipt.
        const { row, operationId } = frame;
        cache.setQueryData<ChatMessage[]>(key, (rows = []) =>
          rows.some((item) => item.id === row.id)
            ? rows
            : [...rows.slice(-199), row],
        );
        if (operationId) {
          for (const [seq, request] of queue) {
            if (request.operationId === operationId)
              request.finish({
                seq,
                result: { id: row.id, createdAt: row.createdAt },
              });
          }
        }
      };
      ws.onclose = () => {
        if (socket.current !== ws) return;
        disconnect(ws);
        setConnected(false);
        retry = window.setTimeout(connect, 1000);
      };
    }
    connect();
    return () => {
      window.clearTimeout(retry);
      const ws = socket.current;
      if (ws) {
        disconnect(ws);
        ws.close();
      }
    };
  }, [cache, key, role]);

  function request<T>(
    action: 'history' | 'send',
    draft?: SendPayload,
    operationId?: string,
  ) {
    return new Promise<T>((resolve, reject) => {
      const ws = socket.current;
      if (ws?.readyState !== WebSocket.OPEN)
        return reject(new Error('Offline'));
      const seq = ++sequence.current;
      const timer = window.setTimeout(() => {
        pending.current.delete(seq);
        reject(new Error('No response from server'));
        ws.close();
      }, 8000);
      pending.current.set(seq, {
        operationId,
        finish({ result, error }) {
          window.clearTimeout(timer);
          pending.current.delete(seq);
          if (error) reject(new Error(error));
          else resolve(result as T);
        },
      });
      ws.send(JSON.stringify({ seq, action, draft, operationId }));
    });
  }

  async function send(draft: SendPayload) {
    // This key belongs to the transport. The server assigns the message ID and time.
    const body = JSON.stringify([role, draft.text, draft.replyToId]);
    if (attempt.current?.body !== body)
      attempt.current = { body, id: crypto.randomUUID() };
    const operation = attempt.current;
    const receipt = await request<Receipt>('send', draft, operation.id);
    if (attempt.current === operation) attempt.current = null;
    return receipt;
  }

  return {
    key,
    connected,
    history: () => request<ChatMessage[]>('history'),
    send,
  };
}
