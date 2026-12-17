import { NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const TUTOR_TABLE = process.env.SUPABASE_TUTOR_TABLE || 'tutor_applications';
const ENROLLMENT_TABLE = process.env.SUPABASE_ENROLLMENT_TABLE || 'enrollment_submissions';
const SIWES_TABLE = process.env.SUPABASE_SIWES_TABLE || 'siwes_applications';

export async function GET(request) {
  const expectedPassword = process.env.ADMIN_PASSWORD || 'password123';
  const providedPassword = request.headers.get('x-admin-password') || '';

  if (providedPassword !== expectedPassword) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error: 'Supabase environment variables are missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      },
      { status: 500 }
    );
  }

  const [tutorsResult, studentsResult, siwesResult] = await Promise.all([
    supabase.from(TUTOR_TABLE).select('*').order('created_at', { ascending: false }),
    supabase.from(ENROLLMENT_TABLE).select('*').order('created_at', { ascending: false }),
    supabase.from(SIWES_TABLE).select('*').order('created_at', { ascending: false }),
  ]);

  const tutorsError = tutorsResult.error;
  const studentsError = studentsResult.error;
  const siwesError = siwesResult.error;

  if (tutorsError || studentsError || siwesError) {
    return NextResponse.json(
      {
        error: 'Failed to load admin data.',
        tutorsError: tutorsError ? tutorsError.message : null,
        studentsError: studentsError ? studentsError.message : null,
        siwesError: siwesError ? siwesError.message : null,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    tutors: tutorsResult.data || [],
    students: studentsResult.data || [],
    siwes: siwesResult.data || [],
  });
}

export async function DELETE(request) {
  const expectedPassword = process.env.ADMIN_PASSWORD || 'password123';
  const providedPassword = request.headers.get('x-admin-password') || '';

  if (providedPassword !== expectedPassword) {
    return unauthorized();
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const id = searchParams.get('id');

  if (!type || !id) {
    return NextResponse.json({ error: 'type and id are required.' }, { status: 400 });
  }

  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase environment variables are missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 500 }
    );
  }

  const tables = {
    tutor: TUTOR_TABLE,
    student: ENROLLMENT_TABLE,
    siwes: SIWES_TABLE,
  };

  const tableName = tables[type];

  if (!tableName) {
    return NextResponse.json({ error: 'Invalid type. Use tutor, student, or siwes.' }, { status: 400 });
  }

  const { error, data } = await supabase.from(tableName).delete().eq('id', id).select('id');

  if (error) {
    return NextResponse.json({ error: `Delete failed: ${error.message}` }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, deleted: data[0].id, type });
}
