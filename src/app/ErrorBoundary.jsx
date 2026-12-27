import { Component } from 'react';
import { Button } from '@/components/ui/Button';
import { t } from '@/config/strings';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || t.common.error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
          <h1 className="text-xl font-semibold">{t.common.error}</h1>
          <p className="max-w-md text-sm text-slate-500">{this.state.message}</p>
          <Button onClick={() => window.location.assign('/')}>{t.common.goHome}</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function RouteError() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-6">
      <h2 className="text-lg font-semibold">{t.common.error}</h2>
      <Button variant="secondary" onClick={() => window.location.reload()}>
        {t.common.retry}
      </Button>
    </div>
  );
}
