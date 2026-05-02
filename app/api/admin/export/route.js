import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data: rows, error } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase Select Error:', error);
      return NextResponse.json({ error: 'Database Error' }, { status: 500 });
    }

    const headers = ['id', 'bunku', 'honbu', 'name', 'count', 'created_at'];
    const csvContent = [
      headers.join(','),
      ...(rows || []).map(row => 
        [row.id, `"${row.bunku}"`, `"${row.honbu}"`, `"${row.name}"`, row.count, `"${row.created_at}"`].join(',')
      )
    ].join('\n');

    const bom = '\uFEFF';

    return new NextResponse(bom + csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="submissions.csv"',
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
