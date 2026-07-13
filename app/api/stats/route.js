import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // データの全件を取得してサーバーサイドで集計します
    // （※本格的な運用ではSupabaseのRPC関数を使うと高速ですが、今回はシンプルな移行とします）
    // データと設定情報を並行して取得します
    const [statsResult, settingsResult] = await Promise.all([
      supabase.from('submissions').select('bunku, honbu, count'),
      supabase.from('settings').select('item_name, target_count').eq('id', 1).single()
    ]);

    if (statsResult.error) {
      console.error('Supabase Select Error:', statsResult.error);
      return NextResponse.json({ error: 'Database Error' }, { status: 500 });
    }

    const rows = statsResult.data;
    let settings = { item_name: '対話数', target_count: 500 };
    if (!settingsResult.error && settingsResult.data) {
      settings = settingsResult.data;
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
      settings
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
