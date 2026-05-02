import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { type, id } = await request.json();

    if (type === 'all') {
      // Supabase側で作成したIDリセット付きの全削除関数（RPC）を呼び出す
      const { error } = await supabase.rpc('truncate_submissions');
      
      if (error) {
        console.error('Truncate Error:', error);
        return NextResponse.json({ error: 'Database Error (Truncate)' }, { status: 500 });
      }
      return NextResponse.json({ success: true, message: 'すべてのレコードを削除し、IDをリセットしました。' });
      
    } else if (type === 'id') {
      if (!id || isNaN(parseInt(id, 10))) {
        return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
      }

      const { error } = await supabase
        .from('submissions')
        .delete()
        .eq('id', parseInt(id, 10));

      if (error) {
        console.error('Delete ID Error:', error);
        return NextResponse.json({ error: 'Database Error (Delete by ID)' }, { status: 500 });
      }
      return NextResponse.json({ success: true, message: `ID: ${id} のレコードを削除しました。` });
      
    } else {
      return NextResponse.json({ error: 'Invalid operation type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Delete API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
