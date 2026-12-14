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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action_type: string
          admin_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
        }
        Update: {
          action_type?: string
          admin_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
        }
        Relationships: []
      }
      agri_shops: {
        Row: {
          added_by: string
          address: string | null
          categories: string[]
          created_at: string
          district: string
          id: string
          is_verified: boolean
          lat: number | null
          lng: number | null
          name: string
          phone: string | null
          upazila: string | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string
          address?: string | null
          categories?: string[]
          created_at?: string
          district: string
          id?: string
          is_verified?: boolean
          lat?: number | null
          lng?: number | null
          name: string
          phone?: string | null
          upazila?: string | null
        }
        Update: {
          added_by?: string
          address?: string | null
          categories?: string[]
          created_at?: string
          district?: string
          id?: string
          is_verified?: boolean
          lat?: number | null
          lng?: number | null
          name?: string
          phone?: string | null
          upazila?: string | null
        }
        Relationships: []
      }
      ai_chat_cache: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          crop_type: string | null
          embedding: string | null
          expires_at: string
          helpful_count: number
          hit_count: number
          id: string
          question: string
          season: string | null
          unhelpful_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          crop_type?: string | null
          embedding?: string | null
          expires_at?: string
          helpful_count?: number
          hit_count?: number
          id?: string
          question: string
          season?: string | null
          unhelpful_count?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          crop_type?: string | null
          embedding?: string | null
          expires_at?: string
          helpful_count?: number
          hit_count?: number
          id?: string
          question?: string
          season?: string | null
          unhelpful_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_model_settings: {
        Row: {
          api_key_secret: string
          feature_key: string
          is_active: boolean
          model: string
          provider: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_secret?: string
          feature_key: string
          is_active?: boolean
          model: string
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_key_secret?: string
          feature_key?: string
          is_active?: boolean
          model?: string
          provider?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ai_usage_events: {
        Row: {
          created_at: string
          feature: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature: string
          id?: number
          user_id: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: number
          user_id?: string
        }
        Relationships: []
      }
      app_installs: {
        Row: {
          id: string
          installed_at: string
          platform: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          installed_at?: string
          platform?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          id?: string
          installed_at?: string
          platform?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      chat_sessions: {
        Row: {
          category: string | null
          created_at: string
          crop_type: string | null
          id: string
          is_saved: boolean
          messages: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          crop_type?: string | null
          id?: string
          is_saved?: boolean
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          crop_type?: string | null
          id?: string
          is_saved?: boolean
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      connections: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      crop_diary_entries: {
        Row: {
          created_at: string
          crop_type: string
          entry_date: string
          id: string
          notes: string
          plan_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_type: string
          entry_date?: string
          id?: string
          notes: string
          plan_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          crop_type?: string
          entry_date?: string
          id?: string
          notes?: string
          plan_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_diary_entries_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "user_crop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      crop_plan_finances: {
        Row: {
          amount: number
          created_at: string
          entry_date: string
          entry_type: string
          id: string
          is_settled: boolean
          note: string | null
          plan_id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          entry_date?: string
          entry_type: string
          id?: string
          is_settled?: boolean
          note?: string | null
          plan_id: string
          title: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_date?: string
          entry_type?: string
          id?: string
          is_settled?: boolean
          note?: string | null
          plan_id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_plan_finances_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "user_crop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      crop_reminders: {
        Row: {
          created_at: string
          crop_type: string
          id: string
          is_active: boolean
          is_done: boolean
          last_notified_date: string | null
          note: string | null
          plan_id: string | null
          reminder_date: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_type: string
          id?: string
          is_active?: boolean
          is_done?: boolean
          last_notified_date?: string | null
          note?: string | null
          plan_id?: string | null
          reminder_date: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          crop_type?: string
          id?: string
          is_active?: boolean
          is_done?: boolean
          last_notified_date?: string | null
          note?: string | null
          plan_id?: string | null
          reminder_date?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_reminders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "user_crop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      crop_task_completions: {
        Row: {
          completed_at: string
          id: string
          plan_id: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          plan_id: string
          task_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          plan_id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crop_task_completions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "user_crop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      disease_history: {
        Row: {
          created_at: string
          crop_type: string
          disease_name: string
          id: string
          image_url: string | null
          result_json: NonNullable<Json>
          severity: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_type: string
          disease_name: string
          id?: string
          image_url?: string | null
          result_json: NonNullable<Json>
          severity: string
          user_id: string
        }
        Update: {
          created_at?: string
          crop_type?: string
          disease_name?: string
          id?: string
          image_url?: string | null
          result_json?: NonNullable<Json>
          severity?: string
          user_id?: string
        }
        Relationships: []
      }
      exchanges: {
        Row: {
          created_at: string
          description: string | null
          district: string
          id: string
          image_url: string | null
          is_active: boolean
          is_free: boolean
          price: number | null
          title: string
          type: string
          unit: string | null
          upazila: string | null
          user_id: string
          user_name: string
          user_phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          district: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          price?: number | null
          title: string
          type?: string
          unit?: string | null
          upazila?: string | null
          user_id: string
          user_name?: string
          user_phone?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          district?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          price?: number | null
          title?: string
          type?: string
          unit?: string | null
          upazila?: string | null
          user_id?: string
          user_name?: string
          user_phone?: string | null
        }
        Relationships: []
      }
      expert_answers: {
        Row: {
          answerer_name: string
          answerer_title: string | null
          body: string
          created_at: string
          id: string
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answerer_name?: string
          answerer_title?: string | null
          body: string
          created_at?: string
          id?: string
          question_id: string
          user_id?: string
        }
        Update: {
          answerer_name?: string
          answerer_title?: string | null
          body?: string
          created_at?: string
          id?: string
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expert_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "expert_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      expert_questions: {
        Row: {
          answers_count: number
          asker_name: string
          body: string
          created_at: string
          crop: string | null
          district: string | null
          id: string
          image_url: string | null
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers_count?: number
          asker_name?: string
          body?: string
          created_at?: string
          crop?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          status?: string
          title: string
          user_id?: string
        }
        Update: {
          answers_count?: number
          asker_name?: string
          body?: string
          created_at?: string
          crop?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      feature_waitlist: {
        Row: {
          created_at: string
          feature: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      govt_prices: {
        Row: {
          created_at: string
          district: string
          id: string
          market_name: string | null
          price_avg: number
          price_date: string
          price_max: number | null
          price_min: number | null
          price_type: string
          product_name: string
          source: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district: string
          id?: string
          market_name?: string | null
          price_avg: number
          price_date: string
          price_max?: number | null
          price_min?: number | null
          price_type?: string
          product_name: string
          source?: string
          unit?: string
        }
        Update: {
          created_at?: string
          district?: string
          id?: string
          market_name?: string | null
          price_avg?: number
          price_date?: string
          price_max?: number | null
          price_min?: number | null
          price_type?: string
          product_name?: string
          source?: string
          unit?: string
        }
        Relationships: []
      }
      group_chat_members: {
        Row: {
          group_id: string
          joined_at: string
          last_read_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string
          last_read_at?: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          last_read_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_messages: {
        Row: {
          body: string
          created_at: string
          group_id: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          group_id: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          group_id?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          created_at: string
          creator_id: string
          id: string
          last_message_at: string
          name: string
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          id?: string
          last_message_at?: string
          name: string
          topic?: string | null
        }
        Update: {
          created_at?: string
          creator_id?: string
          id?: string
          last_message_at?: string
          name?: string
          topic?: string | null
        }
        Relationships: []
      }
      internal_secrets: {
        Row: {
          name: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          name: string
          updated_at?: string
          value: string
        }
        Update: {
          name?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      krishok_barta_drafts: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          news_date: string
          post_id: string | null
          published_at: string | null
          slot: number
          source_name: string | null
          source_url: string
          status: string
          tag: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          news_date: string
          post_id?: string | null
          published_at?: string | null
          slot?: number
          source_name?: string | null
          source_url: string
          status?: string
          tag?: string | null
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          news_date?: string
          post_id?: string | null
          published_at?: string | null
          slot?: number
          source_name?: string | null
          source_url?: string
          status?: string
          tag?: string | null
          title?: string
        }
        Relationships: []
      }
      krishok_barta_items: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          source_name: string | null
          source_url: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          source_name?: string | null
          source_url: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          source_name?: string | null
          source_url?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "krishok_barta_items_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      krishok_barta_job_state: {
        Row: {
          attempt_date: string | null
          id: boolean
          last_error: string | null
          lease_token: string | null
          lease_until: string | null
          pause_reason: string | null
          paused: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_date?: string | null
          id?: boolean
          last_error?: string | null
          lease_token?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Update: {
          attempt_date?: string | null
          id?: boolean
          last_error?: string | null
          lease_token?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      muted_users: {
        Row: {
          created_at: string
          id: string
          muted_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          muted_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          muted_id?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_broadcasts: {
        Row: {
          admin_id: string
          body: string
          created_at: string
          icon: string | null
          id: string
          link: string | null
          opened_count: number
          scheduled_at: string | null
          sent_at: string | null
          sent_count: number
          target_type: string
          target_value: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          body: string
          created_at?: string
          icon?: string | null
          id?: string
          link?: string | null
          opened_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          target_type?: string
          target_value?: string | null
          title: string
        }
        Update: {
          admin_id?: string
          body?: string
          created_at?: string
          icon?: string | null
          id?: string
          link?: string | null
          opened_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          target_type?: string
          target_value?: string | null
          title?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          pushed_at: string | null
          ref_id: string | null
          ref_type: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          pushed_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          pushed_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      organic_guide_videos: {
        Row: {
          created_at: string
          created_by: string | null
          duration: string | null
          guide_key: string
          id: string
          is_active: boolean
          sort_order: number
          source: string
          title: string
          updated_at: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          duration?: string | null
          guide_key: string
          id?: string
          is_active?: boolean
          sort_order?: number
          source?: string
          title: string
          updated_at?: string
          youtube_url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duration?: string | null
          guide_key?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          source?: string
          title?: string
          updated_at?: string
          youtube_url?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_id: string | null
          post_id: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id: string
          user_id: string
          user_name?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          post_id?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          comments_count: number
          content: string
          created_at: string
          crop_tag: string | null
          district: string | null
          id: string
          image_url: string | null
          likes_count: number
          type: string
          upazila: string | null
          user_district: string | null
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content: string
          created_at?: string
          crop_tag?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          likes_count?: number
          type?: string
          upazila?: string | null
          user_district?: string | null
          user_id: string
          user_name?: string
        }
        Update: {
          comments_count?: number
          content?: string
          created_at?: string
          crop_tag?: string | null
          district?: string | null
          id?: string
          image_url?: string | null
          likes_count?: number
          type?: string
          upazila?: string | null
          user_district?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      price_alerts: {
        Row: {
          alert_threshold: number
          created_at: string
          direction: string
          district: string
          id: string
          is_active: boolean
          last_price: number | null
          last_triggered: string | null
          product_name: string
          sms_enabled: boolean
          target_price: number | null
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_threshold?: number
          created_at?: string
          direction?: string
          district: string
          id?: string
          is_active?: boolean
          last_price?: number | null
          last_triggered?: string | null
          product_name: string
          sms_enabled?: boolean
          target_price?: number | null
          unit?: string
          user_id: string
        }
        Update: {
          alert_threshold?: number
          created_at?: string
          direction?: string
          district?: string
          id?: string
          is_active?: boolean
          last_price?: number | null
          last_triggered?: string | null
          product_name?: string
          sms_enabled?: boolean
          target_price?: number | null
          unit?: string
          user_id?: string
        }
        Relationships: []
      }
      price_predictions: {
        Row: {
          actual_price: number | null
          checked_at: string | null
          created_at: string
          data_points: number
          district: string
          id: string
          prediction_json: NonNullable<Json>
          product_name: string
          trend: string | null
          user_id: string | null
          was_correct: boolean | null
        }
        ComputedFields: never
        Insert: {
          actual_price?: number | null
          checked_at?: string | null
          created_at?: string
          data_points?: number
          district: string
          id?: string
          prediction_json: NonNullable<Json>
          product_name: string
          trend?: string | null
          user_id?: string | null
          was_correct?: boolean | null
        }
        Update: {
          actual_price?: number | null
          checked_at?: string | null
          created_at?: string
          data_points?: number
          district?: string
          id?: string
          prediction_json?: NonNullable<Json>
          product_name?: string
          trend?: string | null
          user_id?: string | null
          was_correct?: boolean | null
        }
        Relationships: []
      }
      prices: {
        Row: {
          category: string
          created_at: string
          district: string
          id: string
          market_name: string
          origin_id: string | null
          origin_type: string | null
          previous_price: number | null
          price: number
          price_type: string
          product_name: string
          source: string
          unit: string
          upazila: string | null
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          district: string
          id?: string
          market_name: string
          origin_id?: string | null
          origin_type?: string | null
          previous_price?: number | null
          price: number
          price_type?: string
          product_name: string
          source?: string
          unit?: string
          upazila?: string | null
          user_id: string
          user_name?: string
        }
        Update: {
          category?: string
          created_at?: string
          district?: string
          id?: string
          market_name?: string
          origin_id?: string | null
          origin_type?: string | null
          previous_price?: number | null
          price?: number
          price_type?: string
          product_name?: string
          source?: string
          unit?: string
          upazila?: string | null
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      pro_subscriptions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          expires_at: string | null
          id: string
          payment_ref: string | null
          plan: string
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          payment_ref?: string | null
          plan?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          expires_at?: string | null
          id?: string
          payment_ref?: string | null
          plan?: string
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_details: {
        Row: {
          address_line: string | null
          courier_phone: string | null
          created_at: string
          onboarding_completed_at: string | null
          post_office: string | null
          postcode: string | null
          updated_at: string
          user_id: string
          village: string | null
        }
        ComputedFields: never
        Insert: {
          address_line?: string | null
          courier_phone?: string | null
          created_at?: string
          onboarding_completed_at?: string | null
          post_office?: string | null
          postcode?: string | null
          updated_at?: string
          user_id: string
          village?: string | null
        }
        Update: {
          address_line?: string | null
          courier_phone?: string | null
          created_at?: string
          onboarding_completed_at?: string | null
          post_office?: string | null
          postcode?: string | null
          updated_at?: string
          user_id?: string
          village?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          cover_url: string | null
          created_at: string
          crops: string[]
          district: string | null
          exchanges_count: number
          expert_institution: string | null
          expert_specialty: string | null
          id: string
          is_suspended: boolean
          is_verified: boolean
          last_active: string | null
          name: string
          phone: string | null
          posts_count: number
          prices_count: number
          role: string
          suspension_reason: string | null
          suspension_until: string | null
          total_reports: number
          upazila: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          crops?: string[]
          district?: string | null
          exchanges_count?: number
          expert_institution?: string | null
          expert_specialty?: string | null
          id: string
          is_suspended?: boolean
          is_verified?: boolean
          last_active?: string | null
          name?: string
          phone?: string | null
          posts_count?: number
          prices_count?: number
          role?: string
          suspension_reason?: string | null
          suspension_until?: string | null
          total_reports?: number
          upazila?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          cover_url?: string | null
          created_at?: string
          crops?: string[]
          district?: string | null
          exchanges_count?: number
          expert_institution?: string | null
          expert_specialty?: string | null
          id?: string
          is_suspended?: boolean
          is_verified?: boolean
          last_active?: string | null
          name?: string
          phone?: string | null
          posts_count?: number
          prices_count?: number
          role?: string
          suspension_reason?: string | null
          suspension_until?: string | null
          total_reports?: number
          upazila?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          district: string | null
          endpoint: string
          id: string
          p256dh: string
          upazila: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          district?: string | null
          endpoint: string
          id?: string
          p256dh: string
          upazila?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          district?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          upazila?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      revenue_transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          reference: string | null
          status: string
          subscription_id: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          reference?: string | null
          status?: string
          subscription_id?: string | null
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          reference?: string | null
          status?: string
          subscription_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenue_transactions_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "pro_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_calculations: {
        Row: {
          area_shotok: number
          area_unit: string
          area_value: number
          created_at: string
          crop_type: string
          id: string
          result_json: NonNullable<Json>
          soil_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area_shotok: number
          area_unit: string
          area_value: number
          created_at?: string
          crop_type: string
          id?: string
          result_json: NonNullable<Json>
          soil_type: string
          user_id: string
        }
        Update: {
          area_shotok?: number
          area_unit?: string
          area_value?: number
          created_at?: string
          crop_type?: string
          id?: string
          result_json?: NonNullable<Json>
          soil_type?: string
          user_id?: string
        }
        Relationships: []
      }
      sms_outbox: {
        Row: {
          attempts: number
          body: string
          created_at: string
          error: string | null
          id: string
          kind: string
          provider: string | null
          provider_ref: string | null
          ref_id: string | null
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body: string
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          provider?: string | null
          provider_ref?: string | null
          ref_id?: string | null
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          provider?: string | null
          provider_ref?: string | null
          ref_id?: string | null
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      soil_reports: {
        Row: {
          area_label: string | null
          created_at: string
          health_score: number | null
          id: string
          result_json: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area_label?: string | null
          created_at?: string
          health_score?: number | null
          id?: string
          result_json: NonNullable<Json>
          user_id: string
        }
        Update: {
          area_label?: string | null
          created_at?: string
          health_score?: number | null
          id?: string
          result_json?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      spray_logs: {
        Row: {
          created_at: string
          dose: string | null
          event_id: string | null
          id: string
          phi_days: number
          plan_id: string
          product: string
          shotok: number | null
          sprayed_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dose?: string | null
          event_id?: string | null
          id?: string
          phi_days?: number
          plan_id: string
          product: string
          shotok?: number | null
          sprayed_on?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          dose?: string | null
          event_id?: string | null
          id?: string
          phi_days?: number
          plan_id?: string
          product?: string
          shotok?: number | null
          sprayed_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spray_logs_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "user_crop_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      store_agent_payouts: {
        Row: {
          agent_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: string
          note: string | null
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          note?: string | null
          reference?: string | null
        }
        Update: {
          agent_id?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          note?: string | null
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_agent_payouts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "store_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      store_agents: {
        Row: {
          code: string
          commission_pct: number
          created_at: string
          district: string | null
          id: string
          is_active: boolean
          name: string
          note: string | null
          phone: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          commission_pct?: number
          created_at?: string
          district?: string | null
          id?: string
          is_active?: boolean
          name: string
          note?: string | null
          phone?: string | null
          user_id: string
        }
        Update: {
          code?: string
          commission_pct?: number
          created_at?: string
          district?: string | null
          id?: string
          is_active?: boolean
          name?: string
          note?: string | null
          phone?: string | null
          user_id?: string
        }
        Relationships: []
      }
      store_bundle_items: {
        Row: {
          bundle_id: string
          product_id: string
          qty: number
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          product_id: string
          qty?: number
        }
        Update: {
          bundle_id?: string
          product_id?: string
          qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "store_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_bundles: {
        Row: {
          created_at: string
          crop: string | null
          description: string
          discount_pct: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          pin: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop?: string | null
          description?: string
          discount_pct?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          pin?: number
        }
        Update: {
          created_at?: string
          crop?: string | null
          description?: string
          discount_pct?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          pin?: number
        }
        Relationships: []
      }
      store_delivery_zones: {
        Row: {
          cod_enabled: boolean
          days: string | null
          district: string
          fee: number
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          cod_enabled?: boolean
          days?: string | null
          district: string
          fee: number
          is_active?: boolean
        }
        Update: {
          cod_enabled?: boolean
          days?: string | null
          district?: string
          fee?: number
          is_active?: boolean
        }
        Relationships: []
      }
      store_order_events: {
        Row: {
          actor: string | null
          created_at: string
          from_status: string | null
          id: string
          note: string | null
          order_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id: string
          to_status: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_items: {
        Row: {
          bundle_id: string | null
          id: string
          line_total: number
          name: string
          order_id: string
          pack_size: string
          product_id: string | null
          qty: number
          reminded_at: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          bundle_id?: string | null
          id?: string
          line_total: number
          name: string
          order_id: string
          pack_size: string
          product_id?: string | null
          qty: number
          reminded_at?: string | null
          unit_price: number
        }
        Update: {
          bundle_id?: string | null
          id?: string
          line_total?: number
          name?: string
          order_id?: string
          pack_size?: string
          product_id?: string | null
          qty?: number
          reminded_at?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          address: string
          admin_note: string | null
          agent_id: string | null
          commission: number
          commission_status: string | null
          created_at: string
          customer_name: string
          delivered_at: string | null
          delivery_fee: number
          discount: number
          discount_note: string | null
          district: string
          gateway: string | null
          gateway_card: string | null
          gateway_tran_id: string | null
          gateway_val_id: string | null
          id: string
          note: string | null
          order_no: number
          paid_at: string | null
          payer_phone: string | null
          payment_method: string
          payment_status: string
          phone: string
          source: string | null
          status: string
          stock_taken: boolean
          subtotal: number
          total: number
          tracking: string | null
          trx_id: string | null
          upazila: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          admin_note?: string | null
          agent_id?: string | null
          commission?: number
          commission_status?: string | null
          created_at?: string
          customer_name: string
          delivered_at?: string | null
          delivery_fee: number
          discount?: number
          discount_note?: string | null
          district: string
          gateway?: string | null
          gateway_card?: string | null
          gateway_tran_id?: string | null
          gateway_val_id?: string | null
          id?: string
          note?: string | null
          order_no?: number
          paid_at?: string | null
          payer_phone?: string | null
          payment_method: string
          payment_status?: string
          phone: string
          source?: string | null
          status?: string
          stock_taken?: boolean
          subtotal: number
          total: number
          tracking?: string | null
          trx_id?: string | null
          upazila?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          admin_note?: string | null
          agent_id?: string | null
          commission?: number
          commission_status?: string | null
          created_at?: string
          customer_name?: string
          delivered_at?: string | null
          delivery_fee?: number
          discount?: number
          discount_note?: string | null
          district?: string
          gateway?: string | null
          gateway_card?: string | null
          gateway_tran_id?: string | null
          gateway_val_id?: string | null
          id?: string
          note?: string | null
          order_no?: number
          paid_at?: string | null
          payer_phone?: string | null
          payment_method?: string
          payment_status?: string
          phone?: string
          source?: string | null
          status?: string
          stock_taken?: boolean
          subtotal?: number
          total?: number
          tracking?: string | null
          trx_id?: string | null
          upazila?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "store_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          crops: string[]
          dae_reg_no: string | null
          description: string
          id: string
          image_url: string | null
          ingredient_ids: string[]
          ingredient_label: string | null
          is_active: boolean
          low_stock_at: number
          mrp: number | null
          name: string
          pack_grams: number | null
          pack_size: string
          phi_days: number | null
          pin: number
          price: number
          rating_avg: number | null
          rating_count: number
          reorder_days: number | null
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category: string
          created_at?: string
          crops?: string[]
          dae_reg_no?: string | null
          description?: string
          id?: string
          image_url?: string | null
          ingredient_ids?: string[]
          ingredient_label?: string | null
          is_active?: boolean
          low_stock_at?: number
          mrp?: number | null
          name: string
          pack_grams?: number | null
          pack_size: string
          phi_days?: number | null
          pin?: number
          price: number
          rating_avg?: number | null
          rating_count?: number
          reorder_days?: number | null
          stock?: number
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          crops?: string[]
          dae_reg_no?: string | null
          description?: string
          id?: string
          image_url?: string | null
          ingredient_ids?: string[]
          ingredient_label?: string | null
          is_active?: boolean
          low_stock_at?: number
          mrp?: number | null
          name?: string
          pack_grams?: number | null
          pack_size?: string
          phi_days?: number | null
          pin?: number
          price?: number
          rating_avg?: number | null
          rating_count?: number
          reorder_days?: number | null
          stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      store_reviews: {
        Row: {
          author_name: string
          body: string
          created_at: string
          district: string | null
          id: string
          product_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          body?: string
          created_at?: string
          district?: string | null
          id?: string
          product_id: string
          rating: number
          user_id?: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          district?: string | null
          id?: string
          product_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          bkash_number: string | null
          cod_enabled: boolean
          default_delivery_fee: number
          free_delivery_over: number | null
          id: number
          is_open: boolean
          nagad_number: string | null
          online_pay_enabled: boolean
          pro_discount_pct: number
          pro_free_delivery: boolean
          support_phone: string | null
          surfaces: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bkash_number?: string | null
          cod_enabled?: boolean
          default_delivery_fee?: number
          free_delivery_over?: number | null
          id?: number
          is_open?: boolean
          nagad_number?: string | null
          online_pay_enabled?: boolean
          pro_discount_pct?: number
          pro_free_delivery?: boolean
          support_phone?: string | null
          surfaces?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          bkash_number?: string | null
          cod_enabled?: boolean
          default_delivery_fee?: number
          free_delivery_over?: number | null
          id?: number
          is_open?: boolean
          nagad_number?: string | null
          online_pay_enabled?: boolean
          pro_discount_pct?: number
          pro_free_delivery?: boolean
          support_phone?: string | null
          surfaces?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      user_crop_plans: {
        Row: {
          created_at: string
          crop_type: string
          id: string
          is_active: boolean
          is_gap: boolean
          land_shotok: number | null
          planting_date: string
          user_id: string
          variety: string | null
          yield_kg: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crop_type: string
          id?: string
          is_active?: boolean
          is_gap?: boolean
          land_shotok?: number | null
          planting_date: string
          user_id: string
          variety?: string | null
          yield_kg?: number | null
        }
        Update: {
          created_at?: string
          crop_type?: string
          id?: string
          is_active?: boolean
          is_gap?: boolean
          land_shotok?: number | null
          planting_date?: string
          user_id?: string
          variety?: string | null
          yield_kg?: number | null
        }
        Relationships: []
      }
      user_reports: {
        Row: {
          content_id: string | null
          content_type: string
          created_at: string
          description: string | null
          id: string
          reason: string
          reported_user_id: string | null
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id?: string | null
          content_type: string
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reported_user_id?: string | null
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          content_id?: string | null
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weather_alerts_sent: {
        Row: {
          alert_type: string
          day: string | null
          district: string
          id: string
          sent_at: string
          upazila: string | null
        }
        ComputedFields: never
        Insert: {
          alert_type: string
          day?: never
          district: string
          id?: string
          sent_at?: string
          upazila?: string | null
        }
        Update: {
          alert_type?: string
          day?: never
          district?: string
          id?: string
          sent_at?: string
          upazila?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_krishok_barta_preparation: {
        Args: { p_date: string; p_token: string }
        Returns: boolean
      }
      add_group_members: {
        Args: { _group_id: string; _member_ids: string[] }
        Returns: number
      }
      admin_find_user_by_phone: { Args: { _phone: string }; Returns: string }
      admin_get_phones: {
        Args: { _ids: string[] }
        Returns: {
          id: string
          phone: string
        }[]
      }
      admin_send_store_offer: {
        Args: {
          p_body: string
          p_crop: string
          p_district: string
          p_title: string
        }
        Returns: number
      }
      admin_store_agent_balances: {
        Args: Record<PropertyKey, never>
        Returns: {
          agent_id: string
          earned: number
          orders: number
          paid: number
          pending: number
          sales: number
        }[]
      }
      admin_update_store_order: {
        Args: {
          p_note: string
          p_order: string
          p_payment_status: string
          p_status: string
          p_tracking: string
        }
        Returns: undefined
      }
      are_friends: { Args: { _a: string; _b: string }; Returns: boolean }
      bn_digits: { Args: { _v: number }; Returns: string }
      bn_price: { Args: { _v: number }; Returns: string }
      cancel_connection: {
        Args: { connection_id: string }
        Returns: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "connections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_my_store_order: { Args: { p_order: string }; Returns: undefined }
      cleanup_ai_chat_cache: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consume_ai_quota: { Args: { _feature: string }; Returns: boolean }
      create_group_chat: {
        Args: { _member_ids: string[]; _name: string; _topic: string }
        Returns: string
      }
      cron_hook_base_url: { Args: Record<PropertyKey, never>; Returns: string }
      evaluate_price_alerts: {
        Args: {
          p_district: string
          p_exclude_user?: string
          p_previous: number
          p_price: number
          p_product: string
          p_ref: string
          p_source: string
          p_unit: string
        }
        Returns: number
      }
      finish_krishok_barta_preparation: {
        Args: { p_error?: string; p_pause?: boolean; p_token: string }
        Returns: undefined
      }
      get_connected_farmer_phone: {
        Args: { target_user_id: string }
        Returns: string
      }
      get_connection_state: {
        Args: { target_user_id: string }
        Returns: string
      }
      get_direct_threads: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_body: string
          last_message_at: string
          peer_avatar_url: string
          peer_district: string
          peer_id: string
          peer_name: string
          unread_count: number
        }[]
      }
      get_exchange_phone: { Args: { _id: string }; Returns: string }
      get_group_threads: {
        Args: Record<PropertyKey, never>
        Returns: {
          group_id: string
          last_body: string
          last_message_at: string
          last_sender_name: string
          member_count: number
          my_role: string
          name: string
          topic: string
          unread_count: number
        }[]
      }
      get_krishok_barta_archive: {
        Args: { p_before?: string; p_limit?: number; p_search?: string }
        Returns: {
          content: string
          image_url: string
          post_id: string
          published_at: string
          source_name: string
          source_url: string
          tag: string
          title: string
        }[]
      }
      get_my_phone: { Args: Record<PropertyKey, never>; Returns: string }
      get_price_history: {
        Args: { p_days?: number; p_district: string; p_product: string }
        Returns: {
          avg_price: number
          data_points: number
          max_price: number
          min_price: number
          price_date: string
          source: string
        }[]
      }
      get_public_connected_farmers: {
        Args: { target_user_id: string }
        Returns: {
          avatar_url: string
          bio: string
          crops: string[]
          district: string
          id: string
          is_verified: boolean
          name: string
          role: string
          upazila: string
        }[]
      }
      get_public_user_roles: {
        Args: { _ids: string[] }
        Returns: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_cache_hit: { Args: { _id: string }; Returns: undefined }
      invoke_cron_hook: { Args: { _path: string }; Returns: number }
      invoke_cron_hook_with_timeout: {
        Args: { _path: string; _timeout_ms: number }
        Returns: number
      }
      is_active_user: { Args: { _user_id: string }; Returns: boolean }
      is_group_admin: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      mark_direct_messages_read: {
        Args: { peer_user_id: string }
        Returns: number
      }
      mark_group_read: { Args: { _group_id: string }; Returns: undefined }
      my_store_agent_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      place_store_order:
        | {
            Args: {
              p_address: string
              p_district: string
              p_items: Json
              p_name: string
              p_note: string
              p_payer_phone: string
              p_payment_method: string
              p_phone: string
              p_source: string
              p_trx_id: string
              p_upazila: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_address: string
              p_agent_code: string
              p_district: string
              p_items: Json
              p_name: string
              p_note: string
              p_payer_phone: string
              p_payment_method: string
              p_phone: string
              p_source: string
              p_trx_id: string
              p_upazila: string
            }
            Returns: Json
          }
      publish_krishok_barta_draft: { Args: { p_date: string }; Returns: string }
      record_cache_feedback: {
        Args: { _helpful: boolean; _id: string }
        Returns: undefined
      }
      remove_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: undefined
      }
      request_connection: {
        Args: { target_user_id: string }
        Returns: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "connections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_connection: {
        Args: { connection_id: string; next_status: string }
        Returns: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "connections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resume_krishok_barta_preparation: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      search_cache: {
        Args: {
          filter_category?: string
          filter_season?: string
          max_results?: number
          query_embedding: string
          similarity_threshold?: number
        }
        Returns: {
          answer: string
          category: string
          hit_count: number
          id: string
          question: string
          similarity: number
        }[]
      }
      send_direct_message: {
        Args: { message_body: string; target_user_id: string }
        Returns: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        SetofOptions: {
          from: "*"
          to: "direct_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_app_base_url: { Args: { _url: string }; Returns: undefined }
      set_cron_secret: { Args: { _value: string }; Returns: undefined }
      store_gateway_begin: {
        Args: { p_order: string; p_user: string }
        Returns: Json
      }
      store_gateway_paid: {
        Args: {
          p_amount: number
          p_card: string
          p_tran_id: string
          p_val_id: string
        }
        Returns: Json
      }
      store_has_received: { Args: { p_product: string }; Returns: boolean }
      store_is_pro: { Args: { p_user: string }; Returns: boolean }
      store_reorder_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      suggest_farmers_by_crops: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          common_crops: string[]
          crops: string[]
          district: string
          id: string
          is_verified: boolean
          name: string
          upazila: string
        }[]
      }
      unfriend_connection: {
        Args: { connection_id: string }
        Returns: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "connections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_ai_model_setting: {
        Args: {
          _api_key_secret: string
          _feature_key: string
          _is_active: boolean
          _model: string
          _provider: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "farmer" | "expert" | "moderator" | "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["farmer", "expert", "moderator", "admin"],
    },
  },
} as const
