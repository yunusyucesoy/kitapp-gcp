# KitApp Admin Panel

KitApp uygulaması için yönetim paneli. İçerik, kitaplar, yayıncılar, indirim kodları ve erişim kodları gibi verileri yönetmek için kullanılır.

## Teknolojiler

- **React 19** + **TypeScript**
- **Vite 7** (derleme ve dev sunucusu)
- **React Router** (sayfa yönlendirme)
- **TanStack Query** (sunucu state / cache)
- **Zustand** (auth state)
- **Axios** (API istekleri)
- **React Hook Form** + **Zod** (formlar ve validasyon)

## Özellikler

- Giriş / çıkış ve token ile korumalı sayfalar
- Dashboard
- İçerik yönetimi (kitaplar, konular, testler, sorular)
- Günlük sorular (ekleme, düzenleme, listeleme)
- İndirim kodları
- Yayıncılar
- Kitap erişim kodları
- Kullanıcılar (yakında)

## Kurulum

```bash
# Bağımlılıkları yükle
npm install
```

## Ortam değişkenleri

API adresi `.env` dosyaları ile ayarlanır:

| Dosya | Ne zaman kullanılır | Açıklama |
|-------|----------------------|----------|
| `.env.development` | `npm run dev` | Geliştirme (örn. local backend) |
| `.env.production` | `npm run prod` ve `npm run build` | Canlı API |

Örnek içerik:

**.env.development**
```
VITE_API_BASE_URL=http://localhost:8080/api
```

**.env.production**
```
VITE_API_BASE_URL=https://your-api.example.com/api
```

Proje kökünde `.env.example` yoksa bu değişkenleri kendi ortamına göre oluşturup doldur.

## Çalıştırma

| Komut | Açıklama |
|--------|-----------|
| `npm run dev` | Geliştirme sunucusu (`.env.development` → localhost API) |
| `npm run prod` | Geliştirme sunucusu (`.env.production` → canlı API) |
| `npm run build` | Production build (çıktı: `dist/`) |
| `npm run preview` | Build’i yerelde önizleme |
| `npm run lint` | ESLint kontrolü |

## Proje yapısı (kısa)

```
src/
├── api/           # API client’ları (axios, auth, books, files, …)
├── components/    # Ortak bileşenler ve layout
├── hooks/         # Özel React hook’ları
├── pages/         # Sayfa bileşenleri
├── store/         # Zustand store (auth)
├── App.tsx
└── main.tsx
```

## Backend

Panel, `VITE_API_BASE_URL` ile tanımlanan REST API’ye istek atar. Backend’in çalışır ve CORS ayarlarının bu front-end origin’ine izin veriyor olması gerekir.

---

**Lisans:** Private
