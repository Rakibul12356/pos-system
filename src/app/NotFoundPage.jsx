import { Link } from 'react-router-dom';
import { t } from '@/config/strings';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <h1 className="text-xl font-semibold">{t.common.notFound}</h1>
      <Link to="/">
        <Button>{t.common.goHome}</Button>
      </Link>
    </div>
  );
}
