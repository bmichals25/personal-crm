import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { extractFollowUps } from '@/lib/nlp';

// POST /api/interactions - Log a new interaction
export async function POST(request: NextRequest) {
  const body = await request.json();

  const { contact_id, interaction_date, type, summary } = body;

  if (!contact_id || !type) {
    return NextResponse.json(
      { error: 'contact_id and type are required' },
      { status: 400 }
    );
  }

  // Extract follow-up commitments from summary
  const follow_up_commitments = summary ? extractFollowUps(summary) : [];

  // Create interaction
  const { data: interaction, error: interactionError } = await supabase
    .from('interactions')
    .insert({
      contact_id,
      user_id: 'default-user', // TODO: Replace with actual auth
      interaction_date: interaction_date || new Date().toISOString(),
      type,
      summary,
      follow_up_commitments,
    })
    .select()
    .single();

  if (interactionError) {
    return NextResponse.json({ error: interactionError.message }, { status: 500 });
  }

  // Update contact's last_interaction_date
  await supabase
    .from('contacts')
    .update({
      last_interaction_date: interaction.interaction_date,
      updated_at: new Date().toISOString(),
    })
    .eq('id', contact_id);

  // Auto-create follow-up tasks from extracted commitments
  if (follow_up_commitments.length > 0) {
    const followUpInserts = follow_up_commitments.map((task) => ({
      contact_id,
      interaction_id: interaction.id,
      user_id: 'default-user',
      task,
      priority: 'medium' as const,
      status: 'todo' as const,
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Default 1 week
    }));

    await supabase.from('follow_ups').insert(followUpInserts);
  }

  return NextResponse.json(interaction, { status: 201 });
}

// GET /api/interactions - List interactions (optionally by contact)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const contact_id = searchParams.get('contact_id');

  let query = supabase
    .from('interactions')
    .select('*, contacts(name)')
    .order('interaction_date', { ascending: false })
    .limit(50);

  if (contact_id) {
    query = query.eq('contact_id', contact_id);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
