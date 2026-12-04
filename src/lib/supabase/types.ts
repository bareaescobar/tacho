/**
 * Tipos de la base de datos.
 * Se regeneran con: pnpm db:types  (supabase gen types typescript --local)
 * En H0 todavía no hay tablas: el esquema público está vacío.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: { [_ in never]: never };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
