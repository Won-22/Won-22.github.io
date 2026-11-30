import { useEffect, useState } from 'react';
import { api } from '../api';

export default function HealthBanner() {
  const [installed, setInstalled] = useState<boolean | null>(null);
  useEffect(() => {
    api.health().then((h) => setInstalled(h.installed)).catch(() => setInstalled(false));
  }, []);
  if (installed !== false) return null;
  return (
    <div className="banner error">
      Claude Code를 사용할 수 없습니다. 터미널에서 <code>claude --version</code>으로 설치를 확인하고,{' '}
      <code>claude</code>를 실행해 로그인하세요.
    </div>
  );
}
