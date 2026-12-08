export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      billing_settings: {
        Row: {
          extra_room_eur: number;
          extra_room_mad: number;
          founding_discount_pct: number;
          id: boolean;
          payment_instructions: string | null;
          seller_address: string | null;
          seller_email: string | null;
          seller_ice: string | null;
          seller_if: string | null;
          seller_name: string | null;
          seller_rc: string | null;
          trial_days: number;
          vat_rate: number;
          x_account_eur: number;
          x_account_mad: number;
        };
        ComputedFields: never;
        Insert: {
          extra_room_eur?: number;
          extra_room_mad?: number;
          founding_discount_pct?: number;
          id?: boolean;
          payment_instructions?: string | null;
          seller_address?: string | null;
          seller_email?: string | null;
          seller_ice?: string | null;
          seller_if?: string | null;
          seller_name?: string | null;
          seller_rc?: string | null;
          trial_days?: number;
          vat_rate?: number;
          x_account_eur?: number;
          x_account_mad?: number;
        };
        Update: {
          extra_room_eur?: number;
          extra_room_mad?: number;
          founding_discount_pct?: number;
          id?: boolean;
          payment_instructions?: string | null;
          seller_address?: string | null;
          seller_email?: string | null;
          seller_ice?: string | null;
          seller_if?: string | null;
          seller_name?: string | null;
          seller_rc?: string | null;
          trial_days?: number;
          vat_rate?: number;
          x_account_eur?: number;
          x_account_mad?: number;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          accent_color: string;
          archived_at: string | null;
          bio: string | null;
          category: string | null;
          client_password: string;
          cover_url: string | null;
          created_at: string;
          followers: string | null;
          following: number | null;
          id: string;
          link: string | null;
          logo_url: string | null;
          name: string;
          organization_id: string | null;
          profile_pic_url: string | null;
          slug: string;
          updated_at: string;
          username: string | null;
        };
        ComputedFields: never;
        Insert: {
          accent_color?: string;
          archived_at?: string | null;
          bio?: string | null;
          category?: string | null;
          client_password?: string;
          cover_url?: string | null;
          created_at?: string;
          followers?: string | null;
          following?: number | null;
          id?: string;
          link?: string | null;
          logo_url?: string | null;
          name: string;
          organization_id?: string | null;
          profile_pic_url?: string | null;
          slug: string;
          updated_at?: string;
          username?: string | null;
        };
        Update: {
          accent_color?: string;
          archived_at?: string | null;
          bio?: string | null;
          category?: string | null;
          client_password?: string;
          cover_url?: string | null;
          created_at?: string;
          followers?: string | null;
          following?: number | null;
          id?: string;
          link?: string | null;
          logo_url?: string | null;
          name?: string;
          organization_id?: string | null;
          profile_pic_url?: string | null;
          slug?: string;
          updated_at?: string;
          username?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "companies_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      contacts: {
        Row: {
          created_at: string;
          email: string | null;
          id: string;
          message: string;
          name: string;
          phone: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          id?: string;
          message: string;
          name: string;
          phone?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          id?: string;
          message?: string;
          name?: string;
          phone?: string | null;
        };
        Relationships: [];
      };
      highlights: {
        Row: {
          company_id: string;
          created_at: string;
          emoji: string | null;
          id: string;
          image: string | null;
          label: string | null;
          organization_id: string | null;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          company_id: string;
          created_at?: string;
          emoji?: string | null;
          id?: string;
          image?: string | null;
          label?: string | null;
          organization_id?: string | null;
          position?: number;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          emoji?: string | null;
          id?: string;
          image?: string | null;
          label?: string | null;
          organization_id?: string | null;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "highlights_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlights_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      integration_configs: {
        Row: {
          app_name: string | null;
          auth_config_id: string | null;
          auth_mode: string;
          created_at: string;
          enabled: boolean;
          id: string;
          oauth_redirect_uri: string | null;
          platform: Database["public"]["Enums"]["platform"];
          provisioned_at: string | null;
          provisioning_error: string | null;
          scopes: string | null;
          toolkit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          app_name?: string | null;
          auth_config_id?: string | null;
          auth_mode?: string;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          oauth_redirect_uri?: string | null;
          platform: Database["public"]["Enums"]["platform"];
          provisioned_at?: string | null;
          provisioning_error?: string | null;
          scopes?: string | null;
          toolkit: string;
          updated_at?: string;
        };
        Update: {
          app_name?: string | null;
          auth_config_id?: string | null;
          auth_mode?: string;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          oauth_redirect_uri?: string | null;
          platform?: Database["public"]["Enums"]["platform"];
          provisioned_at?: string | null;
          provisioning_error?: string | null;
          scopes?: string | null;
          toolkit?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      integration_events: {
        Row: {
          company_id: string | null;
          created_at: string;
          id: string;
          message: string | null;
          organization_id: string | null;
          payload: Json | null;
          social_account_id: string | null;
          type: Database["public"]["Enums"]["integration_event_type"];
        };
        ComputedFields: never;
        Insert: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          organization_id?: string | null;
          payload?: Json | null;
          social_account_id?: string | null;
          type: Database["public"]["Enums"]["integration_event_type"];
        };
        Update: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          organization_id?: string | null;
          payload?: Json | null;
          social_account_id?: string | null;
          type?: Database["public"]["Enums"]["integration_event_type"];
        };
        Relationships: [
          {
            foreignKeyName: "integration_events_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "integration_events_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "integration_events_social_account_id_fkey";
            columns: ["social_account_id"];
            isOneToOne: false;
            referencedRelation: "social_accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          created_at: string;
          created_by: string | null;
          currency: string;
          due_at: string | null;
          id: string;
          issued_at: string | null;
          lines: NonNullable<Json>;
          notes: string | null;
          number: string | null;
          organization_id: string;
          paid: number;
          period_end: string | null;
          period_start: string | null;
          status: string;
          subtotal: number;
          total: number;
          vat: number;
          vat_rate: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          due_at?: string | null;
          id?: string;
          issued_at?: string | null;
          lines?: NonNullable<Json>;
          notes?: string | null;
          number?: string | null;
          organization_id: string;
          paid?: number;
          period_end?: string | null;
          period_start?: string | null;
          status?: string;
          subtotal?: number;
          total?: number;
          vat?: number;
          vat_rate?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          due_at?: string | null;
          id?: string;
          issued_at?: string | null;
          lines?: NonNullable<Json>;
          notes?: string | null;
          number?: string | null;
          organization_id?: string;
          paid?: number;
          period_end?: string | null;
          period_start?: string | null;
          status?: string;
          subtotal?: number;
          total?: number;
          vat?: number;
          vat_rate?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          company_id: string | null;
          created_at: string;
          dedupe_key: string | null;
          id: string;
          link: string | null;
          organization_id: string | null;
          post_id: string | null;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          company_id?: string | null;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          link?: string | null;
          organization_id?: string | null;
          post_id?: string | null;
          read_at?: string | null;
          title: string;
          type: string;
          user_id?: string | null;
        };
        Update: {
          body?: string | null;
          company_id?: string | null;
          created_at?: string;
          dedupe_key?: string | null;
          id?: string;
          link?: string | null;
          organization_id?: string | null;
          post_id?: string | null;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_invites: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          organization_id: string;
          role: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          organization_id: string;
          role?: string;
          token?: string;
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          organization_id?: string;
          role?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_invites_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_members: {
        Row: {
          created_at: string;
          organization_id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          organization_id: string;
          role?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          organization_id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          billing_address: string | null;
          billing_cycle: string;
          billing_email: string | null;
          billing_ice: string | null;
          billing_name: string | null;
          brand_color: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          current_period_end: string | null;
          extra_rooms: number;
          founding: boolean;
          id: string;
          internal: boolean;
          logo_url: string | null;
          name: string;
          paddle_customer_id: string | null;
          paddle_price_id: string | null;
          paddle_subscription_id: string | null;
          paddle_subscription_status: string | null;
          phone: string | null;
          plan_code: string;
          slug: string;
          status: string;
          trial_ends_at: string | null;
          two_step: boolean;
          updated_at: string;
          x_accounts: number;
        };
        ComputedFields: never;
        Insert: {
          billing_address?: string | null;
          billing_cycle?: string;
          billing_email?: string | null;
          billing_ice?: string | null;
          billing_name?: string | null;
          brand_color?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          current_period_end?: string | null;
          extra_rooms?: number;
          founding?: boolean;
          id?: string;
          internal?: boolean;
          logo_url?: string | null;
          name: string;
          paddle_customer_id?: string | null;
          paddle_price_id?: string | null;
          paddle_subscription_id?: string | null;
          paddle_subscription_status?: string | null;
          phone?: string | null;
          plan_code?: string;
          slug: string;
          status?: string;
          trial_ends_at?: string | null;
          two_step?: boolean;
          updated_at?: string;
          x_accounts?: number;
        };
        Update: {
          billing_address?: string | null;
          billing_cycle?: string;
          billing_email?: string | null;
          billing_ice?: string | null;
          billing_name?: string | null;
          brand_color?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          current_period_end?: string | null;
          extra_rooms?: number;
          founding?: boolean;
          id?: string;
          internal?: boolean;
          logo_url?: string | null;
          name?: string;
          paddle_customer_id?: string | null;
          paddle_price_id?: string | null;
          paddle_subscription_id?: string | null;
          paddle_subscription_status?: string | null;
          phone?: string | null;
          plan_code?: string;
          slug?: string;
          status?: string;
          trial_ends_at?: string | null;
          two_step?: boolean;
          updated_at?: string;
          x_accounts?: number;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_plan_code_fkey";
            columns: ["plan_code"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["code"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          invoice_id: string | null;
          method: string;
          organization_id: string;
          received_at: string;
          recorded_by: string | null;
          reference: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          invoice_id?: string | null;
          method: string;
          organization_id: string;
          received_at?: string;
          recorded_by?: string | null;
          reference?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          invoice_id?: string | null;
          method?: string;
          organization_id?: string;
          received_at?: string;
          recorded_by?: string | null;
          reference?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      plan_requests: {
        Row: {
          billing_cycle: string | null;
          created_at: string;
          extra_rooms: number | null;
          handled_at: string | null;
          id: string;
          note: string | null;
          organization_id: string;
          plan_code: string | null;
          requested_by: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          billing_cycle?: string | null;
          created_at?: string;
          extra_rooms?: number | null;
          handled_at?: string | null;
          id?: string;
          note?: string | null;
          organization_id: string;
          plan_code?: string | null;
          requested_by?: string | null;
          status?: string;
        };
        Update: {
          billing_cycle?: string | null;
          created_at?: string;
          extra_rooms?: number | null;
          handled_at?: string | null;
          id?: string;
          note?: string | null;
          organization_id?: string;
          plan_code?: string | null;
          requested_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plan_requests_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plan_requests_plan_code_fkey";
            columns: ["plan_code"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["code"];
          },
        ];
      };
      plans: {
        Row: {
          analytics: boolean;
          badge: boolean;
          client_report: boolean;
          code: string;
          extra_rooms_allowed: boolean;
          members: number | null;
          name: string;
          price_eur: number;
          price_mad: number;
          public: boolean;
          publishing: boolean;
          review_posts_month: number | null;
          rooms: number | null;
          sort: number;
          storage_gb_per_room: number;
          two_step: boolean;
          white_label: boolean;
        };
        ComputedFields: never;
        Insert: {
          analytics?: boolean;
          badge?: boolean;
          client_report?: boolean;
          code: string;
          extra_rooms_allowed?: boolean;
          members?: number | null;
          name: string;
          price_eur: number;
          price_mad: number;
          public?: boolean;
          publishing?: boolean;
          review_posts_month?: number | null;
          rooms?: number | null;
          sort?: number;
          storage_gb_per_room?: number;
          two_step?: boolean;
          white_label?: boolean;
        };
        Update: {
          analytics?: boolean;
          badge?: boolean;
          client_report?: boolean;
          code?: string;
          extra_rooms_allowed?: boolean;
          members?: number | null;
          name?: string;
          price_eur?: number;
          price_mad?: number;
          public?: boolean;
          publishing?: boolean;
          review_posts_month?: number | null;
          rooms?: number | null;
          sort?: number;
          storage_gb_per_room?: number;
          two_step?: boolean;
          white_label?: boolean;
        };
        Relationships: [];
      };
      post_comments: {
        Row: {
          author: string;
          author_name: string | null;
          body: string;
          company_id: string;
          created_at: string;
          id: string;
          media_index: number;
          organization_id: string | null;
          parent_id: string | null;
          post_id: string;
          resolved: boolean;
          resolved_at: string | null;
          x: number | null;
          y: number | null;
        };
        ComputedFields: never;
        Insert: {
          author: string;
          author_name?: string | null;
          body: string;
          company_id: string;
          created_at?: string;
          id?: string;
          media_index?: number;
          organization_id?: string | null;
          parent_id?: string | null;
          post_id: string;
          resolved?: boolean;
          resolved_at?: string | null;
          x?: number | null;
          y?: number | null;
        };
        Update: {
          author?: string;
          author_name?: string | null;
          body?: string;
          company_id?: string;
          created_at?: string;
          id?: string;
          media_index?: number;
          organization_id?: string | null;
          parent_id?: string | null;
          post_id?: string;
          resolved?: boolean;
          resolved_at?: string | null;
          x?: number | null;
          y?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "post_comments_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "post_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          approved_content_version: number | null;
          caption: string | null;
          client_comment: string | null;
          company_id: string;
          content_version: number;
          created_at: string;
          decided_at: string | null;
          extra_media: NonNullable<Json>;
          id: string;
          media_type: string | null;
          media_url: string | null;
          organization_id: string | null;
          platform: Database["public"]["Enums"]["platform"];
          position: number;
          post_type: Database["public"]["Enums"]["post_type"];
          post_url: string | null;
          posted_at: string | null;
          publish_state: string | null;
          scheduled_at: string | null;
          status: Database["public"]["Enums"]["approval_status"];
          team_approved_at: string | null;
          team_approved_by: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approved_content_version?: number | null;
          caption?: string | null;
          client_comment?: string | null;
          company_id: string;
          content_version?: number;
          created_at?: string;
          decided_at?: string | null;
          extra_media?: NonNullable<Json>;
          id?: string;
          media_type?: string | null;
          media_url?: string | null;
          organization_id?: string | null;
          platform: Database["public"]["Enums"]["platform"];
          position?: number;
          post_type?: Database["public"]["Enums"]["post_type"];
          post_url?: string | null;
          posted_at?: string | null;
          publish_state?: string | null;
          scheduled_at?: string | null;
          status?: Database["public"]["Enums"]["approval_status"];
          team_approved_at?: string | null;
          team_approved_by?: string | null;
          updated_at?: string;
        };
        Update: {
          approved_content_version?: number | null;
          caption?: string | null;
          client_comment?: string | null;
          company_id?: string;
          content_version?: number;
          created_at?: string;
          decided_at?: string | null;
          extra_media?: NonNullable<Json>;
          id?: string;
          media_type?: string | null;
          media_url?: string | null;
          organization_id?: string | null;
          platform?: Database["public"]["Enums"]["platform"];
          position?: number;
          post_type?: Database["public"]["Enums"]["post_type"];
          post_url?: string | null;
          posted_at?: string | null;
          publish_state?: string | null;
          scheduled_at?: string | null;
          status?: Database["public"]["Enums"]["approval_status"];
          team_approved_at?: string | null;
          team_approved_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      published_posts: {
        Row: {
          created_at: string;
          external_post_id: string | null;
          external_url: string | null;
          id: string;
          job_id: string;
          platform: Database["public"]["Enums"]["platform"];
          post_id: string;
          published_at: string;
          raw: Json | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          external_post_id?: string | null;
          external_url?: string | null;
          id?: string;
          job_id: string;
          platform: Database["public"]["Enums"]["platform"];
          post_id: string;
          published_at?: string;
          raw?: Json | null;
        };
        Update: {
          created_at?: string;
          external_post_id?: string | null;
          external_url?: string | null;
          id?: string;
          job_id?: string;
          platform?: Database["public"]["Enums"]["platform"];
          post_id?: string;
          published_at?: string;
          raw?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "published_posts_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: true;
            referencedRelation: "publishing_jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "published_posts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      publishing_attempts: {
        Row: {
          attempt_no: number;
          error_code: string | null;
          error_message: string | null;
          finished_at: string | null;
          id: string;
          job_id: string;
          outcome: string;
          provider_request_id: string | null;
          provider_response: Json | null;
          started_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempt_no: number;
          error_code?: string | null;
          error_message?: string | null;
          finished_at?: string | null;
          id?: string;
          job_id: string;
          outcome?: string;
          provider_request_id?: string | null;
          provider_response?: Json | null;
          started_at?: string;
        };
        Update: {
          attempt_no?: number;
          error_code?: string | null;
          error_message?: string | null;
          finished_at?: string | null;
          id?: string;
          job_id?: string;
          outcome?: string;
          provider_request_id?: string | null;
          provider_response?: Json | null;
          started_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publishing_attempts_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "publishing_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      publishing_audit_logs: {
        Row: {
          action: string;
          actor_type: string;
          actor_user_id: string | null;
          created_at: string;
          detail: Json | null;
          id: string;
          job_id: string | null;
          post_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_type?: string;
          actor_user_id?: string | null;
          created_at?: string;
          detail?: Json | null;
          id?: string;
          job_id?: string | null;
          post_id?: string | null;
        };
        Update: {
          action?: string;
          actor_type?: string;
          actor_user_id?: string | null;
          created_at?: string;
          detail?: Json | null;
          id?: string;
          job_id?: string | null;
          post_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "publishing_audit_logs_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "publishing_jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publishing_audit_logs_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      publishing_jobs: {
        Row: {
          approved_content_version: number | null;
          attempts_count: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          idempotency_key: string;
          kind: Database["public"]["Enums"]["publishing_job_kind"];
          last_error: string | null;
          locked_at: string | null;
          organization_id: string | null;
          platform: Database["public"]["Enums"]["platform"];
          post_id: string;
          scheduled_for: string | null;
          social_account_id: string | null;
          status: Database["public"]["Enums"]["publishing_job_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approved_content_version?: number | null;
          attempts_count?: number;
          company_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          idempotency_key: string;
          kind?: Database["public"]["Enums"]["publishing_job_kind"];
          last_error?: string | null;
          locked_at?: string | null;
          organization_id?: string | null;
          platform: Database["public"]["Enums"]["platform"];
          post_id: string;
          scheduled_for?: string | null;
          social_account_id?: string | null;
          status?: Database["public"]["Enums"]["publishing_job_status"];
          updated_at?: string;
        };
        Update: {
          approved_content_version?: number | null;
          attempts_count?: number;
          company_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          idempotency_key?: string;
          kind?: Database["public"]["Enums"]["publishing_job_kind"];
          last_error?: string | null;
          locked_at?: string | null;
          organization_id?: string | null;
          platform?: Database["public"]["Enums"]["platform"];
          post_id?: string;
          scheduled_for?: string | null;
          social_account_id?: string | null;
          status?: Database["public"]["Enums"]["publishing_job_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publishing_jobs_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publishing_jobs_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publishing_jobs_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publishing_jobs_social_account_id_fkey";
            columns: ["social_account_id"];
            isOneToOne: false;
            referencedRelation: "social_accounts";
            referencedColumns: ["id"];
          },
        ];
      };
      social_accounts: {
        Row: {
          account_type: string | null;
          avatar_url: string | null;
          can_publish: boolean;
          capabilities: NonNullable<Json>;
          company_id: string;
          composio_user_id: string;
          connected_account_id: string;
          created_at: string;
          created_by: string | null;
          display_name: string;
          external_account_id: string | null;
          id: string;
          last_checked_at: string | null;
          last_error: string | null;
          last_synced_at: string | null;
          organization_id: string | null;
          permissions: NonNullable<Json>;
          platform: Database["public"]["Enums"]["platform"];
          status: Database["public"]["Enums"]["social_account_status"];
          updated_at: string;
          username: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type?: string | null;
          avatar_url?: string | null;
          can_publish?: boolean;
          capabilities?: NonNullable<Json>;
          company_id: string;
          composio_user_id: string;
          connected_account_id: string;
          created_at?: string;
          created_by?: string | null;
          display_name?: string;
          external_account_id?: string | null;
          id?: string;
          last_checked_at?: string | null;
          last_error?: string | null;
          last_synced_at?: string | null;
          organization_id?: string | null;
          permissions?: NonNullable<Json>;
          platform: Database["public"]["Enums"]["platform"];
          status?: Database["public"]["Enums"]["social_account_status"];
          updated_at?: string;
          username?: string | null;
        };
        Update: {
          account_type?: string | null;
          avatar_url?: string | null;
          can_publish?: boolean;
          capabilities?: NonNullable<Json>;
          company_id?: string;
          composio_user_id?: string;
          connected_account_id?: string;
          created_at?: string;
          created_by?: string | null;
          display_name?: string;
          external_account_id?: string | null;
          id?: string;
          last_checked_at?: string | null;
          last_error?: string | null;
          last_synced_at?: string | null;
          organization_id?: string | null;
          permissions?: NonNullable<Json>;
          platform?: Database["public"]["Enums"]["platform"];
          status?: Database["public"]["Enums"]["social_account_status"];
          updated_at?: string;
          username?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "social_accounts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "social_accounts_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      paddle_webhook_events: {
        Row: {
          event_id: string;
          event_type: string | null;
          processed_at: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          event_type?: string | null;
          processed_at?: string;
        };
        Update: {
          event_id?: string;
          event_type?: string | null;
          processed_at?: string;
        };
        Relationships: [];
      };
      paddle_subscriptions: {
        Row: {
          created_at: string;
          current_period_end: string | null;
          customer_id: string;
          last_event_at: string;
          organization_id: string | null;
          paddle_status: string;
          plan_code: string | null;
          price_id: string | null;
          scheduled_change_action: string | null;
          scheduled_change_effective_at: string | null;
          status: string;
          subscription_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          current_period_end?: string | null;
          customer_id: string;
          last_event_at: string;
          organization_id?: string | null;
          paddle_status: string;
          plan_code?: string | null;
          price_id?: string | null;
          scheduled_change_action?: string | null;
          scheduled_change_effective_at?: string | null;
          status: string;
          subscription_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          current_period_end?: string | null;
          customer_id?: string;
          last_event_at?: string;
          organization_id?: string | null;
          paddle_status?: string;
          plan_code?: string | null;
          price_id?: string | null;
          scheduled_change_action?: string | null;
          scheduled_change_effective_at?: string | null;
          status?: string;
          subscription_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "paddle_subscriptions_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      paddle_prepaid_grants: {
        Row: {
          days: number;
          granted_at: string;
          organization_id: string;
          plan_code: string;
          transaction_id: string;
        };
        ComputedFields: never;
        Insert: {
          days: number;
          granted_at?: string;
          organization_id: string;
          plan_code: string;
          transaction_id: string;
        };
        Update: {
          days?: number;
          granted_at?: string;
          organization_id?: string;
          plan_code?: string;
          transaction_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "paddle_prepaid_grants_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          company_id: string | null;
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          company_id?: string | null;
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invite: { Args: { _token: string }; Returns: string };
      claim_due_publishing_jobs: {
        Args: { p_limit?: number };
        Returns: {
          approved_content_version: number | null;
          attempts_count: number;
          company_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          idempotency_key: string;
          kind: Database["public"]["Enums"]["publishing_job_kind"];
          last_error: string | null;
          locked_at: string | null;
          organization_id: string | null;
          platform: Database["public"]["Enums"]["platform"];
          post_id: string;
          scheduled_for: string | null;
          social_account_id: string | null;
          status: Database["public"]["Enums"]["publishing_job_status"];
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "publishing_jobs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      company_in_my_org: { Args: { _company: string }; Returns: boolean };
      company_is_live: { Args: { _company: string }; Returns: boolean };
      create_organization: { Args: { _name: string; _phone?: string }; Returns: string };
      has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"]; _user_id: string };
        Returns: boolean;
      };
      invite_member: { Args: { _email: string; _role?: string }; Returns: string };
      invite_preview: {
        Args: { _token: string };
        Returns: {
          accepted: boolean;
          email: string;
          expired: boolean;
          organization_name: string;
          role: string;
        }[];
      };
      is_org_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      list_org_members: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          created_at: string;
          email: string;
          last_sign_in_at: string;
          name: string;
          role: string;
          user_id: string;
        }[];
      };
      my_org_id: { Args: Record<PropertyKey, never>; Returns: string };
      my_org_role: { Args: Record<PropertyKey, never>; Returns: string };
      my_org_usage: { Args: Record<PropertyKey, never>; Returns: Json };
      next_invoice_number: { Args: Record<PropertyKey, never>; Returns: string };
      paddle_grant_prepaid: {
        Args: {
          p_customer_id?: string | null;
          p_days: number;
          p_event_at: string;
          p_organization_id: string;
          p_plan_code: string;
          p_transaction_id: string;
        };
        Returns: undefined;
      };
      paddle_upsert_subscription: {
        Args: {
          p_billing_cycle: string;
          p_customer_id: string;
          p_current_period_end?: string | null;
          p_custom_data?: Json;
          p_event_at: string;
          p_organization_id: string;
          p_plan_code: string;
          p_price_id?: string | null;
          p_scheduled_change_action?: string | null;
          p_scheduled_change_effective_at?: string | null;
          p_status: string;
          p_subscription_id: string;
        };
        Returns: undefined;
      };
      org_effective_plan: { Args: { _org: string }; Returns: string };
      org_room_limit: { Args: { _org: string }; Returns: number };
      org_storage_bytes: { Args: { _org: string }; Returns: number };
      org_writable: { Args: { _org: string }; Returns: boolean };
      remove_member: { Args: { _user: string }; Returns: undefined };
      revoke_invite: { Args: { _id: string }; Returns: undefined };
      set_member_role: { Args: { _role: string; _user: string }; Returns: undefined };
      try_uuid: { Args: { _v: string }; Returns: string };
      user_company_id: { Args: { _user_id: string }; Returns: string };
    };
    Enums: {
      app_role: "superadmin" | "client";
      approval_status: "pending" | "approved" | "rejected" | "posted";
      integration_event_type:
        | "connected"
        | "reconnected"
        | "disconnected"
        | "expired"
        | "error"
        | "synced"
        | "auth_config_created"
        | "auth_config_reset";
      platform: "instagram" | "tiktok" | "facebook" | "twitter" | "linkedin";
      post_type: "post" | "reel" | "story" | "carousel";
      publishing_job_kind: "immediate" | "scheduled";
      publishing_job_status:
        | "ready"
        | "scheduled"
        | "processing"
        | "published"
        | "failed"
        | "cancelled"
        | "requires_attention";
      social_account_status:
        "connected" | "attention_required" | "expired" | "disconnected" | "error";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["superadmin", "client"],
      approval_status: ["pending", "approved", "rejected", "posted"],
      integration_event_type: [
        "connected",
        "reconnected",
        "disconnected",
        "expired",
        "error",
        "synced",
        "auth_config_created",
        "auth_config_reset",
      ],
      platform: ["instagram", "tiktok", "facebook", "twitter", "linkedin"],
      post_type: ["post", "reel", "story", "carousel"],
      publishing_job_kind: ["immediate", "scheduled"],
      publishing_job_status: [
        "ready",
        "scheduled",
        "processing",
        "published",
        "failed",
        "cancelled",
        "requires_attention",
      ],
      social_account_status: [
        "connected",
        "attention_required",
        "expired",
        "disconnected",
        "error",
      ],
    },
  },
} as const;
