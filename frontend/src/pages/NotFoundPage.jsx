import { Link } from 'react-router-dom';
import { Home, Search, Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-orange-500 shadow-md">
        <Compass className="h-8 w-8" />
      </span>
      <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-orange-600">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
        >
          <Home className="h-4 w-4" />
          Go Home
        </Link>
        <Link
          to="/search"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Search className="h-4 w-4" />
          Search Parts
        </Link>
      </div>
    </div>
  );
}
