import React from 'react';
import styles from '../page.module.css';
import Image from 'next/image';

export default function SakuraTree({ progress }) {
  // progress is between 0 and 1
  let imageIndex = 0;
  
  if (progress <= 0) {
    imageIndex = 0; // 枝のみ
  } else if (progress <= 0.25) {
    imageIndex = 1; // 蕾
  } else if (progress <= 0.5) {
    imageIndex = 2; // 咲き始め
  } else if (progress <= 0.75) {
    imageIndex = 3; // 5分咲き
  } else {
    imageIndex = 4; // 満開
  }

  // Next.jsのImageタグか通常のimgタグを使うか
  // ここではシンプルに通常のimgタグを使います（外部・内部どちらでも同じように扱えるため）
  return (
    <div className={styles.treeWrapper} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <img 
        src={`/images/sakura_${imageIndex}.png`} 
        alt="桜の木" 
        style={{
          width: '250px',
          height: '250px',
          objectFit: 'cover',
          borderRadius: '16px',
          boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
          transition: 'all 0.5s ease-in-out'
        }}
      />
      <div style={{fontSize: '0.9rem', fontWeight: 'bold', color: '#f68084', marginTop: '1rem', background: 'rgba(255,255,255,0.8)', padding: '4px 12px', borderRadius: '12px'}}>
        {progress <= 0 ? '0%' : `${Math.min(100, Math.max(0, Math.round(progress * 100)))}%`} 満開
      </div>
    </div>
  );
}
