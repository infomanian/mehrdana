import type { ConnectionStatus, Json } from "@/types/database";

/** Shared networking types (imported by server pages and client components). */

export type Attendee = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  profession: string | null;
  bio: string | null;
  interests: string[];
  social_links: Json;
  matched_interests: string[];
};

export type Conversation = {
  connection_id: string;
  other_id: string;
  other_name: string | null;
  other_avatar: string | null;
  other_profession: string | null;
  last_message: string | null;
  last_message_at: string | null;
};

export type IncomingRequest = {
  connection_id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  profession: string | null;
  created_at: string;
};

export type DmMessage = {
  id: string;
  connection_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender_name: string | null;
  sender_avatar: string | null;
};

/** One row of get_dm_unread_counts(): unread messages per conversation. */
export type DmUnreadCount = {
  connection_id: string;
  unread_count: number;
};

/** Turns the RPC rows into a lookup keyed by connection id. */
export function buildUnreadCountMap(rows: DmUnreadCount[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of rows) {
    if (row.unread_count > 0) map[row.connection_id] = row.unread_count;
  }
  return map;
}

/** Connection state of a given user, as seen by the signed-in viewer. */
export type ConnectionState =
  | { kind: "none" }
  | { kind: "pending_sent" }
  | { kind: "pending_received"; connectionId: string }
  | { kind: "friends"; connectionId: string };

/** A row of the `connections` table, as selected by the pages below. */
export type ConnectionRow = {
  id: string;
  requester_id: string;
  receiver_id: string;
  status: ConnectionStatus;
};

/**
 * Collapses the viewer's connection rows into "what is the state with this
 * person" entries, so a profile list only needs one map lookup per card.
 */
export function buildConnectionStateMap(
  connections: ConnectionRow[],
  userId: string,
): Map<string, ConnectionState> {
  const states = new Map<string, ConnectionState>();

  for (const connection of connections) {
    const otherId =
      connection.requester_id === userId ? connection.receiver_id : connection.requester_id;

    if (connection.status === "accepted") {
      states.set(otherId, { kind: "friends", connectionId: connection.id });
    } else if (connection.status === "pending") {
      states.set(
        otherId,
        connection.requester_id === userId
          ? { kind: "pending_sent" }
          : { kind: "pending_received", connectionId: connection.id },
      );
    }
  }

  return states;
}
