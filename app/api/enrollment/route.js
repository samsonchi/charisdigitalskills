import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import path from 'path';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const REQUIRED_FIELDS = ['fullName', 'email', 'phone', 'course', 'mode'];
const BUCKET_NAME = process.env.SUPABASE_RECEIPT_BUCKET || 'enrollment-receipts';
const TABLE_NAME = process.env.SUPABASE_ENROLLMENT_TABLE || 'enrollment_submissions';

function toTrimmedString(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim();
}

export async function POST(request) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error: 'Supabase environment variables are missing. Set SUPABASE_URL and SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY.',
      },
      { status: 500 }
    );
  }

  const formData = await request.formData();
  const data = Object.fromEntries(formData.entries());

  for (const field of REQUIRED_FIELDS) {
    if (!toTrimmedString(data[field])) {
      return NextResponse.json({ error: `${field} is required.` }, { status: 400 });
    }
  }

  const receiptFile = formData.get('receipt');
  let receiptName = null;
  let receiptType = null;
  let receiptSize = null;
  let receiptPath = null;
  let receiptUrl = null;

  if (receiptFile && typeof receiptFile === 'object' && receiptFile.name) {
    receiptName = receiptFile.name;
    receiptType = receiptFile.type || null;
    receiptSize = receiptFile.size || null;

    const safeReceiptName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uploadPath = `submissions/${new Date().toISOString().slice(0, 10)}/${randomUUID()}-${safeReceiptName}`;
    const receiptBuffer = Buffer.from(await receiptFile.arrayBuffer());

    const uploadResult = await supabase.storage.from(BUCKET_NAME).upload(uploadPath, receiptBuffer, {
      contentType: receiptFile.type || 'application/octet-stream',
      upsert: false,
    });

    if (uploadResult.error) {
      return NextResponse.json(
        {
          error: `Receipt upload failed: ${uploadResult.error.message}`,
        },
        { status: 500 }
      );
    }

    receiptPath = uploadPath;
    const publicUrl = supabase.storage.from(BUCKET_NAME).getPublicUrl(uploadPath);
    receiptUrl = publicUrl?.data?.publicUrl || null;
  }

  const submission = {
    full_name: toTrimmedString(data.fullName),
    email: toTrimmedString(data.email),
    phone: toTrimmedString(data.phone),
    whatsapp: toTrimmedString(data.whatsapp) || null,
    dob: toTrimmedString(data.dob) || null,
    gender: toTrimmedString(data.gender) || null,
    address: toTrimmedString(data.address) || null,
    course: toTrimmedString(data.course),
    mode: toTrimmedString(data.mode),
    session: toTrimmedString(data.session) || null,
    referral: toTrimmedString(data.referral) || null,
    message: toTrimmedString(data.message) || null,
    payment_plan: toTrimmedString(data.paymentPlan) || null,
    receipt_name: receiptName,
    receipt_type: receiptType,
    receipt_size: receiptSize,
    receipt_path: receiptPath,
    receipt_url: receiptUrl,
    status: 'new',
  };

  const result = await supabase.from(TABLE_NAME).insert(submission).select('id').single();

  if (result.error) {
    return NextResponse.json(
      {
        error: `Could not save enrollment: ${result.error.message}`,
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.data.id,
      message: 'Enrollment submitted successfully.',
    },
    { status: 201 }
  );
}