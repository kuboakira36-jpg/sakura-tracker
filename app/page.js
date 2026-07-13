'use client';

import { useState, useEffect } from 'react';
import styles from './page.module.css';
import SakuraTree from './components/SakuraTree';

const BUNKU_HONBU_MAP = {
  '秋川太陽区': ['あきる野希望本部', '秋川栄光本部', '秋川太陽本部', '西多摩常勝本部'],
  '福生王者区': ['福生王者本部', '完勝横田本部', '福生創価本部']
};

export default function Home() {
  const [formData, setFormData] = useState({
    bunku: '',
    honbu: '',
    name: '',
    count: ''
  });
  const [stats, setStats] = useState({ total: 0, byBunku: [], byHonbu: [] });
  const [settings, setSettings] = useState({ item_name: '対話数', target_count: 500 });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Load saved data and fetch stats on mount
  useEffect(() => {
    const savedBunku = localStorage.getItem('sakura_bunku') || '';
    const savedHonbu = localStorage.getItem('sakura_honbu') || '';
    const savedName = localStorage.getItem('sakura_name') || '';

    setFormData(prev => ({
      ...prev,
      bunku: savedBunku,
      honbu: savedHonbu,
      name: savedName
    }));

    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`/api/stats?t=${new Date().getTime()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        
        // 分区と本部が0でも表示されるように初期化してマージする
        const mergedBunku = [];
        const mergedHonbu = [];

        Object.keys(BUNKU_HONBU_MAP).forEach(bunkuName => {
          const bData = data.byBunku.find(b => b.bunku === bunkuName);
          mergedBunku.push({ bunku: bunkuName, total: bData ? bData.total : 0 });

          BUNKU_HONBU_MAP[bunkuName].forEach(honbuName => {
            const hData = data.byHonbu.find(h => h.bunku === bunkuName && h.honbu === honbuName);
            mergedHonbu.push({ bunku: bunkuName, honbu: honbuName, total: hData ? hData.total : 0 });
          });
        });

        setStats({
          total: data.total,
          byBunku: mergedBunku,
          byHonbu: mergedHonbu
        });

        if (data.settings) {
          setSettings(data.settings);
        }
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === 'bunku') {
        newData.honbu = '';
      }
      return newData;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const payload = {
        ...formData,
        count: parseInt(formData.count, 10)
      };

      // 先に画面の数字だけ「仮」で即座に更新する（オプティミスティック更新）
      const submittedCount = payload.count;
      setStats(prev => {
        const newTotal = prev.total + submittedCount;
        const newByBunku = prev.byBunku.map(b => 
          b.bunku === formData.bunku ? { ...b, total: b.total + submittedCount } : b
        );
        const newByHonbu = prev.byHonbu.map(h => 
          h.bunku === formData.bunku && h.honbu === formData.honbu 
            ? { ...h, total: h.total + submittedCount } : h
        );
        return { total: newTotal, byBunku: newByBunku, byHonbu: newByHonbu };
      });

      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        localStorage.setItem('sakura_bunku', formData.bunku);
        localStorage.setItem('sakura_honbu', formData.honbu);
        localStorage.setItem('sakura_name', formData.name);

        const isNegative = payload.count < 0;
        setMessage({ 
          type: 'success', 
          text: isNegative ? `${settings.item_name}を減算（相殺）しました！` : `${settings.item_name}を記録し、桜の木が成長しました！` 
        });
        setFormData(prev => ({ ...prev, count: '' }));
        // 裏側で本物の最新データを取得し直して同期する
        fetchStats();
      } else {
        setMessage({ type: 'error', text: '入力エラーが発生しました。もう一度お試しください。' });
        fetchStats(); // エラー時は元の数字に戻す
      }
    } catch (err) {
      setMessage({ type: 'error', text: '通信エラーが発生しました。' });
      fetchStats(); // エラー時は元の数字に戻す
    } finally {
      setLoading(false);
    }
  };

  const rawProgress = stats.total / settings.target_count;
  const clampedProgress = Math.min(1, Math.max(0, rawProgress));

  return (
    <main className={styles.container}>
      <h1 className={styles.title}>🌸 {settings.item_name}で咲かせる桜の木 🌸</h1>

      <div className={styles.sakuraContainer}>
        <SakuraTree progress={clampedProgress} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: '2rem' }}>
        
        {/* 全体の集計（一番上） */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className={styles.statCard} style={{ width: '100%', maxWidth: '300px', background: 'rgba(255,255,255,0.9)' }}>
            <div className={styles.statLabel} style={{ fontSize: '1.1rem' }}>全体の合計{settings.item_name}</div>
            <div className={styles.statValue} style={{ fontSize: '2.5rem' }}>{stats.total}</div>
          </div>
        </div>

        {/* 分区と本部の集計 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {stats.byBunku.map(b => (
            <div key={b.bunku} style={{ background: 'rgba(255,255,255,0.6)', borderRadius: '12px', padding: '1rem', border: '1px solid rgba(255,255,255,0.4)' }}>
              
              {/* 分区の集計 */}
              <div style={{ textAlign: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '1rem' }}>
                <div className={styles.statLabel} style={{ fontSize: '1rem', color: '#4a5568' }}>{b.bunku}</div>
                <div className={styles.statValue} style={{ color: '#8ec5fc', fontSize: '2rem' }}>{b.total}</div>
              </div>

              {/* その分区に紐づく本部の集計 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {stats.byHonbu
                  .filter(h => h.bunku === b.bunku)
                  .map(h => (
                    <div key={h.honbu} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.8)', padding: '0.75rem 1rem', borderRadius: '8px' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: '#718096' }}>{h.honbu}</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#f68084' }}>{h.total}</div>
                    </div>
                  ))}
              </div>

            </div>
          ))}
        </div>
      </div>

      <div className={styles.glassCard} style={{ marginTop: '2rem' }}>
        {message.text && (
          <div className={`${styles.message} ${message.type === 'success' ? styles.messageSuccess : styles.messageError}`}>
            {message.text}
          </div>
        )}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="bunku">分区</label>
            <select 
              id="bunku" 
              name="bunku" 
              value={formData.bunku} 
              onChange={handleInputChange} 
              required
              className={styles.input}
            >
              <option value="">選択してください</option>
              {Object.keys(BUNKU_HONBU_MAP).map(bunku => (
                <option key={bunku} value={bunku}>{bunku}</option>
              ))}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="honbu">本部</label>
            <select 
              id="honbu" 
              name="honbu" 
              value={formData.honbu} 
              onChange={handleInputChange} 
              required
              disabled={!formData.bunku}
              className={styles.input}
            >
              <option value="">選択してください</option>
              {formData.bunku && BUNKU_HONBU_MAP[formData.bunku].map(honbu => (
                <option key={honbu} value={honbu}>{honbu}</option>
              ))}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="name">名前</label>
            <input 
              type="text" 
              id="name" 
              name="name" 
              value={formData.name} 
              onChange={handleInputChange} 
              required
              className={styles.input}
              placeholder="山田 太郎"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="count">{settings.item_name}（マイナスで相殺可能）</label>
            <input 
              type="number" 
              id="count" 
              name="count" 
              value={formData.count} 
              onChange={handleInputChange} 
              required
              className={styles.input}
              placeholder="例: 3 または -1"
            />
          </div>

          <button type="submit" disabled={loading} className={styles.button}>
            {loading ? '送信中...' : '対話数を報告する'}
          </button>
        </form>
      </div>

      <div style={{textAlign: 'center', marginTop: '2rem'}}>
        <a href="/admin" style={{color: '#718096', fontSize: '0.9rem', textDecoration: 'underline'}}>
          管理者画面
        </a>
      </div>
    </main>
  );
}
