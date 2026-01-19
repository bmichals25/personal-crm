import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/follow-ups - List follow-ups with filters
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const status = searchParams.get('status');
  const contact_id = searchParams.get('contact_id');

  let query = supabase
    .from('follow_ups')
    .select('*, contacts(name)')
    .order('due_date', { ascending: true });

  if (status) {
    query = query.eq('status', status);
  }

  if (contact_id) {
    query = query.eq('contact_id', contact_id);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Auto-mark overdue items
  const today = new Date().toISOString().split('T')[0];
  const updatedData = data?.map((item) => {
    if (item.status === 'todo' && item.due_date && item.due_date < today) {
      return { ...item, status: 'overdue' };
    }
    return item;
  });

  return NextResponse.json(updatedData);
}

// POST /api/follow-ups - Create a new follow-up
export async function POST(request: NextRequest) {
  const body = await request.json();

  const { contact_id, task, due_date, priority } = body;

  if (!contact_id || !task) {
    return NextResponse.json(
      { error: 'contact_id and task are required' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('follow_ups')
    .insert({
      contact_id,
      user_id: 'default-user',
      task,
      due_date,
      priority: priority || 'medium',
      status: 'todo',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
