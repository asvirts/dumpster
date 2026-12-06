import { createFileRoute, Outlet } from '@tanstack/react-router';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
});

function PublicLayout() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
