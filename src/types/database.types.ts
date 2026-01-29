export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          user_id: string
          first_name: string | null
          last_name: string | null
          segment: 'YOUNG' | 'ADULT' | null
          is_celiac: boolean
          avatar_url: string | null
          role: 'ADMIN' | 'INVITED'
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          first_name?: string | null
          last_name?: string | null
          segment?: 'YOUNG' | 'ADULT' | null
          is_celiac?: boolean
          avatar_url?: string | null
          role?: 'ADMIN' | 'INVITED'
        }
        Update: {
          first_name?: string | null
          last_name?: string | null
          segment?: 'YOUNG' | 'ADULT' | null
          is_celiac?: boolean
          avatar_url?: string | null
        }
      }
      invites: {
        Row: {
          code: string
          segment: 'YOUNG' | 'ADULT'
          is_used: boolean
          used_by: string | null
          created_at: string
        }
        Insert: {
          code: string
          segment?: 'YOUNG' | 'ADULT'
        }
      }
      chat_messages: {
        Row: {
          id: string
          user_id: string
          text: string
          status: 'VISIBLE' | 'HIDDEN' | 'DELETED'
          created_at: string
          profiles?: { first_name: string; last_name: string; avatar_url: string }
        }
        Insert: {
          user_id: string
          text: string
          room_id?: number
        }
        Update: {
          status?: 'VISIBLE' | 'HIDDEN' | 'DELETED'
        }
      }
      rsvps: {
        Row: {
          user_id: string
          status: 'PENDING' | 'CONFIRMED' | 'DECLINED'
          note: string | null
        }
        Insert: {
          user_id: string
          status: 'PENDING' | 'CONFIRMED' | 'DECLINED'
          note?: string | null
        }
        Update: {
          status?: 'PENDING' | 'CONFIRMED' | 'DECLINED'
          note?: string | null
        }
      }
      photos: {
        Row: {
            id: string
            user_id: string
            storage_path: string
            status: 'PENDING' | 'APPROVED' | 'REJECTED'
            created_at: string
        }
        Insert: {
            user_id: string
            storage_path: string
        }
        Update: {
            status: 'PENDING' | 'APPROVED' | 'REJECTED'
        }
      }
      song_suggestions: {
          Row: {
              id: string
              user_id: string
              url: string
              comment: string | null
              status: 'PENDING' | 'APPROVED' | 'REJECTED'
          }
          Insert: {
              user_id: string
              url: string
              comment?: string | null
          }
          Update: {
              status: 'PENDING' | 'APPROVED' | 'REJECTED'
          }
      }
      table_assignments: {
        Row: {
            user_id: string
            table_label: string
        }
        Insert: {
            user_id: string
            table_label: string
        }
        Update: {
            table_label: string
        }
      }
    }
    Functions: {
      claim_invite_code: {
        Args: { p_code: string }
        Returns: Json
      }
      is_admin: {
          Args: Record<string, never>
          Returns: boolean
      }
    }
  }
}