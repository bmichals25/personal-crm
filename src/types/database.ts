export type RelationshipStrength = 'new' | 'warm' | 'close' | 'dormant';
export type InteractionType = 'meeting' | 'call' | 'email' | 'message' | 'event';
export type FollowUpStatus = 'todo' | 'done' | 'overdue';
export type FollowUpPriority = 'high' | 'medium' | 'low';

export interface Contact {
  id: string;
  user_id: string;
  name: string;
  company: string | null;
  role: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  twitter_handle: string | null;
  how_we_met: string | null;
  met_date: string | null;
  introduced_by: string | null;
  notes: string | null;
  context_notes: string | null;
  tags: string[];
  relationship_strength: RelationshipStrength;
  last_interaction_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Interaction {
  id: string;
  contact_id: string;
  user_id: string;
  interaction_date: string;
  type: InteractionType;
  notes: string | null;
  summary: string | null;
  sentiment: string | null;
  follow_up_commitments: string[];
  created_at: string;
}

export interface FollowUp {
  id: string;
  contact_id: string;
  interaction_id: string | null;
  user_id: string;
  task: string;
  due_date: string | null;
  priority: FollowUpPriority;
  status: FollowUpStatus;
  completed_at: string | null;
  created_at: string;
}

export interface ContactWithRelations extends Contact {
  interactions?: Interaction[];
  follow_ups?: FollowUp[];
}

export interface CreateContactInput {
  name: string;
  company?: string;
  role?: string;
  email?: string;
  phone?: string;
  linkedin_url?: string;
  twitter_handle?: string;
  how_we_met?: string;
  met_date?: string;
  introduced_by?: string;
  context_notes?: string;
  tags?: string[];
  relationship_strength?: RelationshipStrength;
}

export interface CreateInteractionInput {
  contact_id: string;
  interaction_date: string;
  type: InteractionType;
  summary?: string;
  follow_up_commitments?: string[];
}

export interface CreateFollowUpInput {
  contact_id: string;
  interaction_id?: string;
  task: string;
  due_date?: string;
  priority?: FollowUpPriority;
}

export interface Database {
  public: {
    Tables: {
      contacts: {
        Row: Contact;
        Insert: Omit<Contact, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Contact, 'id' | 'created_at' | 'updated_at'>>;
      };
      interactions: {
        Row: Interaction;
        Insert: Omit<Interaction, 'id' | 'created_at'>;
        Update: Partial<Omit<Interaction, 'id' | 'created_at'>>;
      };
      follow_ups: {
        Row: FollowUp;
        Insert: Omit<FollowUp, 'id' | 'created_at'>;
        Update: Partial<Omit<FollowUp, 'id' | 'created_at'>>;
      };
    };
  };
}
