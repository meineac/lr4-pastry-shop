import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import CatalogPage from './pages/CatalogPage';
import DessertDetailPage from './pages/DessertDetailPage';
import OrdersPage from './pages/OrdersPage';
import RecipesPage from './pages/RecipesPage';
import AuthPage from './pages/AuthPage';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="container main-content">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/desserts/:id" element={<DessertDetailPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/auth" element={<AuthPage />} />
        </Routes>
      </main>
    </div>
  );
}
