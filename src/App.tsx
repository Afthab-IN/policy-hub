import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { useStore } from './state/store';
import { Register } from './views/Register';
import { Library } from './views/Library';
import { PolicyReader } from './views/PolicyReader';
import { MyPolicies } from './views/MyPolicies';
import { NotFound } from './views/NotFound';

const Attest = lazy(() => import('./views/Attest'));
const History = lazy(() => import('./views/History'));
const Revise = lazy(() => import('./views/Revise'));
const AudienceEditor = lazy(() => import('./views/AudienceEditor'));
const Compliance = lazy(() => import('./views/Compliance'));
const PersonRecord = lazy(() => import('./views/PersonRecord'));
const Exceptions = lazy(() => import('./views/Exceptions'));
const ExceptionNew = lazy(() => import('./views/ExceptionNew'));
const ExceptionDetail = lazy(() => import('./views/ExceptionDetail'));
const Evidence = lazy(() => import('./views/Evidence'));

function Loading({ label }: { label: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <p>{label}</p>
    </div>
  );
}

export function App() {
  const { load } = useStore();
  if (load.status === 'loading')
    return (
      <main id="main">
        <Loading label="Opening the policy register…" />
      </main>
    );
  if (load.status === 'error')
    return (
      <main id="main" className="page">
        <h1>The register could not be opened</h1>
        <p className="lede">{load.message}</p>
        <p>Try a normal browser window, or allow site data for this page, then reload.</p>
      </main>
    );
  return (
    <Shell>
      <Suspense fallback={<Loading label="Loading…" />}>
        <Routes>
          <Route path="/" element={<Register />} />
          <Route path="/policies" element={<Library />} />
          <Route path="/policies/:id" element={<PolicyReader />} />
          <Route path="/policies/:id/history" element={<History />} />
          <Route path="/policies/:id/revise" element={<Revise />} />
          <Route path="/policies/:id/audience" element={<AudienceEditor />} />
          <Route path="/my" element={<MyPolicies />} />
          <Route path="/my/:id" element={<Attest />} />
          <Route path="/compliance" element={<Compliance />} />
          <Route path="/people/:id" element={<PersonRecord />} />
          <Route path="/exceptions" element={<Exceptions />} />
          <Route path="/exceptions/new" element={<ExceptionNew />} />
          <Route path="/exceptions/:id" element={<ExceptionDetail />} />
          <Route path="/evidence" element={<Evidence />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
