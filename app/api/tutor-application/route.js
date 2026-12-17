import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const REQUIRED_FIELDS = ['fullName', 'email', 'phone', 'qualification', 'experience', 'bio'];
const TABLE_NAME = process.env.SUPABASE_TUTOR_TABLE || 'tutor_applications';
const BUCKET_NAME = process.env.SUPABASE_TUTOR_BUCKET || 'tutor-cvs';

function trimText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase environment variables are missing. Set SUPABASE_URL and a Supabase key.' },
      { status: 500 }
    );
  }

  const formData = await request.formData();
  const rawData = Object.fromEntries(formData.entries());

  for (const field of REQUIRED_FIELDS) {
    if (!trimText(rawData[field])) {
      return NextResponse.json({ error: `${field} is required.` }, { status: 400 });
    }
  }

  const cvFile = formData.get('cv');
  if (!cvFile || typeof cvFile !== 'object' || !cvFile.name) {
    return NextResponse.json({ error: 'CV upload is required.' }, { status: 400 });
  }

  const safeName = cvFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const cvPath = `applications/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${safeName}`;
  const buffer = Buffer.from(await cvFile.arrayBuffer());

  const uploadResult = await supabase.storage.from(BUCKET_NAME).upload(cvPath, buffer, {
    contentType: cvFile.type || 'application/octet-stream',
    upsert: false,
  });

  if (uploadResult.error) {
    return NextResponse.json({ error: `CV upload failed: ${uploadResult.error.message}` }, { status: 500 });
  }

  const record = {
    role: trimText(rawData.role) || null,
    full_name: trimText(rawData.fullName),
    email: trimText(rawData.email),
    phone: trimText(rawData.phone),
    city_location: trimText(rawData.location) || null,
    qualification: trimText(rawData.qualification),
    experience: trimText(rawData.experience),
    teaching_experience: trimText(rawData.teachingExp) || null,
    skills: trimText(rawData.skills) || null,
    certifications: trimText(rawData.certs) || null,
    portfolio_url: trimText(rawData.portfolio) || null,
    preferred_mode: trimText(rawData.mode) || null,
    bio: trimText(rawData.bio),
    salary_expectation: trimText(rawData.salary) || null,
    cv_name: cvFile.name,
    cv_type: cvFile.type || null,
    cv_size: cvFile.size || null,
    cv_path: cvPath,
    status: 'new',
  };

  const result = await supabase.from(TABLE_NAME).insert(record).select('id').single();

  if (result.error) {
    return NextResponse.json({ error: `Could not save tutor application: ${result.error.message}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: result.data.id, message: 'Tutor application submitted successfully.' }, { status: 201 });
}
