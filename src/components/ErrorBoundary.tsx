import { Component, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReset = () => {
    // 只清除应用相关的 localStorage，保留其他网站数据
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('pv-') || key === 'pv-command-center-store')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-ink-50 p-4">
          <div className="surface max-w-md w-full p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-danger-50 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-danger-500" />
            </div>
            <h1 className="text-display mb-2">出错了</h1>
            <p className="text-body mb-6">
              应用遇到了意外错误。您可以返回首页或重置演示数据。
            </p>
            {this.state.error && (
              <pre className="text-mono bg-ink-100 rounded-lg p-3 mb-6 text-left overflow-auto max-h-32">
                {this.state.error.message}
              </pre>
            )}
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => window.location.href = '/'}
                className="btn btn-soft flex items-center gap-2"
              >
                <Home className="w-4 h-4" /> 返回首页
              </button>
              <button
                onClick={this.handleReset}
                className="btn btn-danger flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" /> 重置数据
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
