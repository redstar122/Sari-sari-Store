import { useEffect, useRef, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Notification from './components/Notification.jsx';
import Dashboard from './pages/Dashboard.jsx';
import POS from './pages/POS.jsx';
import Inventory from './pages/Inventory.jsx';
import LowStock from './pages/LowStock.jsx';
import SalesHistory from './pages/SalesHistory.jsx';
import Categories from './pages/Categories.jsx';
import DSAInspector from './pages/DSAInspector.jsx';
import Settings from './pages/Settings.jsx';
import { useStore } from './context/StoreContext.jsx';
import { countCartUnits } from './utils/cartActions.js';

/** Reads the page name from the URL hash, e.g. "#pos" → "pos". */
function pageFromHash() {
  const id = window.location.hash.replace('#', '');
  return NAV_ITEMS.some((item) => item.id === id) ? id : 'dashboard';
}

/**
 * App shell: sidebar + header + the current page.
 * Simple page switching with state (no router library needed).
 * The URL hash is kept in sync so refreshing stays on the same page.
 */
export default function App() {
  const { settings, cart, getLowStockProducts } = useStore();
  const [page, setPage] = useState(pageFromHash);
  const [pageParams, setPageParams] = useState({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const scrollRef = useRef(null);

  // Start every page at the top.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [page]);

  useEffect(() => {
    const onHashChange = () => {
      setPage(pageFromHash());
      setPageParams({});
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigate(pageId, params = {}) {
    setPage(pageId);
    setPageParams(params);
    setMobileMenuOpen(false);
    if (window.location.hash !== `#${pageId}`) {
      window.history.pushState(null, '', `#${pageId}`);
    }
  }

  const lowStockCount = getLowStockProducts().length;
  const cartUnits = countCartUnits(cart);
  const currentLabel = NAV_ITEMS.find((item) => item.id === page)?.label ?? '';

  let content;
  switch (page) {
    case 'pos':
      content = <POS onNavigate={navigate} />;
      break;
    case 'inventory':
      content = <Inventory key={pageParams.category ?? 'all'} initialCategory={pageParams.category} initialStatus={pageParams.status} />;
      break;
    case 'lowstock':
      content = <LowStock onNavigate={navigate} />;
      break;
    case 'sales':
      content = <SalesHistory />;
      break;
    case 'categories':
      content = <Categories onNavigate={navigate} />;
      break;
    case 'dsa':
      content = <DSAInspector />;
      break;
    case 'settings':
      content = <Settings />;
      break;
    default:
      content = <Dashboard onNavigate={navigate} />;
  }

  return (
    <div className="flex h-full">
      <Sidebar
        currentPage={page}
        onNavigate={navigate}
        storeName={settings.storeName}
        lowStockCount={lowStockCount}
        cartUnits={cartUnits}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div ref={scrollRef} className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Header pageLabel={currentLabel} onOpenMenu={() => setMobileMenuOpen(true)} cartUnits={cartUnits} onGoToPOS={() => navigate('pos')} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">{content}</main>
      </div>
      <Notification />
    </div>
  );
}
