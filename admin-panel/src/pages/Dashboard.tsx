import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSearch } from '../context/SearchContext';
import { useAuth } from '../hooks/useAuth';
import styles from './Dashboard.module.css';

/** Türkçe karakterleri ASCII'ye çevirir; İ/ı eşleşmesi için önce İ ve ı dönüştürülür. */
function normalizeForSearch(s: string): string {
  return s
    .replace(/İ/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

const WelcomeIllustration = () => (
  <svg
    className={styles.welcomeIllustration}
    viewBox="0 0 200 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden
  >
    <defs>
      <linearGradient id="bookGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#1976d2" />
        <stop offset="100%" stopColor="#42a5f5" />
      </linearGradient>
      <linearGradient id="personGrad" x1="0%" y1="100%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="#5c6bc0" />
        <stop offset="100%" stopColor="#7986cb" />
      </linearGradient>
    </defs>
    <rect x="20" y="70" width="28" height="40" rx="2" fill="url(#bookGrad)" opacity="0.9" />
    <rect x="48" y="60" width="28" height="50" rx="2" fill="url(#bookGrad)" />
    <rect x="76" y="75" width="28" height="35" rx="2" fill="url(#bookGrad)" opacity="0.85" />
    <rect x="115" y="75" width="50" height="32" rx="4" fill="#37474f" />
    <rect x="118" y="78" width="44" height="24" rx="2" fill="#78909c" />
    <path d="M125 107 L155 107 L160 112 L110 112 Z" fill="#455a64" />
    <circle cx="135" cy="45" r="18" fill="url(#personGrad)" />
    <ellipse cx="135" cy="52" rx="8" ry="6" fill="#ffccbc" />
    <circle cx="175" cy="55" r="14" fill="url(#personGrad)" opacity="0.8" />
    <path d="M165 95 L165 75 L185 75 L185 95" stroke="#5c6bc0" strokeWidth="3" fill="none" />
    <circle cx="55" y="45" r="12" fill="none" stroke="#81d4fa" strokeWidth="2" />
    <path d="M43 45 H67 M55 33 A12 12 0 0 1 55 57 M48 38 A12 12 0 0 1 62 52 M48 52 A12 12 0 0 1 62 38" stroke="#81d4fa" strokeWidth="1.5" fill="none" />
  </svg>
);

interface DashboardCardProps {
  title: string;
  link: string;
  color: string;
  icon: React.ReactNode;
}

const DashboardCard: React.FC<DashboardCardProps> = ({ title, link, color, icon }) => (
  <Link to={link} className={styles.card}>
    <div className={styles.cardIcon} style={{ backgroundColor: color }}>
      {icon}
    </div>
    <h3 className={styles.cardTitle}>{title}</h3>
    <span className={styles.cardLink}>
      Yönetmek için tıklayın
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    </span>
  </Link>
);

const IconContent = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const IconDailyQuestion = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const IconDiscount = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
  </svg>
);

const IconPublishers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

const IconAccessCode = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);

const IconCart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);

const IconUsers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const baseCards: DashboardCardProps[] = [
  { title: 'İçerik Yönetimi', link: '/content-management', color: '#1976d2', icon: <IconContent /> },
  { title: 'Günlük Sorular', link: '/daily-questions', color: '#388e3c', icon: <IconDailyQuestion /> },
  { title: 'İndirim Kodları', link: '/discounts', color: '#f57c00', icon: <IconDiscount /> },
  { title: 'Yayınevleri', link: '/publishers', color: '#d32f2f', icon: <IconPublishers /> },
  { title: 'Erişim Kodları', link: '/access-codes', color: '#0288d1', icon: <IconAccessCode /> },
  { title: 'Satın Alma Geçmişi', link: '/purchases', color: '#0097a7', icon: <IconCart /> },
];

const superAdminCards: DashboardCardProps[] = [
  { title: 'Kullanıcılar', link: '/users', color: '#7b1fa2', icon: <IconUsers /> },
];

const Dashboard: React.FC = () => {
  const { searchQuery } = useSearch();
  const { isSuperAdmin } = useAuth();

  const dashboardCards = useMemo(
    () => (isSuperAdmin ? [...baseCards, ...superAdminCards] : baseCards),
    [isSuperAdmin],
  );

  const filteredCards = useMemo(() => {
    const q = normalizeForSearch(searchQuery);
    if (!q) return dashboardCards;
    return dashboardCards.filter((card) =>
      normalizeForSearch(card.title).includes(q)
    );
  }, [searchQuery, dashboardCards]);

  return (
    <div>
      <section className={styles.welcomeSection}>
        <div className={styles.welcomeText}>
          <h2>Hoşgeldiniz</h2>
          <p>
            KitApp Admin Paneline hoşgeldiniz. Sol menüden işlemlere başlayabilirsiniz.
          </p>
        </div>
        <WelcomeIllustration />
      </section>

      <div className={styles.cardsGrid}>
        {filteredCards.length > 0 ? (
          filteredCards.map((card) => (
            <DashboardCard key={card.link} {...card} />
          ))
        ) : (
          <p className={styles.noResults}>
            &quot;{searchQuery}&quot; ile eşleşen modül bulunamadı.
          </p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
