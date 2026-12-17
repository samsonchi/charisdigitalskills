import { NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase.js';

export const runtime = 'nodejs';

const TUTOR_TABLE = process.env.SUPABASE_TUTOR_TABLE || 'tutor_applications';
const ENROLLMENT_TABLE = process.env.SUPABASE_ENROLLMENT_TABLE || 'enrollment_submissions';
const SIWES_TABLE = process.env.SUPABASE_SIWES_TABLE || 'siwes_applications';

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnName(index) {
  let value = index + 1;
  let name = '';

  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }

  return name;
}

function buildWorksheet(name, rows) {
  const header = rows.length ? Object.keys(rows[0]) : [];
  const allRows = [header, ...rows.map((row) => header.map((key) => row[key]))];

  const tableRows = allRows
    .map((row, rowIndex) => {
      const cells = row
        .map((cell, cellIndex) => {
          const isHeader = rowIndex === 0;
          const safeValue = escapeXml(cell);
          const style = isHeader ? ' ss:StyleID="header"' : '';
          return `<Cell${style}><Data ss:Type="String">${safeValue}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  return `
    <Worksheet ss:Name="${escapeXml(name)}">
      <Table>
        ${tableRows}
      </Table>
    </Worksheet>
  `;
}

export async function GET(request) {
  const expectedPassword = process.env.ADMIN_PASSWORD || 'password123';
  const providedPassword = request.headers.get('x-admin-password') || '';

  if (providedPassword !== expectedPassword) {
    return unauthorized();
  }

  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase environment variables are missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 500 }
    );
  }

  const [tutorsResult, studentsResult, siwesResult] = await Promise.all([
    supabase.from(TUTOR_TABLE).select('*').order('created_at', { ascending: false }),
    supabase.from(ENROLLMENT_TABLE).select('*').order('created_at', { ascending: false }),
    supabase.from(SIWES_TABLE).select('*').order('created_at', { ascending: false }),
  ]);

  const error = tutorsResult.error || studentsResult.error || siwesResult.error;
  if (error) {
    return NextResponse.json({ error: `Export failed: ${error.message}` }, { status: 500 });
  }

  const workbook = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="header">
      <Font ss:Bold="1"/>
    </Style>
  </Styles>
  ${buildWorksheet('Tutors', tutorsResult.data || [])}
  ${buildWorksheet('Students', studentsResult.data || [])}
  ${buildWorksheet('SIWES', siwesResult.data || [])}
</Workbook>`;

  return new NextResponse(workbook, {
    headers: {
      'content-type': 'application/vnd.ms-excel; charset=utf-8',
      'content-disposition': `attachment; filename="charis-digital-records-${new Date().toISOString().slice(0, 10)}.xls"`,
      'cache-control': 'no-store',
    },
  });
}
