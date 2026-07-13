'use client';

import { useState, useEffect } from 'react';
import styles from '../page.module.css';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState(false);
  
  // 削除用の状態
  const [deleteId, setDeleteId] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  // 設定変更用の状態
  const [itemName, setItemName] = useState('対話数');
  const [targetCount, setTargetCount] = useState('500');

  useEffect(() => {
    if (!isUnlocked) return;
    
    // 現在の設定情報を取得してフォームの初期値にする
    const fetchCurrentSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setItemName(data.item_name || '対話数');
          setTargetCount(String(data.target_count || 500));
        }
      } catch (err) {
        console.error('Failed to fetch settings:', err);
      }
    };
    fetchCurrentSettings();
  }, [isUnlocked]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === '5735') {
      setIsUnlocked(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const handleDeleteById = async (e) => {
    e.preventDefault();
    if (!deleteId) return;
    if (!window.confirm(`本当に ID: ${deleteId} のレコードを削除しますか？`)) return;

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'id', id: deleteId })
      });
      const data = await res.json();
      
      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        setDeleteId('');
      } else {
        setMessage({ type: 'error', text: '削除に失敗しました。' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: '通信エラーが発生しました。' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('【警告】本当にすべてのデータを削除しますか？\n※この操作は取り消せません。削除後、次のIDは1から始まります。')) {
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await fetch('/api/admin/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'all' })
      });
      const data = await res.json();
      
      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
      } else {
        setMessage({ type: 'error', text: '削除に失敗しました（Supabaseでの関数設定が完了していない可能性があります）' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: '通信エラーが発生しました。' });
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsChange = async (e) => {
    e.preventDefault();
    if (!itemName.trim() || !targetCount || isNaN(parseInt(targetCount, 10))) {
      alert('項目名と目標数を正しく入力してください。');
      return;
    }

    const confirmMsg = `【重要】設定を変更すると、以下の処理が実行されます。\n\n` +
      `1. これまでの全履歴データをCSVとして自動的にダウンロード（バックアップ）します。\n` +
      `2. データベース内の履歴データがすべて消去（IDもリセット）されます。\n` +
      `3. 表示項目名が「${itemName}」に、目標数が「${targetCount}」に変更されます。\n\n` +
      `本当に変更してよろしいですか？`;

    if (!window.confirm(confirmMsg)) return;

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // 1. まず現在の全データをCSVとしてダウンロードする
      const exportRes = await fetch('/api/admin/export');
      if (exportRes.ok) {
        const blob = await exportRes.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `submissions_backup_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        if (!window.confirm('データのバックアップ（CSV）の作成に失敗しました。バックアップを作成せずに設定変更と全データ消去を実行しますか？')) {
          setLoading(false);
          return;
        }
      }

      // 2. 設定の変更および全履歴クリアをAPIに要求する
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_name: itemName,
          target_count: parseInt(targetCount, 10)
        })
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: `設定を変更し、これまでのデータをクリアしました（項目名: ${itemName} / 目標数: ${targetCount}）` });
      } else {
        setMessage({ type: 'error', text: data.error || '設定の変更に失敗しました。' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: '通信エラーが発生しました。' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.container} style={{ maxWidth: '600px' }}>
      <h1 className={styles.title} style={{ fontSize: '2rem' }}>管理者画面</h1>
      
      <div className={styles.glassCard} style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        {!isUnlocked ? (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
            <p style={{ color: 'var(--text-main)' }}>パスワードを入力してください。</p>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
              placeholder="パスワード"
              style={{ width: '200px', textAlign: 'center' }}
            />
            {error && <p style={{ color: '#e53e3e', fontSize: '0.9rem' }}>パスワードが間違っています。</p>}
            <button type="submit" className={styles.button}>ログイン</button>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            {message.text && (
              <div className={`${styles.message} ${message.type === 'success' ? styles.messageSuccess : styles.messageError}`}>
                {message.text}
              </div>
            )}
            
            {/* 基本設定の変更 */}
            <div>
              <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>基本設定の変更</h2>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                アプリの表示項目名と目標数をカスタマイズします。変更時に現在のデータは自動的にダウンロードされ、履歴はすべてリセットされます。
              </p>
              <form onSubmit={handleSettingsChange} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'rgba(255,255,255,0.5)', padding: '1.5rem', borderRadius: '8px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', textAlign: 'left' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-main)' }}>項目名（例：対話数、訪問数、読書数）</label>
                  <input 
                    type="text" 
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className={styles.input}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', textAlign: 'left' }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-main)' }}>目標数</label>
                  <input 
                    type="number" 
                    value={targetCount}
                    onChange={(e) => setTargetCount(e.target.value)}
                    className={styles.input}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <button type="submit" disabled={loading} className={styles.button} style={{ marginTop: '0.5rem', background: '#3182ce', width: '100%' }}>
                  設定を変更してデータをリセットする
                </button>
              </form>
            </div>

            {/* エクスポート機能 */}
            <div>
              <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>データのエクスポート</h2>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
                入力された対話数の全データをCSV形式でダウンロードします。
              </p>
              <a 
                href="/api/admin/export" 
                className={styles.button}
                style={{ display: 'inline-block', textDecoration: 'none' }}
              >
                📥 CSVをダウンロード
              </a>
            </div>

            {/* 削除機能 */}
            <div>
              <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>データの削除</h2>
              
              <div style={{ background: 'rgba(255,255,255,0.5)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: 'var(--text-main)' }}>IDを指定して削除</h3>
                <form onSubmit={handleDeleteById} style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                  <input 
                    type="number" 
                    value={deleteId}
                    onChange={(e) => setDeleteId(e.target.value)}
                    className={styles.input}
                    placeholder="例: 15"
                    required
                    style={{ width: '120px' }}
                  />
                  <button type="submit" disabled={loading} className={styles.button} style={{ marginTop: '0', background: '#e53e3e' }}>
                    削除
                  </button>
                </form>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>※その他のレコードのIDはそのまま維持されます。</p>
              </div>

              <div style={{ background: 'rgba(252, 129, 129, 0.1)', padding: '1.5rem', borderRadius: '8px', border: '1px solid rgba(229, 62, 62, 0.3)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: '#c53030' }}>全データの削除（IDリセット）</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  すべてのレコードを削除し、次に登録されるデータのIDを「1」に戻します。<br/>
                  （※元に戻すことはできません）
                </p>
                <button 
                  onClick={handleDeleteAll} 
                  disabled={loading} 
                  className={styles.button} 
                  style={{ marginTop: '0', background: '#c53030', width: '100%' }}
                >
                  ⚠️ すべて削除する
                </button>
              </div>
            </div>

          </div>
        )}
      </div>

      <div style={{textAlign: 'center', marginTop: '1rem'}}>
        <a href="/" style={{color: '#718096', fontSize: '0.9rem', textDecoration: 'underline'}}>
          トップページに戻る
        </a>
      </div>
    </main>
  );
}
