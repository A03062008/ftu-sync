import { Component } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error captured cleanly so the screen never turns completely blank
  }

  handleRecover = () => {
    this.setState({ hasError: false });
    if (this.props.onRecover) {
      this.props.onRecover();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#FAF8F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-[#1F2937]/10 shadow-lg text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF2F4] text-[#9B1C2E] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[18px] font-extrabold text-[#1F2937]">
                Có sự cố hiển thị nhỏ vừa xảy ra
              </h2>
              <p className="text-[13px] text-[#6B7280] leading-relaxed">
                Bạn bấm nút bên dưới để khôi phục ngay phiên trải nghiệm FTU Blind-Sync nhé.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full py-3 px-4 rounded-2xl bg-[#9B1C2E] hover:bg-[#7E1423] text-white font-bold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Quay lại trang chính</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
