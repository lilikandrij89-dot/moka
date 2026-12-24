import { Component } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';

const isChunkLoadError = (error) => {
  const msg = String(error?.message || error || '');
  return (
    error?.name === 'ChunkLoadError' ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk')
  );
};

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error, info) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { isChunkError } = this.state;

    return (
      <div className="min-h-screen w-full bg-[#DFDACF] text-[#232521] flex items-center justify-center p-4 sm:p-6 font-smooth">
        <div className="w-full max-w-md bg-white rounded-[2rem] border border-[#232521]/10 shadow-xl p-7 sm:p-9 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#A34A28]/12 text-[#A34A28] flex items-center justify-center mx-auto">
            {isChunkError ? <RefreshCw size={26} /> : <RotateCcw size={26} />}
          </div>

          <div>
            <p className="font-handwritten text-3xl text-[#A34A28] leading-none mb-1">
              MOKA
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#232521]">
              {isChunkError
                ? 'Вийшла нова версія сайту'
                : 'Щось пішло не так'}
            </h1>
            <p className="text-sm text-[#232521]/75 mt-2 leading-relaxed">
              {isChunkError
                ? 'Оновіть сторінку, щоб завантажити актуальну афішу та меню без збоїв.'
                : 'Виникла тимчасова помилка відображення. Спробуйте оновити сторінку.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="tactile w-full min-h-[48px] px-6 py-3 rounded-full bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <RefreshCw size={16} /> Оновити сторінку
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="tactile w-full min-h-[44px] px-6 py-2.5 rounded-full bg-[#DFDACF]/55 hover:bg-[#232521] hover:text-[#DFDACF] text-[#232521] text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              На головну
            </button>
          </div>
        </div>
      </div>
    );
  }
}
