import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api/auth.api';
import { SearchContext } from '../../context/SearchContext';
import Button from '../common/Button';
import {
  IconDashboard,
  IconContent,
  IconDailyQuestion,
  IconDiscount,
  IconPublishers,
  IconAccessCode,
  IconPurchases,
  IconUsers,
  IconLogout,
  IconSearch,
} from './SidebarIcons';
import styles from './MainLayout.module.css';

const roleLabels: Record<string, string> = {
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
};

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { isSuperAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      logout();
      navigate('/login');
    }
  };

  const getLinkClass = (path: string) => {
    const isActive = path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
    return `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`;
  };

  const displayName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.username ?? 'Kullanıcı';
  const initial = (displayName.charAt(0) || 'K').toUpperCase();
  const roleLabel = user?.role ? roleLabels[user.role] ?? user.role : '';

  return (
    <SearchContext.Provider value={{ searchQuery, setSearchQuery }}>
    <div className={styles.container}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>KitApp Admin</div>
        <Link
          to="/profile"
          className={styles.userBlock}
          style={{ textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}
          title="Profilim"
        >
          <div className={styles.avatar}>{initial}</div>
          <span className={styles.welcome}>Hoşgeldiniz,</span>
          <span className={styles.userName}>{displayName}</span>
          {roleLabel && <span className={styles.role}>{roleLabel}</span>}
        </Link>
        <nav className={styles.nav}>
          <Link to="/" className={getLinkClass('/')}>
            <IconDashboard /> Dashboard
          </Link>
          <Link to="/content-management" className={getLinkClass('/content-management')}>
            <IconContent /> İçerik Yönetimi
          </Link>
          <Link to="/daily-questions" className={getLinkClass('/daily-questions')}>
            <IconDailyQuestion /> Günlük Sorular
          </Link>
          <Link to="/discounts" className={getLinkClass('/discounts')}>
            <IconDiscount /> İndirim Kodları
          </Link>
          <Link to="/publishers" className={getLinkClass('/publishers')}>
            <IconPublishers /> Yayınevleri
          </Link>
          <Link to="/access-codes" className={getLinkClass('/access-codes')}>
            <IconAccessCode /> Erişim Kodları
          </Link>
          <Link to="/purchases" className={getLinkClass('/purchases')}>
            <IconPurchases /> Satın Alma Geçmişi
          </Link>
          {isSuperAdmin && (
            <Link to="/users" className={getLinkClass('/users')}>
              <IconUsers /> Kullanıcılar
            </Link>
          )}
        </nav>
        <div className={styles.footer}>
          <Button variant="danger" size="small" fullWidth onClick={handleLogout}>
            <IconLogout /> Çıkış Yap
          </Button>
        </div>
      </aside>
      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.headerTitle}>Admin Paneli</h1>
          <div className={styles.headerRight}>
            <div className={styles.searchWrap}>
              <span className={styles.searchIcon} aria-hidden><IconSearch /></span>
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Ara"
              />
            </div>
          </div>
        </header>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
    </div>
    </SearchContext.Provider>
  );
};

export default MainLayout;
