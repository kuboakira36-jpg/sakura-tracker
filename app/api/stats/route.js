import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // データの全件を取得してサーバーサイドで集計します
    // （※本格的な運用ではSupabaseのRPC関数を使うと高速ですが、今回はシンプルな移行とします）
    const { data: rows, error } = await supabase
      .from('submissions')
      .select('bunku, honbu, count');

    if (error) {
      console.error('Supabase Select Error:', error);
      return NextResponse.json({ error: 'Database Error' }, { status: 500 });
    }

    let total = 0;
    const byBunkuMap = {};
    const byHonbuMap = {};

    rows.forEach(row => {
      total += row.count;

      if (!byBunkuMap[row.bunku]) byBunkuMap[row.bunku] = 0;
      byBunkuMap[row.bunku] += row.count;

      const honbuKey = `${row.bunku}___${row.honbu}`;
      if (!byHonbuMap[honbuKey]) byHonbuMap[honbuKey] = 0;
      byHonbuMap[honbuKey] += row.count;
    });

    const byBunku = Object.keys(byBunkuMap).map(b => ({ bunku: b, total: byBunkuMap[b] }));
    const byHonbu = Object.keys(byHonbuMap).map(k => {
      const [bunku, honbu] = k.split('___');
      return { bunku, honbu, total: byHonbuMap[k] };
    });

    return NextResponse.json({
      total,
      byBunku,
      byHonbu,
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
