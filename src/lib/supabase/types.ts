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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      bring_items: {
        Row: {
          assigned_participant_id: string | null
          category: string
          created_at: string
          created_by: string | null
          id: string
          is_done: boolean
          name: string
          plan_id: string
          quantity: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_participant_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          name: string
          plan_id: string
          quantity?: string | null
        }
        Update: {
          assigned_participant_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_done?: boolean
          name?: string
          plan_id?: string
          quantity?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bring_items_assigned_participant_id_fkey"
            columns: ["assigned_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bring_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bring_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      capsule_messages: {
        Row: {
          body: string
          participant_id: string
          plan_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          participant_id: string
          plan_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          participant_id?: string
          plan_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsule_messages_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      car_ride_passengers: {
        Row: {
          created_at: string
          participant_id: string
          plan_id: string
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          participant_id: string
          plan_id: string
          ride_id: string
        }
        Update: {
          created_at?: string
          participant_id?: string
          plan_id?: string
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "car_ride_passengers_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_ride_passengers_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_ride_passengers_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "car_rides"
            referencedColumns: ["id"]
          },
        ]
      }
      car_rides: {
        Row: {
          created_at: string
          departure_at: string | null
          driver_participant_id: string
          from_text: string | null
          id: string
          plan_id: string
          seats: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          departure_at?: string | null
          driver_participant_id: string
          from_text?: string | null
          id?: string
          plan_id: string
          seats: number
        }
        Update: {
          created_at?: string
          departure_at?: string | null
          driver_participant_id?: string
          from_text?: string | null
          id?: string
          plan_id?: string
          seats?: number
        }
        Relationships: [
          {
            foreignKeyName: "car_rides_driver_participant_id_fkey"
            columns: ["driver_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "car_rides_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          created_at: string
          hidden: boolean
          id: string
          linked_user_id: string | null
          name: string
          owner_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hidden?: boolean
          id?: string
          linked_user_id?: string | null
          name: string
          owner_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          hidden?: boolean
          id?: string
          linked_user_id?: string | null
          name?: string
          owner_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_linked_user_id_fkey"
            columns: ["linked_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      craving_invites: {
        Row: {
          craving_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          craving_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          craving_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "craving_invites_craving_id_fkey"
            columns: ["craving_id"]
            isOneToOne: false
            referencedRelation: "cravings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "craving_invites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      craving_joins: {
        Row: {
          craving_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          craving_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          craving_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "craving_joins_craving_id_fkey"
            columns: ["craving_id"]
            isOneToOne: false
            referencedRelation: "cravings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "craving_joins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cravings: {
        Row: {
          cancelled_at: string | null
          created_at: string
          created_by: string
          crew_id: string | null
          emoji: string | null
          expires_at: string
          id: string
          place_hint: string | null
          plan_id: string | null
          starts_at: string
          what: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          created_by: string
          crew_id?: string | null
          emoji?: string | null
          expires_at: string
          id?: string
          place_hint?: string | null
          plan_id?: string | null
          starts_at: string
          what: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          crew_id?: string | null
          emoji?: string | null
          expires_at?: string
          id?: string
          place_hint?: string | null
          plan_id?: string | null
          starts_at?: string
          what?: string
        }
        Relationships: [
          {
            foreignKeyName: "cravings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cravings_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cravings_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_guests: {
        Row: {
          added_by: string | null
          contact_id: string | null
          created_at: string
          crew_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          contact_id?: string | null
          created_at?: string
          crew_id: string
          id?: string
          name: string
        }
        Update: {
          added_by?: string | null
          contact_id?: string | null
          created_at?: string
          crew_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_guests_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_guests_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_guests_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      crew_members: {
        Row: {
          created_at: string
          crew_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          crew_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          crew_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_members_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crews: {
        Row: {
          created_at: string
          created_by: string | null
          emoji: string | null
          id: string
          invite_token: string
          name: string
          planton_award: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          emoji?: string | null
          id?: string
          invite_token?: string
          name: string
          planton_award?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          emoji?: string | null
          id?: string
          invite_token?: string
          name?: string
          planton_award?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "crews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_splits: {
        Row: {
          amount_cents: number
          expense_id: string
          participant_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          expense_id: string
          participant_id: string
        }
        Update: {
          amount_cents?: number
          expense_id?: string
          participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_splits_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_splits_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          currency: string
          description: string
          id: string
          paid_by_participant_id: string
          plan_id: string
          split_mode: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          currency?: string
          description: string
          id?: string
          paid_by_participant_id: string
          plan_id: string
          split_mode: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string
          id?: string
          paid_by_participant_id?: string
          plan_id?: string
          split_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_paid_by_participant_id_fkey"
            columns: ["paid_by_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      family_points_ledger: {
        Row: {
          created_at: string
          delta: number
          id: string
          partner_user_id: string | null
          plan_id: string | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          id?: string
          partner_user_id?: string | null
          plan_id?: string | null
          reason: string
          user_id?: string
        }
        Update: {
          created_at?: string
          delta?: number
          id?: string
          partner_user_id?: string | null
          plan_id?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_points_ledger_partner_user_id_fkey"
            columns: ["partner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_points_ledger_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_points_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_pot_payments: {
        Row: {
          paid_at: string
          participant_id: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          paid_at?: string
          participant_id: string
          plan_id: string
        }
        Update: {
          paid_at?: string
          participant_id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_pot_payments_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_pots: {
        Row: {
          collector_participant_id: string | null
          gift: string | null
          honoree_participant_id: string | null
          per_person_cents: number | null
          plan_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collector_participant_id?: string | null
          gift?: string | null
          honoree_participant_id?: string | null
          per_person_cents?: number | null
          plan_id: string
          updated_at?: string
        }
        Update: {
          collector_participant_id?: string | null
          gift?: string | null
          honoree_participant_id?: string | null
          per_person_cents?: number | null
          plan_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_pots_collector_participant_id_fkey"
            columns: ["collector_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_pots_honoree_participant_id_fkey"
            columns: ["honoree_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_pots_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: true
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_prefs: {
        Row: {
          after_plan: boolean
          changes: boolean
          drops: boolean
          invites: boolean
          reminder_when: string
          reminders: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          after_plan?: boolean
          changes?: boolean
          drops?: boolean
          invites?: boolean
          reminder_when?: string
          reminders?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          after_plan?: boolean
          changes?: boolean
          drops?: boolean
          invites?: boolean
          reminder_when?: string
          reminders?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      person_goals: {
        Row: {
          created_at: string
          every_days: number
          owner_id: string
          person_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          every_days: number
          owner_id: string
          person_id: string
        }
        Update: {
          created_at?: string
          every_days?: number
          owner_id?: string
          person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_goals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "person_goals_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          payload: NonNullable<Json>
          plan_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          plan_id: string
          type: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          plan_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_events_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_key_info: {
        Row: {
          created_at: string
          created_by: string | null
          icon: string
          id: string
          is_link: boolean
          label: string
          plan_id: string
          sort_order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          is_link?: boolean
          label: string
          plan_id: string
          sort_order?: number
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          is_link?: boolean
          label?: string
          plan_id?: string
          sort_order?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_key_info_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_key_info_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_modules: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          enabled: boolean
          module_key: string
          plan_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          module_key: string
          plan_id: string
          sort_order?: number
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          module_key?: string
          plan_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "plan_modules_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_participants: {
        Row: {
          contact_id: string | null
          created_at: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          invite_token: string
          is_substitute: boolean
          plan_id: string
          responded_at: string | null
          role: string
          rsvp: string
          rsvp_note: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact_id?: string | null
          created_at?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          invite_token?: string
          is_substitute?: boolean
          plan_id: string
          responded_at?: string | null
          role?: string
          rsvp?: string
          rsvp_note?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          invite_token?: string
          is_substitute?: boolean
          plan_id?: string
          responded_at?: string | null
          role?: string
          rsvp?: string
          rsvp_note?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_participants_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_participants_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          plan_id: string
          storage_path: string
          taken_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          plan_id: string
          storage_path: string
          taken_at?: string | null
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          plan_id?: string
          storage_path?: string
          taken_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_photos_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_places: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          id: string
          is_official: boolean
          kind: string
          lat: number | null
          lng: number | null
          maps_url: string | null
          name: string
          notes: string | null
          plan_id: string
          sort_order: number
          visit_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_official?: boolean
          kind?: string
          lat?: number | null
          lng?: number | null
          maps_url?: string | null
          name: string
          notes?: string | null
          plan_id: string
          sort_order?: number
          visit_at?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_official?: boolean
          kind?: string
          lat?: number | null
          lng?: number | null
          maps_url?: string | null
          name?: string
          notes?: string | null
          plan_id?: string
          sort_order?: number
          visit_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_places_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_places_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_quotes: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          plan_id: string
          quote: string
          said_by: string | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          plan_id: string
          quote: string
          said_by?: string | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          plan_id?: string
          quote?: string
          said_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_quotes_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_quotes_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_reviews: {
        Row: {
          created_at: string
          note: string | null
          plan_id: string
          rating: number
          tags: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          plan_id: string
          rating: number
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          plan_id?: string
          rating?: number
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_reviews_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_rounds: {
        Row: {
          created_at: string
          id: string
          paid_by: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          paid_by: string
          plan_id: string
        }
        Update: {
          created_at?: string
          id?: string
          paid_by?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_rounds_paid_by_fkey"
            columns: ["paid_by"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_rounds_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          all_day: boolean
          cover_photo_path: string | null
          created_at: string
          created_by: string | null
          crew_id: string | null
          description: string | null
          emoji: string | null
          ends_at: string | null
          id: string
          max_participants: number | null
          place_changed_at: string | null
          share_token: string
          starts_at: string | null
          status: string
          template_key: string
          title: string
          updated_at: string
          whatsapp_group_url: string | null
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          cover_photo_path?: string | null
          created_at?: string
          created_by?: string | null
          crew_id?: string | null
          description?: string | null
          emoji?: string | null
          ends_at?: string | null
          id?: string
          max_participants?: number | null
          place_changed_at?: string | null
          share_token?: string
          starts_at?: string | null
          status?: string
          template_key?: string
          title: string
          updated_at?: string
          whatsapp_group_url?: string | null
        }
        Update: {
          all_day?: boolean
          cover_photo_path?: string | null
          created_at?: string
          created_by?: string | null
          crew_id?: string | null
          description?: string | null
          emoji?: string | null
          ends_at?: string | null
          id?: string
          max_participants?: number | null
          place_changed_at?: string | null
          share_token?: string
          starts_at?: string | null
          status?: string
          template_key?: string
          title?: string
          updated_at?: string
          whatsapp_group_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plans_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
        ]
      }
      playlist_songs: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          plan_id: string
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          plan_id: string
          title: string
          url?: string | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          plan_id?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playlist_songs_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_songs_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_options: {
        Row: {
          all_day: boolean
          ends_at: string | null
          id: string
          label: string | null
          place_id: string | null
          poll_id: string
          sort_order: number
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          ends_at?: string | null
          id?: string
          label?: string | null
          place_id?: string | null
          poll_id: string
          sort_order?: number
          starts_at?: string | null
        }
        Update: {
          all_day?: boolean
          ends_at?: string | null
          id?: string
          label?: string | null
          place_id?: string | null
          poll_id?: string
          sort_order?: number
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "plan_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          answer: string
          option_id: string
          participant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          option_id: string
          participant_id: string
          updated_at?: string
        }
        Update: {
          answer?: string
          option_id?: string
          participant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          is_closed: boolean
          kind: string
          multi_choice: boolean
          plan_id: string
          question: string
          winner_option_id: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_closed?: boolean
          kind: string
          multi_choice?: boolean
          plan_id: string
          question: string
          winner_option_id?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_closed?: boolean
          kind?: string
          multi_choice?: boolean
          plan_id?: string
          question?: string
          winner_option_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "polls_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "polls_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "polls_winner_fk"
            columns: ["winner_option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
        ]
      }
      porra_guesses: {
        Row: {
          created_at: string
          guess: string
          participant_id: string
          porra_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guess: string
          participant_id: string
          porra_id: string
        }
        Update: {
          created_at?: string
          guess?: string
          participant_id?: string
          porra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "porra_guesses_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "porra_guesses_porra_id_fkey"
            columns: ["porra_id"]
            isOneToOne: false
            referencedRelation: "porras"
            referencedColumns: ["id"]
          },
        ]
      }
      porras: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          plan_id: string
          question: string
          result: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          plan_id: string
          question: string
          result?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          plan_id?: string
          question?: string
          result?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "porras_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "porras_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          is_anonymous: boolean
          onboarded_at: string | null
          phone: string | null
          updated_at: string
          wa_test_mode: boolean
          wa_test_phones: string[]
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          is_anonymous?: boolean
          onboarded_at?: string | null
          phone?: string | null
          updated_at?: string
          wa_test_mode?: boolean
          wa_test_phones?: string[]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_anonymous?: boolean
          onboarded_at?: string | null
          phone?: string | null
          updated_at?: string
          wa_test_mode?: boolean
          wa_test_phones?: string[]
        }
        Relationships: []
      }
      push_reminders_sent: {
        Row: {
          kind: string
          plan_id: string
          sent_at: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          plan_id: string
          sent_at?: string
          starts_at: string
        }
        Update: {
          kind?: string
          plan_id?: string
          sent_at?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_reminders_sent_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      raffles: {
        Row: {
          candidate_ids: string[]
          created_at: string
          created_by: string | null
          id: string
          kind: string
          plan_id: string
          seed: string
          team_count: number | null
          teams: Json | null
          title: string
          winner_participant_id: string | null
        }
        ComputedFields: never
        Insert: {
          candidate_ids: string[]
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          plan_id: string
          seed: string
          team_count?: number | null
          teams?: Json | null
          title: string
          winner_participant_id?: string | null
        }
        Update: {
          candidate_ids?: string[]
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          plan_id?: string
          seed?: string
          team_count?: number | null
          teams?: Json | null
          title?: string
          winner_participant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "raffles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "raffles_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "raffles_winner_participant_id_fkey"
            columns: ["winner_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_santa: {
        Row: {
          budget_cents: number | null
          created_at: string
          drawn_at: string | null
          plan_id: string
          reveal_at: string | null
        }
        ComputedFields: never
        Insert: {
          budget_cents?: number | null
          created_at?: string
          drawn_at?: string | null
          plan_id: string
          reveal_at?: string | null
        }
        Update: {
          budget_cents?: number | null
          created_at?: string
          drawn_at?: string | null
          plan_id?: string
          reveal_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "secret_santa_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: true
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_santa_assignments: {
        Row: {
          giver_participant_id: string
          giver_user_id: string
          plan_id: string
          receiver_participant_id: string
        }
        ComputedFields: never
        Insert: {
          giver_participant_id: string
          giver_user_id: string
          plan_id: string
          receiver_participant_id: string
        }
        Update: {
          giver_participant_id?: string
          giver_user_id?: string
          plan_id?: string
          receiver_participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secret_santa_assignments_giver_participant_id_fkey"
            columns: ["giver_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "secret_santa_assignments_receiver_participant_id_fkey"
            columns: ["receiver_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_santa_exclusions: {
        Row: {
          a_participant_id: string
          b_participant_id: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          a_participant_id: string
          b_participant_id: string
          plan_id: string
        }
        Update: {
          a_participant_id?: string
          b_participant_id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "secret_santa_exclusions_a_participant_id_fkey"
            columns: ["a_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "secret_santa_exclusions_b_participant_id_fkey"
            columns: ["b_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_santa_wishes: {
        Row: {
          participant_id: string
          plan_id: string
          updated_at: string
          user_id: string
          wishlist: string
        }
        ComputedFields: never
        Insert: {
          participant_id: string
          plan_id: string
          updated_at?: string
          user_id: string
          wishlist: string
        }
        Update: {
          participant_id?: string
          plan_id?: string
          updated_at?: string
          user_id?: string
          wishlist?: string
        }
        Relationships: [
          {
            foreignKeyName: "secret_santa_wishes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      settlements: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          from_participant_id: string
          id: string
          plan_id: string
          to_participant_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          from_participant_id: string
          id?: string
          plan_id: string
          to_participant_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          from_participant_id?: string
          id?: string
          plan_id?: string
          to_participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_from_participant_id_fkey"
            columns: ["from_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_to_participant_id_fkey"
            columns: ["to_participant_id"]
            isOneToOne: false
            referencedRelation: "plan_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      time_capsules: {
        Row: {
          open_at: string
          plan_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          open_at: string
          plan_id: string
          updated_at?: string
        }
        Update: {
          open_at?: string
          plan_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_capsules_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: true
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlists: {
        Row: {
          body: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _add_participants: {
        Args: {
          p_actor: string
          p_guests: Json
          p_member_ids: string[]
          p_plan_id: string
        }
        Returns: number
      }
      _after_spot_freed: {
        Args: { p_actor: string; p_plan_id: string }
        Returns: undefined
      }
      _assert_module: {
        Args: { p_key: string; p_plan_id: string }
        Returns: undefined
      }
      _assert_plan_not_cancelled: {
        Args: { p_plan_id: string }
        Returns: undefined
      }
      _assert_plan_open: { Args: { p_plan_id: string }; Returns: undefined }
      _fill_spots: { Args: { p_plan_id: string }; Returns: number }
      _is_gift_honoree: { Args: { p_plan_id: string }; Returns: boolean }
      _knows_person: { Args: { p_user_id: string }; Returns: boolean }
      _match_contact: {
        Args: { p_name: string; p_owner: string; p_phone: string }
        Returns: string
      }
      _module_actor: {
        Args: { p_key: string; p_plan_id: string }
        Returns: string
      }
      _my_participant_id: { Args: { p_plan_id: string }; Returns: string }
      _push_notify: { Args: { p_body: Json }; Returns: undefined }
      _push_secret_ok: { Args: { p_secret: string }; Returns: boolean }
      _refresh_plan_status: { Args: { p_plan_id: string }; Returns: undefined }
      _require_account: { Args: Record<PropertyKey, never>; Returns: string }
      _secret_santa_pool: { Args: { p_plan_id: string }; Returns: string[] }
      _set_official_place: {
        Args: { p_actor: string; p_place_id: string }
        Returns: undefined
      }
      add_bring_items: {
        Args: { p_items: Json; p_plan_id: string }
        Returns: number
      }
      add_car_ride: {
        Args: {
          p_departure_at?: string
          p_driver_participant_id?: string
          p_from?: string
          p_plan_id: string
          p_seats: number
        }
        Returns: string
      }
      add_crew_people: {
        Args: {
          p_contact_ids: string[]
          p_crew_id: string
          p_user_ids?: string[]
        }
        Returns: number
      }
      add_expense: {
        Args: {
          p_amount_cents: number
          p_description: string
          p_paid_by: string
          p_plan_id: string
          p_split_mode: string
          p_splits: Json
        }
        Returns: string
      }
      add_key_info: {
        Args: {
          p_icon?: string
          p_is_link?: boolean
          p_label: string
          p_plan_id: string
          p_value: string
        }
        Returns: string
      }
      add_module: {
        Args: { p_module_key: string; p_plan_id: string }
        Returns: undefined
      }
      add_participants: {
        Args: { p_guests?: Json; p_member_ids?: string[]; p_plan_id: string }
        Returns: number
      }
      add_place: {
        Args: {
          p_address?: string
          p_kind?: string
          p_lat?: number
          p_lng?: number
          p_make_official?: boolean
          p_maps_url?: string
          p_name: string
          p_notes?: string
          p_plan_id: string
        }
        Returns: string
      }
      add_plan_photos: {
        Args: { p_paths: string[]; p_plan_id: string }
        Returns: number
      }
      add_quote: {
        Args: { p_plan_id: string; p_quote: string; p_said_by: string }
        Returns: undefined
      }
      add_settlement: {
        Args: {
          p_amount_cents: number
          p_from: string
          p_plan_id: string
          p_to: string
        }
        Returns: undefined
      }
      add_song: {
        Args: { p_plan_id: string; p_title: string; p_url: string }
        Returns: undefined
      }
      advance_plan_statuses: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      can_see_craving: { Args: { p_craving_id: string }; Returns: boolean }
      claim_invite: {
        Args: { p_name?: string; p_participant_id?: string; p_token: string }
        Returns: string
      }
      close_poll: {
        Args: { p_option_id?: string; p_poll_id: string }
        Returns: undefined
      }
      close_porra: {
        Args: { p_porra_id: string; p_result: string }
        Returns: undefined
      }
      create_craving: {
        Args: {
          p_crew_id: string
          p_emoji: string
          p_starts_at: string
          p_user_ids?: string[]
          p_what: string
          p_where: string
        }
        Returns: string
      }
      create_crew: {
        Args: { p_emoji: string; p_name: string }
        Returns: string
      }
      create_plan: {
        Args: {
          p_all_day?: boolean
          p_emoji?: string
          p_guests?: Json
          p_member_ids?: string[]
          p_starts_at?: string
          p_template_key?: string
          p_title: string
        }
        Returns: string
      }
      create_poll: {
        Args: {
          p_kind: string
          p_options: Json
          p_plan_id: string
          p_question: string
        }
        Returns: string
      }
      create_porra: {
        Args: { p_plan_id: string; p_question: string }
        Returns: string
      }
      delete_bring_item: { Args: { p_item_id: string }; Returns: undefined }
      delete_car_ride: { Args: { p_ride_id: string }; Returns: undefined }
      delete_contact: {
        Args: { p_id?: string; p_user_id?: string }
        Returns: undefined
      }
      delete_expense: { Args: { p_expense_id: string }; Returns: undefined }
      delete_key_info: { Args: { p_id: string }; Returns: undefined }
      delete_place: { Args: { p_place_id: string }; Returns: undefined }
      delete_plan: { Args: { p_plan_id: string }; Returns: undefined }
      delete_plan_photo: { Args: { p_photo_id: string }; Returns: string }
      delete_poll: { Args: { p_poll_id: string }; Returns: undefined }
      delete_porra: { Args: { p_porra_id: string }; Returns: undefined }
      delete_push_subscription: {
        Args: { p_endpoint: string }
        Returns: undefined
      }
      delete_quote: { Args: { p_quote_id: string }; Returns: undefined }
      delete_settlement: {
        Args: { p_settlement_id: string }
        Returns: undefined
      }
      draw_raffle: {
        Args: {
          p_candidates: string[]
          p_kind: string
          p_plan_id: string
          p_team_count?: number
          p_title: string
        }
        Returns: string
      }
      draw_secret_santa: { Args: { p_plan_id: string }; Returns: undefined }
      edit_memory: {
        Args: {
          p_attended: string[]
          p_new_guests?: Json
          p_new_members?: string[]
          p_place_address: string
          p_place_name: string
          p_plan_id: string
          p_title: string
        }
        Returns: undefined
      }
      finish_plan: { Args: { p_plan_id: string }; Returns: undefined }
      get_capsule: { Args: { p_plan_id: string }; Returns: Json }
      get_contact_plans: { Args: { p_contact_id: string }; Returns: Json }
      get_crew_invite: {
        Args: { p_token: string }
        Returns: {
          crew_id: string
          emoji: string
          is_member: boolean
          member_count: number
          members: string[]
          name: string
        }[]
      }
      get_crew_invite_token: { Args: { p_crew_id: string }; Returns: string }
      get_invite: { Args: { p_token: string }; Returns: Json }
      get_invite_links: { Args: { p_plan_id: string }; Returns: Json }
      get_my_crew_guests: {
        Args: Record<PropertyKey, never>
        Returns: {
          added_by_me: boolean
          crew_id: string
          id: string
          name: string
          phone: string
        }[]
      }
      get_my_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          is_anonymous: boolean
          onboarded_at: string | null
          phone: string | null
          updated_at: string
          wa_test_mode: boolean
          wa_test_phones: string[]
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_my_secret_santa: {
        Args: { p_plan_id: string }
        Returns: {
          receiver_name: string
          receiver_participant_id: string
          wishlist: string
        }[]
      }
      get_past_guests: { Args: { p_limit?: number }; Returns: Json }
      get_porras: { Args: { p_plan_id: string }; Returns: Json }
      get_wa_test: { Args: Record<PropertyKey, never>; Returns: Json }
      gift_pot_hidden_for_me: { Args: { p_plan_id: string }; Returns: boolean }
      is_crew_admin: { Args: { p_crew_id: string }; Returns: boolean }
      is_crew_member: { Args: { p_crew_id: string }; Returns: boolean }
      is_plan_member: { Args: { p_plan_id: string }; Returns: boolean }
      is_plan_organizer: { Args: { p_plan_id: string }; Returns: boolean }
      join_car_ride: {
        Args: { p_participant_id?: string; p_ride_id: string }
        Returns: undefined
      }
      join_craving: { Args: { p_craving_id: string }; Returns: string }
      join_crew: { Args: { p_token: string }; Returns: string }
      leave_car_ride: {
        Args: { p_participant_id?: string; p_ride_id: string }
        Returns: undefined
      }
      leave_craving: { Args: { p_craving_id: string }; Returns: undefined }
      log_round: {
        Args: { p_participant_id: string; p_plan_id: string }
        Returns: undefined
      }
      merge_contacts: {
        Args: { p_from: string; p_into?: string; p_into_user?: string }
        Returns: string
      }
      move_stop: {
        Args: { p_direction: number; p_place_id: string }
        Returns: undefined
      }
      open_craving: { Args: { p_craving_id: string }; Returns: boolean }
      option_plan_id: { Args: { p_option_id: string }; Returns: string }
      plan_end_at: {
        Args: { p_all_day: boolean; p_ends_at: string; p_starts_at: string }
        Returns: string
      }
      poll_plan_id: { Args: { p_poll_id: string }; Returns: string }
      push_dispatch_context: {
        Args: { p_plan_id: string; p_secret: string }
        Returns: Json
      }
      push_due_reminders: { Args: Record<PropertyKey, never>; Returns: number }
      push_forget_endpoints: {
        Args: { p_endpoints: string[]; p_secret: string }
        Returns: undefined
      }
      push_users_context: {
        Args: { p_secret: string; p_user_ids: string[] }
        Returns: Json
      }
      raffle_order: {
        Args: { p_ids: string[]; p_seed: string }
        Returns: string[]
      }
      random_token: { Args: Record<PropertyKey, never>; Returns: string }
      remove_crew_guest: { Args: { p_guest_id: string }; Returns: undefined }
      remove_crew_member: {
        Args: { p_crew_id: string; p_user_id: string }
        Returns: undefined
      }
      remove_module: {
        Args: { p_module_key: string; p_plan_id: string }
        Returns: undefined
      }
      remove_participant: {
        Args: { p_participant_id: string }
        Returns: undefined
      }
      remove_song: { Args: { p_song_id: string }; Returns: undefined }
      respond_to_plan: {
        Args: { p_note?: string; p_plan_id: string; p_rsvp: string }
        Returns: string
      }
      save_capsule_message: {
        Args: { p_body: string; p_plan_id: string }
        Returns: undefined
      }
      save_contact: {
        Args: {
          p_id: string
          p_linked_user_id?: string
          p_name: string
          p_phone: string
        }
        Returns: string
      }
      save_my_wishlist: {
        Args: { p_plan_id: string; p_wishlist: string }
        Returns: undefined
      }
      save_plan_review: {
        Args: {
          p_note: string
          p_plan_id: string
          p_rating: number
          p_tags: string[]
        }
        Returns: undefined
      }
      save_porra_guess: {
        Args: { p_guess: string; p_porra_id: string }
        Returns: undefined
      }
      save_push_subscription: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      save_wishlist: { Args: { p_body: string }; Returns: undefined }
      set_bring_item_done: {
        Args: { p_done: boolean; p_item_id: string }
        Returns: undefined
      }
      set_capsule_open_at: {
        Args: { p_open_at: string; p_plan_id: string }
        Returns: undefined
      }
      set_crew_planton: {
        Args: { p_crew_id: string; p_enabled: boolean }
        Returns: undefined
      }
      set_gift_pot: {
        Args: {
          p_collector_participant_id: string
          p_gift: string
          p_honoree_participant_id: string
          p_per_person_cents: number
          p_plan_id: string
        }
        Returns: undefined
      }
      set_gift_pot_paid: {
        Args: { p_paid: boolean; p_participant_id: string; p_plan_id: string }
        Returns: undefined
      }
      set_notification_prefs: {
        Args: {
          p_after_plan?: boolean
          p_changes: boolean
          p_drops: boolean
          p_invites: boolean
          p_reminder_when?: string
          p_reminders: boolean
        }
        Returns: undefined
      }
      set_official_place: { Args: { p_place_id: string }; Returns: undefined }
      set_person_goal: {
        Args: { p_every_days: number; p_person_id: string }
        Returns: undefined
      }
      set_plan_cancelled: {
        Args: { p_cancelled: boolean; p_plan_id: string }
        Returns: undefined
      }
      set_plan_capacity: {
        Args: { p_max: number; p_plan_id: string }
        Returns: undefined
      }
      set_plan_crew: {
        Args: { p_crew_id: string; p_plan_id: string }
        Returns: undefined
      }
      set_secret_santa: {
        Args: { p_budget_cents: number; p_plan_id: string; p_reveal_at: string }
        Returns: undefined
      }
      set_secret_santa_exclusions: {
        Args: { p_pairs: Json; p_plan_id: string }
        Returns: undefined
      }
      set_stop_time: {
        Args: { p_place_id: string; p_visit_at: string }
        Returns: undefined
      }
      set_wa_test: {
        Args: { p_on: boolean; p_phones: string[] }
        Returns: undefined
      }
      set_whatsapp_group: {
        Args: { p_plan_id: string; p_url: string }
        Returns: undefined
      }
      shares_plan_with: { Args: { p_user_id: string }; Returns: boolean }
      take_bring_item: {
        Args: { p_item_id: string; p_take: boolean }
        Returns: undefined
      }
      undo_round: { Args: { p_plan_id: string }; Returns: undefined }
      undo_secret_santa: { Args: { p_plan_id: string }; Returns: undefined }
      update_crew: {
        Args: { p_crew_id: string; p_emoji: string; p_name: string }
        Returns: undefined
      }
      update_plan: {
        Args: {
          p_all_day?: boolean
          p_plan_id: string
          p_starts_at?: string
          p_title: string
        }
        Returns: undefined
      }
      vote_poll: {
        Args: { p_answer: string; p_option_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
