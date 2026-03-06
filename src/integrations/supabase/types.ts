export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ban_history: {
        Row: {
          admin_nick: string | null
          ban_number: number
          ban_type: string
          banned_at: string
          category: string
          created_at: string
          created_by: string | null
          duration_days: number | null
          expires_at: string | null
          id: string
          nick: string
          reason: string
          status: string
          updated_at: string
        }
        Insert: {
          admin_nick?: string | null
          ban_number?: number
          ban_type: string
          banned_at?: string
          category: string
          created_at?: string
          created_by?: string | null
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          nick: string
          reason: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_nick?: string | null
          ban_number?: number
          ban_type?: string
          banned_at?: string
          category?: string
          created_at?: string
          created_by?: string | null
          duration_days?: number | null
          expires_at?: string | null
          id?: string
          nick?: string
          reason?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      bans: {
        Row: {
          banned_at: string | null
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          is_permanent: boolean | null
          nick: string
          reason: string
          status: string
          updated_at: string | null
        }
        Insert: {
          banned_at?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_permanent?: boolean | null
          nick: string
          reason: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          banned_at?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_permanent?: boolean | null
          nick?: string
          reason?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      bonus_logs: {
        Row: {
          action: string
          bonus_pin_code: string | null
          bonus_pin_id: string | null
          created_at: string
          details: string | null
          id: string
          nick: string
          purchase_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          bonus_pin_code?: string | null
          bonus_pin_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          nick: string
          purchase_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          bonus_pin_code?: string | null
          bonus_pin_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          nick?: string
          purchase_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bot_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          order_index: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          order_index?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          order_index?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      bot_images: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          image_url: string
          knowledge_id: string | null
          order_index: number | null
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          knowledge_id?: string | null
          order_index?: number | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          knowledge_id?: string | null
          order_index?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bot_images_knowledge_id_fkey"
            columns: ["knowledge_id"]
            isOneToOne: false
            referencedRelation: "bot_knowledge"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_knowledge: {
        Row: {
          category_id: string | null
          content: string
          created_at: string
          id: string
          is_active: boolean | null
          keywords: string[] | null
          order_index: number | null
          title: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          content: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          order_index?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          keywords?: string[] | null
          order_index?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_knowledge_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "bot_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      cash_pins: {
        Row: {
          created_at: string
          currency_type: string
          id: string
          is_used: boolean
          pin_code: string
          purchased_at: string | null
          purchased_by: string | null
          shop_plan_id: string
        }
        Insert: {
          created_at?: string
          currency_type?: string
          id?: string
          is_used?: boolean
          pin_code: string
          purchased_at?: string | null
          purchased_by?: string | null
          shop_plan_id: string
        }
        Update: {
          created_at?: string
          currency_type?: string
          id?: string
          is_used?: boolean
          pin_code?: string
          purchased_at?: string | null
          purchased_by?: string | null
          shop_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_pins_shop_plan_id_fkey"
            columns: ["shop_plan_id"]
            isOneToOne: false
            referencedRelation: "shop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          anydesk_code: string | null
          created_at: string
          escalated_at: string | null
          id: string
          session_id: string
          status: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          anydesk_code?: string | null
          created_at?: string
          escalated_at?: string | null
          id?: string
          session_id: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          anydesk_code?: string | null
          created_at?: string
          escalated_at?: string | null
          id?: string
          session_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          images: string[] | null
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          images?: string[] | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          images?: string[] | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      clans: {
        Row: {
          created_at: string
          id: string
          leader: string
          members: number
          name: string
          position: number
          score: number
          tag: string | null
          updated_at: string
          wins: number
        }
        Insert: {
          created_at?: string
          id?: string
          leader?: string
          members?: number
          name: string
          position: number
          score?: number
          tag?: string | null
          updated_at?: string
          wins?: number
        }
        Update: {
          created_at?: string
          id?: string
          leader?: string
          members?: number
          name?: string
          position?: number
          score?: number
          tag?: string | null
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
      community_links: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          order_index: number
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          description: string
          icon: string
          id?: string
          name: string
          order_index?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          order_index?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      discount_coupons: {
        Row: {
          code: string
          created_at: string
          discount_percent: number
          id: string
          is_active: boolean
          min_price: number
          quantity: number
          updated_at: string
          used_count: number
        }
        Insert: {
          code: string
          created_at?: string
          discount_percent: number
          id?: string
          is_active?: boolean
          min_price?: number
          quantity?: number
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_percent?: number
          id?: string
          is_active?: boolean
          min_price?: number
          quantity?: number
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      download_logs: {
        Row: {
          download_id: string
          downloaded_at: string
          id: string
          user_email: string | null
          user_id: string | null
          user_nick: string | null
        }
        Insert: {
          download_id: string
          downloaded_at?: string
          id?: string
          user_email?: string | null
          user_id?: string | null
          user_nick?: string | null
        }
        Update: {
          download_id?: string
          downloaded_at?: string
          id?: string
          user_email?: string | null
          user_id?: string | null
          user_nick?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "download_logs_download_id_fkey"
            columns: ["download_id"]
            isOneToOne: false
            referencedRelation: "downloads"
            referencedColumns: ["id"]
          },
        ]
      }
      downloads: {
        Row: {
          created_at: string
          download_url: string
          file_size: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          created_at?: string
          download_url: string
          file_size: string
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          version: string
        }
        Update: {
          created_at?: string
          download_url?: string
          file_size?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      eula_content: {
        Row: {
          content: string
          id: string
          title: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          content: string
          id?: string
          title?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          content?: string
          id?: string
          title?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      expense_access: {
        Row: {
          granted_at: string
          granted_by: string | null
          id: string
          user_id: string
        }
        Insert: {
          granted_at?: string
          granted_by?: string | null
          id?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string
          description: string | null
          due_date: string
          id: string
          is_paid: boolean
          is_recurring: boolean
          notes: string | null
          paid_at: string | null
          recurrence_type: string | null
          title: string
          updated_at: string
        }
        Insert: {
          amount: number
          category?: string
          created_at?: string
          created_by: string
          description?: string | null
          due_date: string
          id?: string
          is_paid?: boolean
          is_recurring?: boolean
          notes?: string | null
          paid_at?: string | null
          recurrence_type?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string
          id?: string
          is_paid?: boolean
          is_recurring?: boolean
          notes?: string | null
          paid_at?: string | null
          recurrence_type?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      gm_package_pins: {
        Row: {
          created_at: string
          created_by: string | null
          currency_type: string
          id: string
          pin_code: string
          sent_at: string | null
          value: number
          winner_name: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          currency_type?: string
          id?: string
          pin_code: string
          sent_at?: string | null
          value?: number
          winner_name?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency_type?: string
          id?: string
          pin_code?: string
          sent_at?: string | null
          value?: number
          winner_name?: string | null
        }
        Relationships: []
      }
      ip_allowlist: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          ip_address: string
          reason: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          ip_address: string
          reason?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          ip_address?: string
          reason?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      migration_discount_tiers: {
        Row: {
          created_at: string | null
          id: string
          max_weapons: number | null
          min_weapons: number
          price_per_weapon: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          max_weapons?: number | null
          min_weapons?: number
          price_per_weapon?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          max_weapons?: number | null
          min_weapons?: number
          price_per_weapon?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      migration_orders: {
        Row: {
          created_at: string
          id: string
          knife_count: number | null
          nick: string
          payment_id: string | null
          payment_status: string
          pistol_count: number | null
          plan_type: string | null
          qr_code: string | null
          qr_code_base64: string | null
          ribbon_count: number
          status: string
          total_price: number
          updated_at: string
          user_id: string
          weapon_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          knife_count?: number | null
          nick: string
          payment_id?: string | null
          payment_status?: string
          pistol_count?: number | null
          plan_type?: string | null
          qr_code?: string | null
          qr_code_base64?: string | null
          ribbon_count?: number
          status?: string
          total_price?: number
          updated_at?: string
          user_id: string
          weapon_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          knife_count?: number | null
          nick?: string
          payment_id?: string | null
          payment_status?: string
          pistol_count?: number | null
          plan_type?: string | null
          qr_code?: string | null
          qr_code_base64?: string | null
          ribbon_count?: number
          status?: string
          total_price?: number
          updated_at?: string
          user_id?: string
          weapon_count?: number
        }
        Relationships: []
      }
      migration_settings: {
        Row: {
          discord_notice: string | null
          general_plan_enabled: boolean | null
          general_plan_name: string | null
          id: string
          is_enabled: boolean
          knife_price: number | null
          migration_days: number
          pistol_price: number | null
          ribbon_price: number
          simple_knife_count: number | null
          simple_pistol_count: number | null
          simple_plan_enabled: boolean | null
          simple_plan_name: string | null
          simple_plan_price: number | null
          simple_ribbon_count: number | null
          simple_weapon_count: number | null
          updated_at: string
          updated_by: string | null
          weapon_price: number
        }
        Insert: {
          discord_notice?: string | null
          general_plan_enabled?: boolean | null
          general_plan_name?: string | null
          id?: string
          is_enabled?: boolean
          knife_price?: number | null
          migration_days?: number
          pistol_price?: number | null
          ribbon_price?: number
          simple_knife_count?: number | null
          simple_pistol_count?: number | null
          simple_plan_enabled?: boolean | null
          simple_plan_name?: string | null
          simple_plan_price?: number | null
          simple_ribbon_count?: number | null
          simple_weapon_count?: number | null
          updated_at?: string
          updated_by?: string | null
          weapon_price?: number
        }
        Update: {
          discord_notice?: string | null
          general_plan_enabled?: boolean | null
          general_plan_name?: string | null
          id?: string
          is_enabled?: boolean
          knife_price?: number | null
          migration_days?: number
          pistol_price?: number | null
          ribbon_price?: number
          simple_knife_count?: number | null
          simple_pistol_count?: number | null
          simple_plan_enabled?: boolean | null
          simple_plan_name?: string | null
          simple_plan_price?: number | null
          simple_ribbon_count?: number | null
          simple_weapon_count?: number | null
          updated_at?: string
          updated_by?: string | null
          weapon_price?: number
        }
        Relationships: []
      }
      news: {
        Row: {
          category: string
          content: string
          created_at: string
          excerpt: string
          gallery_images: string[] | null
          id: string
          image_url: string | null
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          content: string
          created_at?: string
          excerpt: string
          gallery_images?: string[] | null
          id?: string
          image_url?: string | null
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          excerpt?: string
          gallery_images?: string[] | null
          id?: string
          image_url?: string | null
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      online_peaks: {
        Row: {
          id: string
          peak_count: number
          recorded_at: string
        }
        Insert: {
          id?: string
          peak_count: number
          recorded_at?: string
        }
        Update: {
          id?: string
          peak_count?: number
          recorded_at?: string
        }
        Relationships: []
      }
      password_reset_history: {
        Row: {
          id: string
          ip_address: string | null
          phone_number: string
          reset_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          id?: string
          ip_address?: string | null
          phone_number: string
          reset_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          id?: string
          ip_address?: string | null
          phone_number?: string
          reset_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      prize_room_participants: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          is_manual: boolean
          nick: string
          session_id: string
          user_id: string | null
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_manual?: boolean
          nick: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_manual?: boolean
          nick?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prize_room_participants_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "prize_room_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      prize_room_sessions: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          discord_username: string | null
          email: string
          id: string
          is_approved: boolean
          nick: string | null
          nick_confirmed: boolean
          phone_number: string | null
          terms_accepted_at: string | null
          terms_version: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          discord_username?: string | null
          email: string
          id: string
          is_approved?: boolean
          nick?: string | null
          nick_confirmed?: boolean
          phone_number?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          discord_username?: string | null
          email?: string
          id?: string
          is_approved?: boolean
          nick?: string | null
          nick_confirmed?: boolean
          phone_number?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_pins: {
        Row: {
          cash_pin_id: string
          created_at: string
          id: string
          purchase_id: string
        }
        Insert: {
          cash_pin_id: string
          created_at?: string
          id?: string
          purchase_id: string
        }
        Update: {
          cash_pin_id?: string
          created_at?: string
          id?: string
          purchase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_pins_cash_pin_id_fkey"
            columns: ["cash_pin_id"]
            isOneToOne: false
            referencedRelation: "cash_pins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_pins_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          cash_pin_id: string | null
          created_at: string
          id: string
          is_test: boolean
          payment_id: string | null
          payment_status: string
          price_paid: number | null
          qr_code: string | null
          qr_code_base64: string | null
          shop_plan_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cash_pin_id?: string | null
          created_at?: string
          id?: string
          is_test?: boolean
          payment_id?: string | null
          payment_status?: string
          price_paid?: number | null
          qr_code?: string | null
          qr_code_base64?: string | null
          shop_plan_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cash_pin_id?: string | null
          created_at?: string
          id?: string
          is_test?: boolean
          payment_id?: string | null
          payment_status?: string
          price_paid?: number | null
          qr_code?: string | null
          qr_code_base64?: string | null
          shop_plan_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_cash_pin_id_fkey"
            columns: ["cash_pin_id"]
            isOneToOne: false
            referencedRelation: "cash_pins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_shop_plan_id_fkey"
            columns: ["shop_plan_id"]
            isOneToOne: false
            referencedRelation: "shop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      raffle_bans: {
        Row: {
          ban_type: string
          banned_by: string | null
          created_at: string
          id: string
          reason: string | null
          user_id: string
        }
        Insert: {
          ban_type?: string
          banned_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          ban_type?: string
          banned_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      raffle_packages: {
        Row: {
          created_at: string
          drawn_at: string | null
          id: string
          is_manual: boolean | null
          manual_description: string | null
          manual_pin: string | null
          manual_pin_currency: string | null
          pin_awarded_id: string | null
          pin_confirmed: boolean
          raffle_id: string
          shop_plan_id: string | null
          winner_user_id: string | null
        }
        Insert: {
          created_at?: string
          drawn_at?: string | null
          id?: string
          is_manual?: boolean | null
          manual_description?: string | null
          manual_pin?: string | null
          manual_pin_currency?: string | null
          pin_awarded_id?: string | null
          pin_confirmed?: boolean
          raffle_id: string
          shop_plan_id?: string | null
          winner_user_id?: string | null
        }
        Update: {
          created_at?: string
          drawn_at?: string | null
          id?: string
          is_manual?: boolean | null
          manual_description?: string | null
          manual_pin?: string | null
          manual_pin_currency?: string | null
          pin_awarded_id?: string | null
          pin_confirmed?: boolean
          raffle_id?: string
          shop_plan_id?: string | null
          winner_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "raffle_packages_pin_awarded_id_fkey"
            columns: ["pin_awarded_id"]
            isOneToOne: false
            referencedRelation: "cash_pins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "raffle_packages_raffle_id_fkey"
            columns: ["raffle_id"]
            isOneToOne: false
            referencedRelation: "raffles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "raffle_packages_shop_plan_id_fkey"
            columns: ["shop_plan_id"]
            isOneToOne: false
            referencedRelation: "shop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      raffle_participants: {
        Row: {
          discord_username: string
          discord_verified: boolean
          id: string
          is_hidden: boolean
          participated_at: string
          raffle_id: string
          user_id: string
        }
        Insert: {
          discord_username: string
          discord_verified?: boolean
          id?: string
          is_hidden?: boolean
          participated_at?: string
          raffle_id: string
          user_id: string
        }
        Update: {
          discord_username?: string
          discord_verified?: boolean
          id?: string
          is_hidden?: boolean
          participated_at?: string
          raffle_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "raffle_participants_raffle_id_fkey"
            columns: ["raffle_id"]
            isOneToOne: false
            referencedRelation: "raffles"
            referencedColumns: ["id"]
          },
        ]
      }
      raffles: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          scheduled_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          scheduled_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          scheduled_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      registration_bonus_pins: {
        Row: {
          assigned_at: string | null
          assigned_to: string | null
          cash_amount: number
          created_at: string | null
          created_by: string | null
          crown_amount: number
          gp_amount: number
          id: string
          is_assigned: boolean
          pin_code: string
        }
        Insert: {
          assigned_at?: string | null
          assigned_to?: string | null
          cash_amount?: number
          created_at?: string | null
          created_by?: string | null
          crown_amount?: number
          gp_amount?: number
          id?: string
          is_assigned?: boolean
          pin_code: string
        }
        Update: {
          assigned_at?: string | null
          assigned_to?: string | null
          cash_amount?: number
          created_at?: string | null
          created_by?: string | null
          crown_amount?: number
          gp_amount?: number
          id?: string
          is_assigned?: boolean
          pin_code?: string
        }
        Relationships: []
      }
      registration_bonus_settings: {
        Row: {
          discord_link: string | null
          enabled_at: string | null
          id: string
          is_enabled: boolean
          updated_at: string | null
          updated_by: string | null
          welcome_message: string | null
        }
        Insert: {
          discord_link?: string | null
          enabled_at?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string | null
          updated_by?: string | null
          welcome_message?: string | null
        }
        Update: {
          discord_link?: string | null
          enabled_at?: string | null
          id?: string
          is_enabled?: boolean
          updated_at?: string | null
          updated_by?: string | null
          welcome_message?: string | null
        }
        Relationships: []
      }
      registration_security: {
        Row: {
          created_at: string
          device_fingerprint: string | null
          id: string
          ip_address: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          device_fingerprint?: string | null
          id?: string
          ip_address?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shop_plans: {
        Row: {
          activation_price: number | null
          admin_only: boolean
          auto_activate: boolean
          cash_amount: number
          created_at: string | null
          crown_amount: number
          description: string | null
          gp_amount: number
          has_cashback: boolean
          has_permanent_weapons: boolean
          id: string
          is_active: boolean | null
          loyalty_discount_percent: number | null
          loyalty_months: number | null
          name: string
          order_index: number | null
          plan_type: string
          price: number
          renewal_weapon_count: number
          temp_weapon_count: number
          updated_at: string | null
          weapon_count: number
        }
        Insert: {
          activation_price?: number | null
          admin_only?: boolean
          auto_activate?: boolean
          cash_amount: number
          created_at?: string | null
          crown_amount?: number
          description?: string | null
          gp_amount?: number
          has_cashback?: boolean
          has_permanent_weapons?: boolean
          id?: string
          is_active?: boolean | null
          loyalty_discount_percent?: number | null
          loyalty_months?: number | null
          name: string
          order_index?: number | null
          plan_type?: string
          price: number
          renewal_weapon_count?: number
          temp_weapon_count?: number
          updated_at?: string | null
          weapon_count?: number
        }
        Update: {
          activation_price?: number | null
          admin_only?: boolean
          auto_activate?: boolean
          cash_amount?: number
          created_at?: string | null
          crown_amount?: number
          description?: string | null
          gp_amount?: number
          has_cashback?: boolean
          has_permanent_weapons?: boolean
          id?: string
          is_active?: boolean | null
          loyalty_discount_percent?: number | null
          loyalty_months?: number | null
          name?: string
          order_index?: number | null
          plan_type?: string
          price?: number
          renewal_weapon_count?: number
          temp_weapon_count?: number
          updated_at?: string | null
          weapon_count?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      sponsor_notification_logs: {
        Row: {
          error_message: string | null
          id: string
          notification_type: string
          sent_at: string | null
          subscription_id: string
          telegram_sent: boolean | null
          user_id: string
          whatsapp_sent: boolean | null
        }
        Insert: {
          error_message?: string | null
          id?: string
          notification_type: string
          sent_at?: string | null
          subscription_id: string
          telegram_sent?: boolean | null
          user_id: string
          whatsapp_sent?: boolean | null
        }
        Update: {
          error_message?: string | null
          id?: string
          notification_type?: string
          sent_at?: string | null
          subscription_id?: string
          telegram_sent?: boolean | null
          user_id?: string
          whatsapp_sent?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_notification_logs_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "sponsor_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_pins: {
        Row: {
          created_at: string
          currency_type: string
          id: string
          period_end: string
          period_start: string
          pin_code: string
          subscription_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency_type?: string
          id?: string
          period_end: string
          period_start: string
          pin_code: string
          subscription_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency_type?: string
          id?: string
          period_end?: string
          period_start?: string
          pin_code?: string
          subscription_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_pins_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "sponsor_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          notified_1_day: boolean | null
          notified_3_days: boolean | null
          notified_7_days: boolean | null
          purchase_id: string | null
          renewed_at: string | null
          shop_plan_id: string
          started_at: string
          status: string
          updated_at: string
          user_id: string
          weapons_claimed: boolean | null
          weapons_selected: Json | null
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          notified_1_day?: boolean | null
          notified_3_days?: boolean | null
          notified_7_days?: boolean | null
          purchase_id?: string | null
          renewed_at?: string | null
          shop_plan_id: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
          weapons_claimed?: boolean | null
          weapons_selected?: Json | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          notified_1_day?: boolean | null
          notified_3_days?: boolean | null
          notified_7_days?: boolean | null
          purchase_id?: string | null
          renewed_at?: string | null
          shop_plan_id?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
          weapons_claimed?: boolean | null
          weapons_selected?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_subscriptions_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_subscriptions_shop_plan_id_fkey"
            columns: ["shop_plan_id"]
            isOneToOne: false
            referencedRelation: "shop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          avatar_url: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          order_index: number
          role: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          order_index?: number
          role: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          order_index?: number
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      stock_alerts: {
        Row: {
          alerts: Json
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          status: string
          telegram_chat_id: number | null
          telegram_message_id: number | null
        }
        Insert: {
          alerts?: Json
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
        }
        Update: {
          alerts?: Json
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          status?: string
          telegram_chat_id?: number | null
          telegram_message_id?: number | null
        }
        Relationships: []
      }
      telegram_notification_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_preview: string | null
          notification_type: string
          purchase_id: string | null
          sent_at: string | null
          status: string
          telegram_response: Json | null
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_preview?: string | null
          notification_type?: string
          purchase_id?: string | null
          sent_at?: string | null
          status?: string
          telegram_response?: Json | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_preview?: string | null
          notification_type?: string
          purchase_id?: string | null
          sent_at?: string | null
          status?: string
          telegram_response?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "telegram_notification_logs_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      updates: {
        Row: {
          changes: string[]
          created_at: string
          description: string
          id: string
          released_at: string
          title: string
          type: string
          updated_at: string
          version: string
        }
        Insert: {
          changes: string[]
          created_at?: string
          description: string
          id?: string
          released_at?: string
          title: string
          type: string
          updated_at?: string
          version: string
        }
        Update: {
          changes?: string[]
          created_at?: string
          description?: string
          id?: string
          released_at?: string
          title?: string
          type?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      user_cashback_progress: {
        Row: {
          created_at: string
          id: string
          last_cashback_at: string | null
          purchase_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_cashback_at?: string | null
          purchase_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_cashback_at?: string | null
          purchase_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_registration_bonus: {
        Row: {
          block_reason: string | null
          claimed_at: string | null
          device_fingerprint: string | null
          id: string
          ip_address: string | null
          is_blocked: boolean
          nick: string | null
          phone_number: string | null
          phone_verified: boolean
          pin_id: string | null
          user_id: string
        }
        Insert: {
          block_reason?: string | null
          claimed_at?: string | null
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          is_blocked?: boolean
          nick?: string | null
          phone_number?: string | null
          phone_verified?: boolean
          pin_id?: string | null
          user_id: string
        }
        Update: {
          block_reason?: string | null
          claimed_at?: string | null
          device_fingerprint?: string | null
          id?: string
          ip_address?: string | null
          is_blocked?: boolean
          nick?: string | null
          phone_number?: string | null
          phone_verified?: boolean
          pin_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_registration_bonus_pin_id_fkey"
            columns: ["pin_id"]
            isOneToOne: false
            referencedRelation: "registration_bonus_pins"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          allowed_categories: string[] | null
          created_at: string
          financial_access: boolean
          id: string
          raffle_access: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          allowed_categories?: string[] | null
          created_at?: string
          financial_access?: boolean
          id?: string
          raffle_access?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          allowed_categories?: string[] | null
          created_at?: string
          financial_access?: boolean
          id?: string
          raffle_access?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string
          id: string
          phone_number: string
          type: string
          user_id: string | null
          verified_at: string | null
        }
        Insert: {
          code: string
          created_at?: string
          expires_at: string
          id?: string
          phone_number: string
          type?: string
          user_id?: string | null
          verified_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone_number?: string
          type?: string
          user_id?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      weapon_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          purchase_id: string
          shop_plan_id: string
          status: string
          user_id: string
          weapon_count: number
          weapons_selected: Json | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          purchase_id: string
          shop_plan_id: string
          status?: string
          user_id: string
          weapon_count?: number
          weapons_selected?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          purchase_id?: string
          shop_plan_id?: string
          status?: string
          user_id?: string
          weapon_count?: number
          weapons_selected?: Json | null
        }
        Relationships: []
      }
      weapon_votes: {
        Row: {
          id: string
          session_id: string
          user_id: string
          voted_at: string
          weapon_id: string
        }
        Insert: {
          id?: string
          session_id: string
          user_id: string
          voted_at?: string
          weapon_id: string
        }
        Update: {
          id?: string
          session_id?: string
          user_id?: string
          voted_at?: string
          weapon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weapon_votes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "weapon_votes_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weapon_votes_weapon_id_fkey"
            columns: ["weapon_id"]
            isOneToOne: false
            referencedRelation: "weapons"
            referencedColumns: ["id"]
          },
        ]
      }
      weapon_votes_sessions: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      weapons: {
        Row: {
          category: string
          created_at: string
          description: string | null
          featured_order: number
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          order_index: number
          updated_at: string
          weapon_type: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          featured_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          order_index?: number
          updated_at?: string
          weapon_type?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          featured_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          order_index?: number
          updated_at?: string
          weapon_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_expense_access: { Args: { _user_id: string }; Returns: boolean }
      has_financial_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_sponsor: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
