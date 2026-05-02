'use client';

import { useState } from 'react';
import styles from '../page.module.css';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState(false);
  
  // 削除用の状態
  const [deleteId, setDeleteId] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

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
