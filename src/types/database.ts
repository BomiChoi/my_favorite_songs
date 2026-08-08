// Hand-written to match supabase/migrations/20260804010000_init_schema.sql.
// Follows the shape produced by `supabase gen types typescript`. Once the
// project is linked to a real Supabase instance, prefer regenerating with:
//   supabase gen types typescript --project-id <project-id> > src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          is_admin: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          name?: string;
          is_admin?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          is_admin?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      artists: {
        Row: {
          id: string;
          name: string;
          real_name: string | null;
          debut_date: string | null;
          birth_date: string | null;
          gender: Database["public"]["Enums"]["artist_gender"] | null;
          agency_id: string | null;
          type: Database["public"]["Enums"]["artist_type"];
          remarks: string | null;
          fandom: string | null;
          official_color: string | null;
          official_color_code: string | null;
          lightstick: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          real_name?: string | null;
          debut_date?: string | null;
          birth_date?: string | null;
          gender?: Database["public"]["Enums"]["artist_gender"] | null;
          agency_id?: string | null;
          type: Database["public"]["Enums"]["artist_type"];
          remarks?: string | null;
          fandom?: string | null;
          official_color?: string | null;
          official_color_code?: string | null;
          lightstick?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          real_name?: string | null;
          debut_date?: string | null;
          birth_date?: string | null;
          gender?: Database["public"]["Enums"]["artist_gender"] | null;
          agency_id?: string | null;
          type?: Database["public"]["Enums"]["artist_type"];
          remarks?: string | null;
          fandom?: string | null;
          official_color?: string | null;
          official_color_code?: string | null;
          lightstick?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artists_agency_id_fkey";
            columns: ["agency_id"];
            isOneToOne: false;
            referencedRelation: "agencies";
            referencedColumns: ["id"];
          },
        ];
      };
      agencies: {
        Row: {
          id: string;
          name: string;
          ceo: string | null;
          founded_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          ceo?: string | null;
          founded_date?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          ceo?: string | null;
          founded_date?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      group_members: {
        Row: {
          id: string;
          group_id: string;
          member_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          member_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          member_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
      albums: {
        Row: {
          id: string;
          artist_id: string;
          title: string;
          album_type: string;
          album_number: number | null;
          release_date: string | null;
          cover_image_url: string | null;
          agency_id: string | null;
          distributor_id: string | null;
          country: string | null;
          remarks: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          artist_id: string;
          title: string;
          album_type: string;
          album_number?: number | null;
          release_date?: string | null;
          cover_image_url?: string | null;
          agency_id?: string | null;
          distributor_id?: string | null;
          country?: string | null;
          remarks?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          artist_id?: string;
          title?: string;
          album_type?: string;
          album_number?: number | null;
          release_date?: string | null;
          cover_image_url?: string | null;
          agency_id?: string | null;
          distributor_id?: string | null;
          country?: string | null;
          remarks?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "albums_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "albums_agency_id_fkey";
            columns: ["agency_id"];
            isOneToOne: false;
            referencedRelation: "agencies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "albums_distributor_id_fkey";
            columns: ["distributor_id"];
            isOneToOne: false;
            referencedRelation: "agencies";
            referencedColumns: ["id"];
          },
        ];
      };
      songs: {
        Row: {
          id: string;
          title: string;
          artist_id: string;
          lyrics: string | null;
          song_key: string | null;
          bpm: number | null;
          genre: string | null;
          remarks: string | null;
          music_video_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          artist_id: string;
          lyrics?: string | null;
          song_key?: string | null;
          bpm?: number | null;
          genre?: string | null;
          remarks?: string | null;
          music_video_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          artist_id?: string;
          lyrics?: string | null;
          song_key?: string | null;
          bpm?: number | null;
          genre?: string | null;
          remarks?: string | null;
          music_video_url?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "songs_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
      song_categories: {
        Row: {
          id: string;
          song_id: string;
          category_id: string;
        };
        Insert: {
          id?: string;
          song_id: string;
          category_id: string;
        };
        Update: {
          id?: string;
          song_id?: string;
          category_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "song_categories_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "song_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      attributes: {
        Row: {
          id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      song_attributes: {
        Row: {
          id: string;
          song_id: string;
          attribute_id: string;
          score: number;
        };
        Insert: {
          id?: string;
          song_id: string;
          attribute_id: string;
          score: number;
        };
        Update: {
          id?: string;
          song_id?: string;
          attribute_id?: string;
          score?: number;
        };
        Relationships: [
          {
            foreignKeyName: "song_attributes_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "song_attributes_attribute_id_fkey";
            columns: ["attribute_id"];
            isOneToOne: false;
            referencedRelation: "attributes";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          classification: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          classification: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          classification?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      album_tracks: {
        Row: {
          id: string;
          album_id: string;
          song_id: string;
          track_number: number;
          is_title: boolean;
        };
        Insert: {
          id?: string;
          album_id: string;
          song_id: string;
          track_number: number;
          is_title?: boolean;
        };
        Update: {
          id?: string;
          album_id?: string;
          song_id?: string;
          track_number?: number;
          is_title?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "album_tracks_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "album_tracks_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
        ];
      };
      lyricists: {
        Row: {
          id: string;
          song_id: string;
          artist_id: string;
          credit_order: number;
        };
        Insert: {
          id?: string;
          song_id: string;
          artist_id: string;
          credit_order?: number;
        };
        Update: {
          id?: string;
          song_id?: string;
          artist_id?: string;
          credit_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "lyricists_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lyricists_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
      composers: {
        Row: {
          id: string;
          song_id: string;
          artist_id: string;
          credit_order: number;
        };
        Insert: {
          id?: string;
          song_id: string;
          artist_id: string;
          credit_order?: number;
        };
        Update: {
          id?: string;
          song_id?: string;
          artist_id?: string;
          credit_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "composers_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "composers_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
      arrangers: {
        Row: {
          id: string;
          song_id: string;
          artist_id: string;
          credit_order: number;
        };
        Insert: {
          id?: string;
          song_id: string;
          artist_id: string;
          credit_order?: number;
        };
        Update: {
          id?: string;
          song_id?: string;
          artist_id?: string;
          credit_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "arrangers_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "arrangers_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
      album_favorites: {
        Row: {
          id: string;
          user_id: string;
          album_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          album_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          album_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "album_favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "album_favorites_album_id_fkey";
            columns: ["album_id"];
            isOneToOne: false;
            referencedRelation: "albums";
            referencedColumns: ["id"];
          },
        ];
      };
      song_favorites: {
        Row: {
          id: string;
          user_id: string;
          song_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          song_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          song_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "song_favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "song_favorites_song_id_fkey";
            columns: ["song_id"];
            isOneToOne: false;
            referencedRelation: "songs";
            referencedColumns: ["id"];
          },
        ];
      };
      artist_favorites: {
        Row: {
          id: string;
          user_id: string;
          artist_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          artist_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          artist_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artist_favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artist_favorites_artist_id_fkey";
            columns: ["artist_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      artist_type: "group" | "solo" | "other";
      artist_gender: "male" | "female" | "other";
    };
    CompositeTypes: Record<string, never>;
  };
};
