import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('DISCover NCCU ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#FAF7F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E8E2D8] p-6 shadow-sm space-y-4 text-center">
            <h1 className="text-[20px] font-bold text-[#1E1917]">發生暫時性錯誤 / Something went wrong</h1>
            <p className="text-[13px] text-[#6E665E] leading-relaxed">
              資料庫連線或權限驗證遇到問題，請重新整理頁面再試一次。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[46px] rounded-[14px] bg-[#DF7373] hover:bg-[#C95E5E] text-white text-[15px] font-bold cursor-pointer"
            >
              重新載入 / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
