#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// Define tools
const tools: Tool[] = [
  {
    name: 'crm_list_contacts',
    description: 'List all contacts in the CRM, optionally filtered by relationship strength or search query',
    inputSchema: {
      type: 'object',
      properties: {
        relationship_strength: {
          type: 'string',
          enum: ['new', 'warm', 'close', 'dormant'],
          description: 'Filter by relationship strength',
        },
        search: {
          type: 'string',
          description: 'Search contacts by name, company, or role',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of contacts to return (default: 50)',
        },
      },
    },
  },
  {
    name: 'crm_get_contact',
    description: 'Get detailed information about a specific contact including their interactions and follow-ups',
    inputSchema: {
      type: 'object',
      properties: {
        contact_id: {
          type: 'string',
          description: 'The UUID of the contact',
        },
      },
      required: ['contact_id'],
    },
  },
  {
    name: 'crm_add_contact',
    description: 'Add a new contact to the CRM',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Full name of the contact',
        },
        company: {
          type: 'string',
          description: 'Company name',
        },
        role: {
          type: 'string',
          description: 'Job title or role',
        },
        email: {
          type: 'string',
          description: 'Email address',
        },
        phone: {
          type: 'string',
          description: 'Phone number',
        },
        notes: {
          type: 'string',
          description: 'Notes about the contact',
        },
        relationship_strength: {
          type: 'string',
          enum: ['new', 'warm', 'close', 'dormant'],
          description: 'Relationship strength (default: new)',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags for categorizing the contact',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'crm_update_contact',
    description: 'Update an existing contact in the CRM',
    inputSchema: {
      type: 'object',
      properties: {
        contact_id: {
          type: 'string',
          description: 'The UUID of the contact to update',
        },
        name: { type: 'string' },
        company: { type: 'string' },
        role: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        notes: { type: 'string' },
        relationship_strength: {
          type: 'string',
          enum: ['new', 'warm', 'close', 'dormant'],
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['contact_id'],
    },
  },
  {
    name: 'crm_log_interaction',
    description: 'Log a new interaction with a contact (meeting, call, email, message, or event)',
    inputSchema: {
      type: 'object',
      properties: {
        contact_id: {
          type: 'string',
          description: 'The UUID of the contact',
        },
        type: {
          type: 'string',
          enum: ['meeting', 'call', 'email', 'message', 'event'],
          description: 'Type of interaction',
        },
        notes: {
          type: 'string',
          description: 'Notes about the interaction',
        },
        sentiment: {
          type: 'string',
          enum: ['positive', 'neutral', 'negative'],
          description: 'Sentiment of the interaction (default: neutral)',
        },
        interaction_date: {
          type: 'string',
          description: 'Date of interaction in ISO format (default: now)',
        },
      },
      required: ['contact_id', 'type'],
    },
  },
  {
    name: 'crm_create_follow_up',
    description: 'Create a follow-up task for a contact',
    inputSchema: {
      type: 'object',
      properties: {
        contact_id: {
          type: 'string',
          description: 'The UUID of the contact (optional)',
        },
        task: {
          type: 'string',
          description: 'Description of the follow-up task',
        },
        due_date: {
          type: 'string',
          description: 'Due date in ISO format',
        },
        priority: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Priority level (default: medium)',
        },
      },
      required: ['task'],
    },
  },
  {
    name: 'crm_list_follow_ups',
    description: 'List follow-up tasks, optionally filtered by status or contact',
    inputSchema: {
      type: 'object',
      properties: {
        contact_id: {
          type: 'string',
          description: 'Filter by contact UUID',
        },
        status: {
          type: 'string',
          enum: ['todo', 'done', 'overdue'],
          description: 'Filter by status',
        },
        priority: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Filter by priority',
        },
      },
    },
  },
  {
    name: 'crm_complete_follow_up',
    description: 'Mark a follow-up task as completed',
    inputSchema: {
      type: 'object',
      properties: {
        follow_up_id: {
          type: 'string',
          description: 'The UUID of the follow-up to complete',
        },
      },
      required: ['follow_up_id'],
    },
  },
];

