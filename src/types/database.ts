/**
 * Hand-written Supabase types that mirror supabase/migrations.
 * Regenerate with the Supabase CLI once a live project is connected:
 *   npx supabase gen types typescript --project-id <ref> > src/types/database.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "user" | "speaker" | "admin";
export type EventStatus = "upcoming" | "live" | "past";
export type TicketType = "in_person" | "online" | "recording_only";
export type PaymentGateway = "fidibo" | "stripe" | "paypal";
export type CurrencyCode = "IRR" | "USD";
export type TicketStatus = "pending" | "verified" | "rejected";
export type ReportStatus = "open" | "resolved";
export type ConnectionStatus = "pending" | "accepted" | "rejected";
export type EventPersonRole = "speaker" | "instructor" | "facilitator";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          profession: string | null;
          interests: string[];
          social_links: Json;
          role: UserRole;
          is_public: boolean;
          is_banned: boolean;
          banned_at: string | null;
          banned_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          profession?: string | null;
          interests?: string[];
          social_links?: Json;
          role?: UserRole;
          is_public?: boolean;
          is_banned?: boolean;
          banned_at?: string | null;
          banned_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          profession?: string | null;
          interests?: string[];
          social_links?: Json;
          role?: UserRole;
          is_public?: boolean;
          is_banned?: boolean;
          banned_at?: string | null;
          banned_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          category_id: string | null;
          speaker_id: string | null;
          status: EventStatus;
          event_date: string;
          location_address: string | null;
          fidibo_url: string | null;
          price_in_person_irr: number | null;
          price_online_irr: number | null;
          price_in_person_usd: number | null;
          price_online_usd: number | null;
          recording_price_irr: number | null;
          recording_price_usd: number | null;
          cover_image_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          category_id?: string | null;
          speaker_id?: string | null;
          status?: EventStatus;
          event_date: string;
          location_address?: string | null;
          fidibo_url?: string | null;
          price_in_person_irr?: number | null;
          price_online_irr?: number | null;
          price_in_person_usd?: number | null;
          price_online_usd?: number | null;
          recording_price_irr?: number | null;
          recording_price_usd?: number | null;
          cover_image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          category_id?: string | null;
          speaker_id?: string | null;
          status?: EventStatus;
          event_date?: string;
          location_address?: string | null;
          fidibo_url?: string | null;
          price_in_person_irr?: number | null;
          price_online_irr?: number | null;
          price_in_person_usd?: number | null;
          price_online_usd?: number | null;
          recording_price_irr?: number | null;
          recording_price_usd?: number | null;
          cover_image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_speaker_id_fkey";
            columns: ["speaker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      event_people: {
        Row: {
          id: string;
          event_id: string;
          profile_id: string;
          role: EventPersonRole;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          profile_id: string;
          role: EventPersonRole;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          profile_id?: string;
          role?: EventPersonRole;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_people_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_people_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tickets: {
        Row: {
          id: string;
          user_id: string;
          event_id: string;
          ticket_type: TicketType;
          payment_gateway: PaymentGateway;
          amount_paid: number | null;
          currency: CurrencyCode;
          external_ticket_code: string | null;
          payment_reference: string | null;
          status: TicketStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_id: string;
          ticket_type: TicketType;
          payment_gateway: PaymentGateway;
          amount_paid?: number | null;
          currency: CurrencyCode;
          external_ticket_code?: string | null;
          payment_reference?: string | null;
          status?: TicketStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          event_id?: string;
          ticket_type?: TicketType;
          payment_gateway?: PaymentGateway;
          amount_paid?: number | null;
          currency?: CurrencyCode;
          external_ticket_code?: string | null;
          payment_reference?: string | null;
          status?: TicketStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      valid_fidibo_codes: {
        Row: {
          id: string;
          event_id: string;
          code: string;
          ticket_type: TicketType;
          is_used: boolean;
          used_by: string | null;
          used_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          code: string;
          ticket_type: TicketType;
          is_used?: boolean;
          used_by?: string | null;
          used_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          code?: string;
          ticket_type?: TicketType;
          is_used?: boolean;
          used_by?: string | null;
          used_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "valid_fidibo_codes_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      event_messages: {
        Row: {
          id: string;
          event_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          sender_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          sender_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_messages_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_blocks: {
        Row: {
          id: string;
          blocker_id: string;
          blocked_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          blocker_id: string;
          blocked_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          blocker_id?: string;
          blocked_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          reported_user_id: string;
          message_id: string | null;
          reason: string;
          note: string | null;
          status: ReportStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          reported_user_id: string;
          message_id?: string | null;
          reason: string;
          note?: string | null;
          status?: ReportStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          reported_user_id?: string;
          message_id?: string | null;
          reason?: string;
          note?: string | null;
          status?: ReportStatus;
          created_at?: string;
        };
        Relationships: [];
      };
      connections: {
        Row: {
          id: string;
          requester_id: string;
          receiver_id: string;
          status: ConnectionStatus;
          requester_last_read_at: string | null;
          receiver_last_read_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          receiver_id: string;
          status?: ConnectionStatus;
          requester_last_read_at?: string | null;
          receiver_last_read_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          requester_id?: string;
          receiver_id?: string;
          status?: ConnectionStatus;
          requester_last_read_at?: string | null;
          receiver_last_read_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      direct_messages: {
        Row: {
          id: string;
          connection_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          connection_id: string;
          sender_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          connection_id?: string;
          sender_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      event_access: {
        Row: {
          event_id: string;
          skyroom_link: string | null;
          recording_media_url: string | null;
          updated_at: string;
        };
        Insert: {
          event_id: string;
          skyroom_link?: string | null;
          recording_media_url?: string | null;
          updated_at?: string;
        };
        Update: {
          event_id?: string;
          skyroom_link?: string | null;
          recording_media_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "event_access_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: true;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ];
      };
      app_settings: {
        Row: {
          id: boolean;
          open_event_access: boolean;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          id?: boolean;
          open_event_access?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          id?: boolean;
          open_event_access?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "app_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_banned: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      has_event_access: {
        Args: { p_event_id: string };
        Returns: boolean;
      };
      open_event_access: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      get_event_access: {
        Args: { p_event_id: string };
        Returns: { skyroom_link: string | null; recording_media_url: string | null }[];
      };
      get_my_ticket_history: {
        Args: Record<string, never>;
        Returns: {
          ticket_id: string;
          event_id: string;
          event_title: string;
          event_date: string;
          cover_image_url: string | null;
          ticket_type: TicketType;
          status: TicketStatus;
          payment_gateway: PaymentGateway;
          amount_paid: number | null;
          currency: CurrencyCode;
          created_at: string;
        }[];
      };
      verify_fidibo_code: {
        Args: { p_event_id: string; p_code: string };
        Returns: {
          status: string;
          ticket_type: TicketType | null;
          ticket_id: string | null;
        }[];
      };
      get_event_messages: {
        Args: { p_event_id: string; p_before?: string | null; p_limit?: number };
        Returns: {
          id: string;
          event_id: string;
          sender_id: string;
          content: string;
          created_at: string;
          sender_name: string | null;
          sender_avatar: string | null;
        }[];
      };
      get_reports: {
        Args: Record<string, never>;
        Returns: {
          id: string;
          reason: string;
          note: string | null;
          status: ReportStatus;
          created_at: string;
          reporter_name: string | null;
          reported_name: string | null;
          reported_user_id: string | null;
          reported_banned: boolean | null;
          message_content: string | null;
          message_id: string | null;
          event_id: string | null;
          event_title: string | null;
        }[];
      };
      can_message_connection: {
        Args: { p_connection_id: string };
        Returns: boolean;
      };
      mark_connection_read: {
        Args: { p_connection_id: string };
        Returns: undefined;
      };
      get_dm_unread_counts: {
        Args: Record<string, never>;
        Returns: { connection_id: string; unread_count: number }[];
      };
      get_event_attendees: {
        Args: { p_event_id: string; p_interest?: string | null; p_common?: boolean };
        Returns: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          profession: string | null;
          bio: string | null;
          interests: string[];
          social_links: Json;
          matched_interests: string[];
        }[];
      };
      get_conversations: {
        Args: Record<string, never>;
        Returns: {
          connection_id: string;
          other_id: string;
          other_name: string | null;
          other_avatar: string | null;
          other_profession: string | null;
          last_message: string | null;
          last_message_at: string | null;
        }[];
      };
      get_incoming_requests: {
        Args: Record<string, never>;
        Returns: {
          connection_id: string;
          user_id: string;
          full_name: string | null;
          avatar_url: string | null;
          profession: string | null;
          created_at: string;
        }[];
      };
      get_connection_partner: {
        Args: { p_connection_id: string };
        Returns: {
          other_id: string;
          other_name: string | null;
          other_avatar: string | null;
        }[];
      };
      get_direct_messages: {
        Args: { p_connection_id: string; p_before?: string | null; p_limit?: number };
        Returns: {
          id: string;
          connection_id: string;
          sender_id: string;
          content: string;
          created_at: string;
          sender_name: string | null;
          sender_avatar: string | null;
        }[];
      };
    };
    Enums: {
      user_role: UserRole;
      event_status: EventStatus;
      ticket_type: TicketType;
      payment_gateway: PaymentGateway;
      currency_code: CurrencyCode;
      ticket_status: TicketStatus;
      report_status: ReportStatus;
      connection_status: ConnectionStatus;
      event_person_role: EventPersonRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
