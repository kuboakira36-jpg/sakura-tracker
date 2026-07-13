import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error) {
      // テーブルが存在しないかレコードがない場合はデフォルト値を返す
      console.warn('Settings not found, using defaults:', error.message);
      return NextResponse.json({ item_name: '対話数', target_count: 500 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Settings API GET error:', error);
    return NextResponse.json({ item_name: '対話数', target_count: 500 });
  }
}

export async function POST(request) {
  try {
    const { item_name, target_count } = await request.json();

    if (!item_name || !target_count || isNaN(parseInt(target_count, 10))) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // 1. 履歴データの全消去とIDリセット (RPC呼び出し)
    const { error: truncateError } = await supabase.rpc('truncate_submissions');
    if (truncateError) {
      console.error('Truncate Error:', truncateError);
      return NextResponse.json({ error: 'Database Error (Truncate)' }, { status: 500 });
    }

    // 2. 設定の更新 (id=1のレコードを更新、存在しなければ作成)
    const { error: settingsError } = await supabase
      .from('settings')
      .upsert({ id: 1, item_name, target_count: parseInt(target_count, 10) });

    if (settingsError) {
      console.error('Update Settings Error:', settingsError);
      return NextResponse.json({ error: 'Database Error (Settings)' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Settings API POST error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
