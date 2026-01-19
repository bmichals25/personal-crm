import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { CreateContactInput } from '@/types/database';
import { parseContactDescription } from '@/lib/nlp';

// GET /api/contacts - List contacts with optional filters
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const search = searchParams.get('search');
  const tags = searchParams.get('tags')?.split(',').filter(Boolean);
  const strength = searchParams.get('strength');

  let query = supabase
    .from('contacts')
    .select('*')
    .order('updated_at', { ascending: false });

  if (search) {
    query = query.or(`name.ilike.%${search}%,company.ilike.%${search}%,context_notes.ilike.%${search}%`);
  }

  if (tags && tags.length > 0) {
    query = query.contains('tags', tags);
  }

  if (strength) {
    query = query.eq('relationship_strength', strength);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/contacts - Create a new contact
export async function POST(request: NextRequest) {
  const body = await request.json();

  let contactData: CreateContactInput;

  // Check if this is a natural language description
  if (body.description && typeof body.description === 'string') {
    contactData = parseContactDescription(body.description);
  } else {
    contactData = body;
  }

  // Validate required field
  if (!contactData.name) {
    return NextResponse.json(
      { error: 'Name is required' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('contacts')
    .insert({
      ...contactData,
      user_id: 'default-user', // TODO: Replace with actual auth
      tags: contactData.tags || [],
      relationship_strength: contactData.relationship_strength || 'new',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
