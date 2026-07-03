import { useState, useEffect, useCallback } from 'react';
import { X, ShieldCheck, HeartPulse, Users } from 'lucide-react';

export const STORAGE_KEY = 'pv-welcome-seen';

const features = [
  {
    icon: ShieldCheck,
    title: '法规时限自动追踪',
    desc: 'Day 0 起自动计算 NMPA / EMA / FDA 上报截止日期，逾期前主动预警。',
  },
  {
    icon: HeartPulse,
    title: 'MedDRA 医学评估',
    desc: '四层 MedDRA 编码（SOC→HLGT→HLT→PT），严重性判定与因果关系分析一站完成。',
  },
  {
    icon: Users,
    title: '6 角色协作',
    desc: 'PM / Processor / Physician / QA / Vendor / Admin 权限分明，流程可审计、可追溯。',
  },
];

export function useWelcomeGuide() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) {
      setOpen(true);
    }
  }, []);

  const reopen = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    localStorage.setItem(STORAGE_KEY, '1');
  }, []);

  return { open, reopen, close };
}

export function WelcomeGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [dontShow, setDontShow] = useState(() => !!localStorage.getItem(STORAGE_KEY));

  const handleDontShowChange = (checked: boolean) => {
    setDontShow(checked);
    if (checked) {
      localStorage.setItem(STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 animate-fade-in">
      <div className="surface max-w-lg w-full mx-4 p-6 rounded-2xl relative animate-fade-up">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors"
          aria-label="关闭"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-display mb-1">欢迎使用 PV 智枢</h2>
        <p className="text-body mb-6">
          为药物警戒团队打造的项目管理与法规追踪平台
        </p>

        <div className="space-y-4 mb-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-teal-700" />
                </div>
                <div>
                  <div className="text-title">{f.title}</div>
                  <div className="text-body mt-0.5">{f.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 mb-5 p-4 bg-teal-50/60 rounded-xl border border-teal-100">
          <div className="text-[12px] font-semibold text-teal-800 mb-2">推荐体验路径</div>
          <ol className="text-[12.5px] text-teal-700 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>点击左侧「项目管理」，查看预设的 ICSR / PSUR 项目</li>
            <li>进入项目详情，体验任务看板拖拽、状态流转和证据上传</li>
            <li>切换到 QA 角色，查看审计日志和复核功能</li>
            <li>尝试「AI 工作助手」，基于项目数据生成周报草稿</li>
          </ol>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <input
            id="dont-show"
            type="checkbox"
            checked={dontShow}
            onChange={(e) => handleDontShowChange(e.target.checked)}
            className="w-4 h-4 rounded border-ink-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
          />
          <label htmlFor="dont-show" className="text-caption cursor-pointer select-none">
            不再显示
          </label>
        </div>

        <button onClick={onClose} className="btn btn-primary w-full">
          开始体验
        </button>
      </div>
    </div>
  );
}
