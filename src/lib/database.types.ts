export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";
export type MemberRole = "owner" | "staff";
export type AppLocale = "pt" | "en";

export interface Database {
  public: {
    Tables: {
      bakeries: {
        Row: {
          id: string;
          name: string;
          slug: string;
          timezone: string;
          locale_default: AppLocale;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          timezone?: string;
          locale_default?: AppLocale;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          timezone?: string;
          locale_default?: AppLocale;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      bakery_members: {
        Row: {
          bakery_id: string;
          user_id: string;
          role: MemberRole;
          created_at: string;
        };
        Insert: {
          bakery_id: string;
          user_id: string;
          role: MemberRole;
          created_at?: string;
        };
        Update: {
          bakery_id?: string;
          user_id?: string;
          role?: MemberRole;
          created_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          bakery_id: string;
          name_pt: string;
          name_en: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          bakery_id: string;
          name_pt: string;
          name_en: string;
          active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          bakery_id?: string;
          name_pt?: string;
          name_en?: string;
          active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      availability_rules: {
        Row: {
          id: string;
          bakery_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          slot_minutes: number;
          capacity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          bakery_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          slot_minutes: number;
          capacity: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          bakery_id?: string;
          weekday?: number;
          start_time?: string;
          end_time?: string;
          slot_minutes?: number;
          capacity?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          bakery_id: string;
          customer_name: string;
          customer_phone: string;
          customer_email: string | null;
          locale: AppLocale;
          slot_start: string;
          slot_end: string;
          notes: string;
          status: BookingStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          bakery_id: string;
          customer_name: string;
          customer_phone: string;
          customer_email?: string | null;
          locale?: AppLocale;
          slot_start: string;
          slot_end: string;
          notes?: string;
          status?: BookingStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          bakery_id?: string;
          customer_name?: string;
          customer_phone?: string;
          customer_email?: string | null;
          locale?: AppLocale;
          slot_start?: string;
          slot_end?: string;
          notes?: string;
          status?: BookingStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_booking: {
        Args: {
          p_bakery_slug: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email?: string | null;
          p_locale?: string;
          p_slot_start: string;
          p_slot_end: string;
          p_notes?: string;
        };
        Returns: Database["public"]["Tables"]["bookings"]["Row"];
      };
      get_slot_occupancy: {
        Args: {
          p_bakery_slug: string;
          p_from: string;
          p_to: string;
        };
        Returns: { slot_start: string; booked: number }[];
      };
      create_bakery_with_owner: {
        Args: {
          p_name: string;
          p_slug: string;
          p_timezone?: string;
          p_locale_default?: string;
        };
        Returns: Database["public"]["Tables"]["bakeries"]["Row"];
      };
      get_booking_summary: {
        Args: { p_booking_id: string };
        Returns: {
          id: string;
          bakery_name: string;
          bakery_slug: string;
          timezone: string;
          customer_name: string;
          slot_start: string;
          slot_end: string;
          status: string;
          notes: string;
        }[];
      };
      is_bakery_member: {
        Args: { p_bakery_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Bakery = Database["public"]["Tables"]["bakeries"]["Row"];
export type AvailabilityRule =
  Database["public"]["Tables"]["availability_rules"]["Row"];
export type Booking = Database["public"]["Tables"]["bookings"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