// Tool handlers
async function handleListContacts(args: {
  relationship_strength?: string;
  search?: string;
  limit?: number;
}) {
  let query = supabase
    .from('contacts')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(args.limit || 50);

  if (args.relationship_strength) {
    query = query.eq('relationship_strength', args.relationship_strength);
  }

  if (args.search) {
    query = query.or(
      `name.ilike.%${args.search}%,company.ilike.%${args.search}%,role.ilike.%${args.search}%`
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function handleGetContact(args: { contact_id: string }) {
  const [contactRes, interactionsRes, followUpsRes] = await Promise.all([
    supabase.from('contacts').select('*').eq('id', args.contact_id).single(),
    supabase
      .from('interactions')
      .select('*')
      .eq('contact_id', args.contact_id)
      .order('interaction_date', { ascending: false })
      .limit(10),
    supabase
      .from('follow_ups')
      .select('*')
      .eq('contact_id', args.contact_id)
      .order('due_date', { ascending: true }),
  ]);

  if (contactRes.error) throw new Error(contactRes.error.message);

  return {
    contact: contactRes.data,
    recent_interactions: interactionsRes.data || [],
    follow_ups: followUpsRes.data || [],
  };
}

async function handleAddContact(args: {
  name: string;
  company?: string;
  role?: string;
  email?: string;
  phone?: string;
  notes?: string;
  relationship_strength?: string;
  tags?: string[];
}) {
  const { data, error } = await supabase
    .from('contacts')
    .insert({
      name: args.name,
      company: args.company || null,
      role: args.role || null,
      email: args.email || null,
      phone: args.phone || null,
      notes: args.notes || null,
      relationship_strength: args.relationship_strength || 'new',
      tags: args.tags || [],
      user_id: 'default', // In production, get from auth
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function handleUpdateContact(args: {
  contact_id: string;
  name?: string;
  company?: string;
  role?: string;
  email?: string;
  phone?: string;
  notes?: string;
  relationship_strength?: string;
  tags?: string[];
}) {
  const { contact_id, ...updateData } = args;
  const cleanData = Object.fromEntries(
    Object.entries(updateData).filter(([, v]) => v !== undefined)
  );

  const { data, error } = await supabase
    .from('contacts')
    .update(cleanData)
    .eq('id', contact_id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function handleLogInteraction(args: {
  contact_id: string;
  type: string;
  notes?: string;
  sentiment?: string;
  interaction_date?: string;
}) {
  const { data, error } = await supabase
    .from('interactions')
    .insert({
      contact_id: args.contact_id,
      type: args.type,
      notes: args.notes || null,
      sentiment: args.sentiment || 'neutral',
      interaction_date: args.interaction_date || new Date().toISOString(),
      user_id: 'default',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Update contact's last_interaction_date
  await supabase
    .from('contacts')
    .update({ last_interaction_date: new Date().toISOString() })
    .eq('id', args.contact_id);

  return data;
}

async function handleCreateFollowUp(args: {
  contact_id?: string;
  task: string;
  due_date?: string;
  priority?: string;
}) {
  const { data, error } = await supabase
    .from('follow_ups')
    .insert({
      contact_id: args.contact_id || null,
      task: args.task,
      due_date: args.due_date || null,
      priority: args.priority || 'medium',
      status: 'todo',
      user_id: 'default',
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function handleListFollowUps(args: {
  contact_id?: string;
  status?: string;
  priority?: string;
}) {
  let query = supabase.from('follow_ups').select('*').order('due_date', { ascending: true });

  if (args.contact_id) {
    query = query.eq('contact_id', args.contact_id);
  }

  if (args.status === 'overdue') {
    query = query.eq('status', 'todo').lt('due_date', new Date().toISOString());
  } else if (args.status) {
    query = query.eq('status', args.status);
  }

  if (args.priority) {
    query = query.eq('priority', args.priority);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function handleCompleteFollowUp(args: { follow_up_id: string }) {
  const { data, error } = await supabase
    .from('follow_ups')
    .update({
      status: 'done',
      completed_at: new Date().toISOString(),
    })
    .eq('id', args.follow_up_id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// Create server
const server = new Server(
  {
    name: 'personal-crm-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle call tool request
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result;

    switch (name) {
      case 'crm_list_contacts':
        result = await handleListContacts(args as Parameters<typeof handleListContacts>[0]);
        break;
      case 'crm_get_contact':
        result = await handleGetContact(args as Parameters<typeof handleGetContact>[0]);
        break;
      case 'crm_add_contact':
        result = await handleAddContact(args as Parameters<typeof handleAddContact>[0]);
        break;
      case 'crm_update_contact':
        result = await handleUpdateContact(args as Parameters<typeof handleUpdateContact>[0]);
        break;
      case 'crm_log_interaction':
        result = await handleLogInteraction(args as Parameters<typeof handleLogInteraction>[0]);
        break;
      case 'crm_create_follow_up':
        result = await handleCreateFollowUp(args as Parameters<typeof handleCreateFollowUp>[0]);
        break;
      case 'crm_list_follow_ups':
        result = await handleListFollowUps(args as Parameters<typeof handleListFollowUps>[0]);
        break;
      case 'crm_complete_follow_up':
        result = await handleCompleteFollowUp(args as Parameters<typeof handleCompleteFollowUp>[0]);
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Personal CRM MCP Server running on stdio');
}

main().catch(console.error);
