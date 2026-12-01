/**
 * ClassHub Database Types Definition
 * Compatible with Supabase (PostgreSQL 16) and Phase 2A Architecture Schema
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ClassRole = 'STUDENT' | 'CONTROLLER' | 'ADMIN';
export type SubjectCategory = 'SCIENTIFICA' | 'UMANISTICA' | 'LINGUISTICA' | 'ARTISTICA_MOTORIA' | 'ALTRO';
export type EventType = 'VERIFICA' | 'INTERROGAZIONE' | 'EVENTO' | 'PERSONALE';
export type InterrogationStatus = 'OPEN' | 'FULL' | 'CLOSED';
export type NoticePriority = 'NORMAL' | 'HIGH';
export type MaterialFileType = 'PDF' | 'PNG' | 'DOC' | 'LINK' | 'SLIDES';
export type SurveyStatus = 'OPEN' | 'CLOSED';
export type RepresentationCategory = 'PROPOSTA' | 'DOMANDA_PROF' | 'ASSEMBLEA' | 'OBIETTIVO' | 'ATTIVITA';
export type RepresentationStatus = 'IN_ATTESA' | 'IN_CORSO' | 'DISCUSSO' | 'APPROVATO' | 'RESPINTO';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string; // references auth.users(id)
          first_name: string;
          last_name: string;
          email: string;
          avatar_id: string;
          active_class_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          first_name: string;
          last_name: string;
          email: string;
          avatar_id?: string;
          active_class_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
          avatar_id?: string;
          active_class_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          id: string;
          name: string;
          code: string;
          school_name: string;
          academic_year: string;
          created_by: string;
          allow_self_join: boolean;
          lock_volunteers_on_deadline: boolean;
          controller_can_create_notices: boolean;
          admin_email: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          school_name?: string;
          academic_year?: string;
          created_by: string;
          allow_self_join?: boolean;
          lock_volunteers_on_deadline?: boolean;
          controller_can_create_notices?: boolean;
          admin_email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          school_name?: string;
          academic_year?: string;
          created_by?: string;
          allow_self_join?: boolean;
          lock_volunteers_on_deadline?: boolean;
          controller_can_create_notices?: boolean;
          admin_email?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      class_members: {
        Row: {
          id: string;
          class_id: string;
          user_id: string;
          role: ClassRole;
          joined_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          user_id: string;
          role?: ClassRole;
          joined_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          user_id?: string;
          role?: ClassRole;
          joined_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          class_id: string;
          name: string;
          category: SubjectCategory;
          color: string;
          default_teacher: string | null;
          default_room: string | null;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          name: string;
          category?: SubjectCategory;
          color?: string;
          default_teacher?: string | null;
          default_room?: string | null;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          name?: string;
          category?: SubjectCategory;
          color?: string;
          default_teacher?: string | null;
          default_room?: string | null;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      timetable_slots: {
        Row: {
          id: string;
          class_id: string;
          day_of_week: number;
          hour: number;
          time_range: string;
          subject_id: string | null;
          subject_name: string;
          teacher: string | null;
          room: string | null;
        };
        Insert: {
          id?: string;
          class_id: string;
          day_of_week: number;
          hour: number;
          time_range: string;
          subject_id?: string | null;
          subject_name: string;
          teacher?: string | null;
          room?: string | null;
        };
        Update: {
          id?: string;
          class_id?: string;
          day_of_week?: number;
          hour?: number;
          time_range?: string;
          subject_id?: string | null;
          subject_name?: string;
          teacher?: string | null;
          room?: string | null;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          class_id: string | null;
          author_id: string;
          title: string;
          subject_id: string | null;
          subject_name: string | null;
          type: EventType;
          event_date: string;
          start_time: string;
          end_time: string | null;
          description: string | null;
          teacher: string | null;
          is_personal: boolean;
          interrogation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id?: string | null;
          author_id: string;
          title: string;
          subject_id?: string | null;
          subject_name?: string | null;
          type: EventType;
          event_date: string;
          start_time: string;
          end_time?: string | null;
          description?: string | null;
          teacher?: string | null;
          is_personal?: boolean;
          interrogation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string | null;
          author_id?: string;
          title?: string;
          subject_id?: string | null;
          subject_name?: string | null;
          type?: EventType;
          event_date?: string;
          start_time?: string;
          end_time?: string | null;
          description?: string | null;
          teacher?: string | null;
          is_personal?: boolean;
          interrogation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      interrogations: {
        Row: {
          id: string;
          class_id: string;
          created_by: string;
          title: string;
          subject_id: string | null;
          subject_name: string;
          interrogation_date: string;
          start_time: string;
          end_time: string | null;
          max_volunteers: number;
          deadline: string | null;
          status: InterrogationStatus;
          teacher: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          created_by: string;
          title: string;
          subject_id?: string | null;
          subject_name: string;
          interrogation_date: string;
          start_time: string;
          end_time?: string | null;
          max_volunteers: number;
          deadline?: string | null;
          status?: InterrogationStatus;
          teacher?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          created_by?: string;
          title?: string;
          subject_id?: string | null;
          subject_name?: string;
          interrogation_date?: string;
          start_time?: string;
          end_time?: string | null;
          max_volunteers?: number;
          deadline?: string | null;
          status?: InterrogationStatus;
          teacher?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      interrogation_volunteers: {
        Row: {
          id: string;
          interrogation_id: string;
          user_id: string;
          status?: string | null;
          notes?: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          interrogation_id: string;
          user_id: string;
          status?: string | null;
          notes?: string | null;
          joined_at?: string;
        };
        Update: {
          id?: string;
          interrogation_id?: string;
          user_id?: string;
          status?: string | null;
          notes?: string | null;
          joined_at?: string;
        };
        Relationships: [];
      };
      notices: {
        Row: {
          id: string;
          class_id: string;
          author_id: string;
          title: string;
          content: string;
          notice_date: string;
          priority: NoticePriority;
          linked_event_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          author_id: string;
          title: string;
          content: string;
          notice_date?: string;
          priority?: NoticePriority;
          linked_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          author_id?: string;
          title?: string;
          content?: string;
          notice_date?: string;
          priority?: NoticePriority;
          linked_event_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      materials: {
        Row: {
          id: string;
          class_id: string;
          uploaded_by: string;
          subject_id: string | null;
          subject_name: string;
          title: string;
          description: string | null;
          url: string | null;
          storage_path: string | null;
          file_name: string | null;
          file_size: number | null;
          file_type: MaterialFileType;
          material_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          uploaded_by: string;
          subject_id?: string | null;
          subject_name: string;
          title: string;
          description?: string | null;
          url?: string | null;
          storage_path?: string | null;
          file_name?: string | null;
          file_size?: number | null;
          file_type?: MaterialFileType;
          material_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          uploaded_by?: string;
          subject_id?: string | null;
          subject_name?: string;
          title?: string;
          description?: string | null;
          url?: string | null;
          storage_path?: string | null;
          file_name?: string | null;
          file_size?: number | null;
          file_type?: MaterialFileType;
          material_date?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      surveys: {
        Row: {
          id: string;
          class_id: string;
          author_id: string;
          title: string;
          question: string;
          status: SurveyStatus;
          deadline: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          author_id: string;
          title: string;
          question: string;
          status?: SurveyStatus;
          deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          author_id?: string;
          title?: string;
          question?: string;
          status?: SurveyStatus;
          deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      survey_options: {
        Row: {
          id: string;
          survey_id: string;
          text: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          survey_id: string;
          text: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          survey_id?: string;
          text?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      survey_votes: {
        Row: {
          id: string;
          survey_id: string;
          option_id: string;
          user_id: string;
          voted_at: string;
        };
        Insert: {
          id?: string;
          survey_id: string;
          option_id: string;
          user_id: string;
          voted_at?: string;
        };
        Update: {
          id?: string;
          survey_id?: string;
          option_id?: string;
          user_id?: string;
          voted_at?: string;
        };
        Relationships: [];
      };
      representation_items: {
        Row: {
          id: string;
          class_id: string;
          author_id: string;
          category: RepresentationCategory;
          title: string;
          description: string;
          status: RepresentationStatus;
          item_date: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          author_id: string;
          category: RepresentationCategory;
          title: string;
          description: string;
          status?: RepresentationStatus;
          item_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          class_id?: string;
          author_id?: string;
          category?: RepresentationCategory;
          title?: string;
          description?: string;
          status?: RepresentationStatus;
          item_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          class_id: string;
          subscription: Json;
          preferences?: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          class_id: string;
          subscription: Json;
          preferences?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          class_id?: string;
          subscription?: Json;
          preferences?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_profiles: {
        Row: {
          user_id: string;
          birth_date: string | null;
          birth_place: string | null;
          phone: string | null;
          residence_city: string | null;
          apple_calendar_enabled: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          birth_date?: string | null;
          birth_place?: string | null;
          phone?: string | null;
          residence_city?: string | null;
          apple_calendar_enabled?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          birth_date?: string | null;
          birth_place?: string | null;
          phone?: string | null;
          residence_city?: string | null;
          apple_calendar_enabled?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_family_contacts: {
        Row: {
          id: string;
          student_id: string;
          first_name: string;
          last_name: string;
          relation_type: 'GENITORE' | 'TUTORE' | 'ALTRO';
          relation_label: string | null;
          phone: string;
          email: string;
          is_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          first_name: string;
          last_name?: string;
          relation_type?: 'GENITORE' | 'TUTORE' | 'ALTRO';
          relation_label?: string | null;
          phone?: string;
          email?: string;
          is_primary?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          first_name?: string;
          last_name?: string;
          relation_type?: 'GENITORE' | 'TUTORE' | 'ALTRO';
          relation_label?: string | null;
          phone?: string;
          email?: string;
          is_primary?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_sensitive_info: {
        Row: {
          user_id: string;
          allergies: string | null;
          medical_notes: string | null;
          important_notes: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          allergies?: string | null;
          medical_notes?: string | null;
          important_notes?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          allergies?: string | null;
          medical_notes?: string | null;
          important_notes?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_class: {
        Args: {
          p_name: string;
          p_school_name?: string;
          p_academic_year?: string;
          p_allow_self_join?: boolean;
        };
        Returns: {
          id: string;
          code: string;
          name: string;
        };
      };
      join_class_by_code: {
        Args: {
          p_code: string;
        };
        Returns: {
          success: boolean;
          message: string;
          class_id: string;
          name: string;
          role: string;
        };
      };
      set_active_class: {
        Args: {
          p_class_id: string;
        };
        Returns: void;
      };
      toggle_volunteer_reservation: {
        Args: {
          p_interrogation_id: string;
        };
        Returns: Json;
      };
      is_class_member: {
        Args: {
          p_class_id: string;
          p_user_id?: string;
        };
        Returns: boolean;
      };
      get_class_role: {
        Args: {
          p_class_id: string;
          p_user_id?: string;
        };
        Returns: ClassRole;
      };
      is_admin_of_student: {
        Args: {
          p_student_id: string;
          p_viewer_id?: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      class_role: ClassRole;
      subject_category: SubjectCategory;
      event_type: EventType;
      interrogation_status: InterrogationStatus;
      notice_priority: NoticePriority;
      material_file_type: MaterialFileType;
      survey_status: SurveyStatus;
      representation_category: RepresentationCategory;
      representation_status: RepresentationStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
