import { useNavigate } from 'react-router-dom';
import { SearchX, Home } from 'lucide-react';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="h-full flex flex-col items-center justify-center text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-ink-100 flex items-center justify-center mb-4">
        <SearchX className="w-8 h-8 text-ink-400" />
      </div>
      <h2 className="font-display text-[20px] font-semibold text-ink-900 mb-2">页面未找到</h2>
      <p className="text-[13px] text-ink-500 mb-6 max-w-sm">
        该页面不存在，请返回工作台继续体验 PV 智枢的核心功能
      </p>
      <button onClick={() => navigate('/')} className="btn btn-primary flex items-center gap-2">
        <Home className="w-4 h-4" />
        返回工作台
      </button>
    </div>
  );
}
