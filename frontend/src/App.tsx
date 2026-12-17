import { Route, Routes } from 'react-router';
import { FullScreenLoader } from '@/components/shared/states';
import { AuthProvider } from '@/context/AuthContext';
import { useAuth } from '@/hooks/use-auth';
import AuthPage from '@/pages/AuthPage';
import Home from '@/pages/Home';

function PortalGate() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return <FullScreenLoader />;
  }

  return user ? <Home /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="*" element={<PortalGate />} />
      </Routes>
    </AuthProvider>
  );
}
