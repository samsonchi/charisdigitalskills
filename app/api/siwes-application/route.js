import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const REQUIRED_FIELDS = [
  'fullName',
  'email',
  'phone',
  'schoolName',
  'department',
  'level',
  'desiredCourseArea',
  'program',
  'trainingMode',
  'preferredSchedule',
  'paymentOption',
];
const TABLE_NAME = process.env.SUPABASE_SIWES_TABLE || 'siwes_applications';
const BUCKET_NAME = process.env.SUPABASE_SIWES_BUCKET || 'siwes-receipts';

function trimText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error: 'Supabase environment variables are missing. Set SUPABASE_URL and a Supabase key.',
      },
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

  const receiptFile = formData.get('receipt');
  if (!receiptFile || typeof receiptFile !== 'object' || !receiptFile.name) {
    return NextResponse.json({ error: 'Payment receipt is required.' }, { status: 400 });
  }

  const safeName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const receiptPath = `siwes/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${safeName}`;
  const buffer = Buffer.from(await receiptFile.arrayBuffer());

  const uploadResult = await supabase.storage.from(BUCKET_NAME).upload(receiptPath, buffer, {
    contentType: receiptFile.type || 'application/octet-stream',
    upsert: false,
  });

  if (uploadResult.error) {
    return NextResponse.json({ error: `Receipt upload failed: ${uploadResult.error.message}` }, { status: 500 });
  }

  const record = {
    full_name: trimText(rawData.fullName),
    email: trimText(rawData.email),
    phone: trimText(rawData.phone),
    school_name: trimText(rawData.schoolName),
    department: trimText(rawData.department),
    level: trimText(rawData.level),
    matric_number: trimText(rawData.matricNumber) || null,
    program: trimText(rawData.program),
    desired_course_area: trimText(rawData.desiredCourseArea),
    training_mode: trimText(rawData.trainingMode),
    preferred_schedule: trimText(rawData.preferredSchedule),
    payment_option: trimText(rawData.paymentOption),
    payment_reference: trimText(rawData.paymentReference) || null,
    message: trimText(rawData.message) || null,
    receipt_name: receiptFile.name,
    receipt_type: receiptFile.type || null,
    receipt_size: receiptFile.size || null,
    receipt_path: receiptPath,
    status: 'new',
  };

  const result = await supabase.from(TABLE_NAME).insert(record).select('id').single();

  if (result.error) {
    return NextResponse.json(
      { error: `Could not save SIWES application: ${result.error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.data.id,
      message: 'SIWES application submitted successfully.',
    },
    { status: 201 }
  );
}
