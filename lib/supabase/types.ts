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
      customers: {
        Row: {
          created_at: string | null
          default_due_days: number
          default_invoice_template: string
          fakturoid_subject_id: number | null
          ico: string
          id: string
          last_synced_at: string | null
          name: string
          notes: string | null
        }
        Insert: {
          created_at?: string | null
          default_due_days?: number
          default_invoice_template?: string
          fakturoid_subject_id?: number | null
          ico: string
          id?: string
          last_synced_at?: string | null
          name: string
          notes?: string | null
        }
        Update: {
          created_at?: string | null
          default_due_days?: number
          default_invoice_template?: string
          fakturoid_subject_id?: number | null
          ico?: string
          id?: string
          last_synced_at?: string | null
          name?: string
          notes?: string | null
        }
        Relationships: []
      }
      imports: {
        Row: {
          created_at: string | null
          created_by: string | null
          extracted_data: Json | null
          extraction_error: string | null
          file_hash: string
          id: string
          kind: string
          original_filename: string
          status: string
          storage_path: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          extracted_data?: Json | null
          extraction_error?: string | null
          file_hash: string
          id?: string
          kind: string
          original_filename: string
          status?: string
          storage_path: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          extracted_data?: Json | null
          extraction_error?: string | null
          file_hash?: string
          id?: string
          kind?: string
          original_filename?: string
          status?: string
          storage_path?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          created_at: string | null
          customer_id: string | null
          due_date: string
          fakturoid_invoice_id: number
          fakturoid_number: string
          id: string
          import_id: string | null
          issue_date: string
          kind: string
          payload_sent: Json
          pdf_storage_path: string | null
          prefix: string | null
          status: string
          taxable_supply_date: string
          total_with_vat: number
          total_without_vat: number
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          due_date: string
          fakturoid_invoice_id: number
          fakturoid_number: string
          id?: string
          import_id?: string | null
          issue_date: string
          kind: string
          payload_sent: Json
          pdf_storage_path?: string | null
          prefix?: string | null
          status?: string
          taxable_supply_date: string
          total_with_vat: number
          total_without_vat: number
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          due_date?: string
          fakturoid_invoice_id?: number
          fakturoid_number?: string
          id?: string
          import_id?: string | null
          issue_date?: string
          kind?: string
          payload_sent?: Json
          pdf_storage_path?: string | null
          prefix?: string | null
          status?: string
          taxable_supply_date?: string
          total_with_vat?: number
          total_without_vat?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          default_invoice_text: string | null
          fakturoid_account_slug: string | null
          fakturoid_api_token: string | null
          id: string
          openai_api_key: string | null
          ost_email_recipients: string[] | null
          pra_email_recipients: string[] | null
          updated_at: string | null
        }
        Insert: {
          default_invoice_text?: string | null
          fakturoid_account_slug?: string | null
          fakturoid_api_token?: string | null
          id?: string
          openai_api_key?: string | null
          ost_email_recipients?: string[] | null
          pra_email_recipients?: string[] | null
          updated_at?: string | null
        }
        Update: {
          default_invoice_text?: string | null
          fakturoid_account_slug?: string | null
          fakturoid_api_token?: string | null
          id?: string
          openai_api_key?: string | null
          ost_email_recipients?: string[] | null
          pra_email_recipients?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
