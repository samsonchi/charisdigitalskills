import { NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const TUTOR_TABLE = process.env.SUPABASE_TUTOR_TABLE || 'tutor_applications';
const TUTOR_BUCKET = process.env.SUPABASE_TUTOR_BUCKET || 'tutor-cvs';
const ENROLLMENT_TABLE = process.env.SUPABASE_ENROLLMENT_TABLE || 'enrollment_submissions';
const RECEIPT_BUCKET = process.env.SUPABASE_RECEIPT_BUCKET || 'enrollment-receipts';
const SIWES_TABLE = process.env.SUPABASE_SIWES_TABLE || 'siwes_applications';
const SIWES_BUCKET = process.env.SUPABASE_SIWES_BUCKET || 'siwes-receipts';

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function GET(request) {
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
      { error: 'Supabase environment variables are missing.' },
      { status: 500 }
    );
  }

  if (type === 'cv') {
    const { data, error } = await supabase
      .from(TUTOR_TABLE)
      .select('cv_path, cv_name')
      .eq('id', id)
      .single();

    if (error || !data?.cv_path) {
      return NextResponse.json({ error: 'CV not found for this application.' }, { status: 404 });
    }

    const signed = await supabase.storage.from(TUTOR_BUCKET).createSignedUrl(data.cv_path, 3600);

    if (signed.error) {
      return NextResponse.json({ error: `Could not generate download link: ${signed.error.message}` }, { status: 500 });
    }

    return NextResponse.json({
      url: signed.data.signedUrl,
      filename: data.cv_name || 'cv.pdf',
    });
  }

  if (type === 'receipt') {
    const { data, error } = await supabase
      .from(ENROLLMENT_TABLE)
      .select('receipt_path, receipt_url, receipt_name')
      .eq('id', id)
      .single();

    if (error) {
      return NextResponse.json({ error: 'Receipt not found for this registration.' }, { status: 404 });
    }

    if (data?.receipt_url) {
      return NextResponse.json({
        url: data.receipt_url,
        filename: data.receipt_name || 'receipt.pdf',
      });
    }

    if (!data?.receipt_path) {
      return NextResponse.json({ error: 'Receipt not found for this registration.' }, { status: 404 });
    }

    const signed = await supabase.storage.from(RECEIPT_BUCKET).createSignedUrl(data.receipt_path, 3600);

    if (signed.error) {
      return NextResponse.json(
        { error: `Could not generate download link: ${signed.error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: signed.data.signedUrl,
      filename: data.receipt_name || 'receipt.pdf',
    });
  }

  if (type === 'siwes-receipt') {
    const { data, error } = await supabase
      .from(SIWES_TABLE)
      .select('receipt_path, receipt_name')
      .eq('id', id)
      .single();

    if (error || !data?.receipt_path) {
      return NextResponse.json({ error: 'Receipt not found for this SIWES application.' }, { status: 404 });
    }

    const signed = await supabase.storage.from(SIWES_BUCKET).createSignedUrl(data.receipt_path, 3600);

    if (signed.error) {
      return NextResponse.json(
        { error: `Could not generate download link: ${signed.error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: signed.data.signedUrl,
      filename: data.receipt_name || 'siwes-receipt.pdf',
    });
  }

  return NextResponse.json({ error: 'Invalid file type. Use cv, receipt, or siwes-receipt.' }, { status: 400 });
}
