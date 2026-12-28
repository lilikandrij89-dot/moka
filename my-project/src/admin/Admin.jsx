import { useEffect, useState } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  ExternalLink,
  Film,
  Loader2,
  LogOut,
  MonitorPlay,
  Percent,
  QrCode,
  Sparkles,
  Ticket,
  Utensils,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db } from '../shared/firebase';
import { parseLocalDate } from '../shared/helpers';
import ConfirmModal from '../shared/components/ConfirmModal';
import OrdersTab from './components/OrdersTab';
import RestaurantTab from './components/RestaurantTab';
import CashierTab from './components/CashierTab';
import MoviesTab from './components/MoviesTab';
import PromosTab from './components/PromosTab';
import HallRentalsTab from './components/HallRentalsTab';
import ScannerTab from './components/ScannerTab';
import mokaAdminLogo from '../assets/logo-admin.webp';

const ADMIN_UID_ALLOWLIST = (
  import.meta.env.VITE_ADMIN_UIDS || 'qczpn99Rm0h7JDz76IqBk11Xqh63'
)
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);

const ADMIN_EMAIL_ALLOWLIST = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || 'https://moka-complex.pages.dev';
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 60 * 1000;
const LOCKOUT_STORAGE_KEY = 'moka_admin_lockout';

const isAuthorizedAdmin = (firebaseUser) => {
  if (!firebaseUser || firebaseUser.isAnonymous) return false;
  if (ADMIN_EMAIL_ALLOWLIST.length > 0) {
    return ADMIN_EMAIL_ALLOWLIST.includes((firebaseUser.email || '').toLowerCase());
  }
  return ADMIN_UID_ALLOWLIST.includes(firebaseUser.uid);
};

const readLockoutState = () => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(LOCKOUT_STORAGE_KEY) || '{}');
    return {
      attempts: Number(parsed.attempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
};

const writeLockoutState = (state) => {
  try {
    sessionStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
};

export default function Admin({ initialTab = 'cinema', standaloneScanner = false }) {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginProcessing, setIsLoginProcessing] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(() => {
    const { lockedUntil } = readLockoutState();
    return Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
  });

  const [activeTab, setActiveTab] = useState(initialTab);
  const [cinemaOrders, setCinemaOrders] = useState([]);
  const [restoBookings, setRestoBookings] = useState([]);
  const [hallRentals, setHallRentals] = useState([]);
  const [promos, setPromos] = useState([]);
  const [movies, setMovies] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  useEffect(() => {
    document.title = 'MOKA Staff Panel — Панель управління';
  }, []);

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      const { lockedUntil } = readLockoutState();
      const remaining = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockoutSeconds(remaining);
      if (remaining === 0) {
        writeLockoutState({ attempts: 0, lockedUntil: 0 });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (isAuthorizedAdmin(currentUser)) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Realtime подписки на все рабочие коллекции админки
  useEffect(() => {
    if (!user) return undefined;

    const unsubOrders = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setCinemaOrders(list);
      },
      () => toast.error('Немає доступу до замовлень кінотеатру')
    );

    const unsubResto = onSnapshot(
      collection(db, 'restaurant_bookings'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setRestoBookings(list);
      },
      () => toast.error('Немає доступу до бронювань ресторану')
    );

    const unsubRentals = onSnapshot(
      collection(db, 'hall_rentals'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setHallRentals(list);
      },
      () => toast.error('Немає доступу до заявок на оренду залу')
    );

    const unsubPromos = onSnapshot(collection(db, 'promos'), (snap) => {
      setPromos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubMovies = onSnapshot(collection(db, 'movies'), (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          startDate: parseLocalDate(data.startDate) || new Date(),
          endDate: parseLocalDate(data.endDate) || new Date(),
          sessions: Array.isArray(data.sessions) ? data.sessions : [],
        };
      });
      list.sort((a, b) => (a.sessions?.[0] || '').localeCompare(b.sessions?.[0] || ''));
      setMovies(list);
    });

    return () => {
      unsubOrders();
      unsubResto();
      unsubRentals();
      unsubPromos();
      unsubMovies();
    };
  }, [user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const currentLock = readLockoutState();
    const remainingSec = Math.max(0, Math.ceil((currentLock.lockedUntil - Date.now()) / 1000));
    if (remainingSec > 0) {
      setLockoutSeconds(remainingSec);
      toast.error(`Забагато спроб. Спробуйте через ${remainingSec} сек.`);
      return;
    }

    setIsLoginProcessing(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!isAuthorizedAdmin(cred.user)) {
        await signOut(auth);
        toast.error('Цей акаунт не має прав адміністратора');
      } else {
        writeLockoutState({ attempts: 0, lockedUntil: 0 });
        setLockoutSeconds(0);
        toast.success('Вхід виконано');
      }
    } catch {
      const nextAttempts = currentLock.attempts + 1;
      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        const lockedUntil = Date.now() + LOGIN_LOCKOUT_MS;
        writeLockoutState({ attempts: nextAttempts, lockedUntil });
        setLockoutSeconds(Math.ceil(LOGIN_LOCKOUT_MS / 1000));
        toast.error('Забагато невдалих спроб. Вхід тимчасово заблоковано на 60 сек.');
      } else {
        writeLockoutState({ attempts: nextAttempts, lockedUntil: 0 });
        toast.error('Невірний email або пароль');
      }
    } finally {
      setIsLoginProcessing(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    toast.success('Ви вийшли з панелі');
  };

  const requestConfirm = ({ title, description, confirmLabel, action }) => {
    setConfirmState({ title, description, confirmLabel, action });
  };

  const executeConfirm = async () => {
    if (!confirmState?.action) return;
    setIsConfirmBusy(true);
    try {
      await confirmState.action();
    } finally {
      setIsConfirmBusy(false);
      setConfirmState(null);
    }
  };

  // Отмена активного заказа с атомарным освобождением мест в sessions/{sessionId}
  const handleCancelOrderAndReleaseSeats = (order) => {
    const seatsText = Array.isArray(order.seats) ? order.seats.join(', ') : '—';
    requestConfirm({
      title: 'Скасувати замовлення та звільнити місця?',
      description: `Фільм «${order.movieTitle}» (${order.sessionTime}). Крісла ${seatsText} одразу стануть вільними на сайті та в касі.`,
      confirmLabel: 'Скасувати і звільнити',
      action: async () => {
        try {
          const hasSessionKey = order.movieId && order.sessionDate && order.sessionTime;
          const orderRef = doc(db, 'orders', order.id);

          if (hasSessionKey && Array.isArray(order.seats) && order.seats.length > 0) {
            const sessionId = `${order.movieId}-${order.sessionDate}-${String(order.sessionTime).replace(':', '')}`;
            const sessionRef = doc(db, 'sessions', sessionId);

            await runTransaction(db, async (transaction) => {
              const sessionDoc = await transaction.get(sessionRef);
              if (sessionDoc.exists()) {
                const currentBooked = sessionDoc.data().bookedSeats || [];
                const updatedSeats = currentBooked.filter((seat) => !order.seats.includes(seat));
                transaction.set(sessionRef, { bookedSeats: updatedSeats }, { merge: true });
              }
              transaction.delete(orderRef);
            });
          } else {
            await deleteDoc(orderRef);
          }

          toast.success('Замовлення скасовано, місця звільнено');
        } catch (error) {
          console.error('Cancel order error:', error);
          toast.error('Не вдалося скасувати замовлення');
        }
      },
    });
  };

  const handleDeleteArchivedOrder = (orderId) => {
    requestConfirm({
      title: 'Видалити запис з архіву?',
      description: 'Запис буде видалено назавжди без можливості відновлення.',
      confirmLabel: 'Видалити запис',
      action: async () => {
        try {
          await deleteDoc(doc(db, 'orders', orderId));
          toast.success('Запис видалено');
        } catch {
          toast.error('Помилка видалення');
        }
      },
    });
  };

  const handleCheckInOrder = async (orderId, checkedIn) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        checkedIn: Boolean(checkedIn),
        checkedInAt: checkedIn ? serverTimestamp() : null,
      });
      return true;
    } catch {
      toast.error('Не вдалося оновити статус квитка');
      return false;
    }
  };

  const handleUpdateRestoBooking = async (bookingId, patch) => {
    try {
      await updateDoc(doc(db, 'restaurant_bookings', bookingId), patch);
      toast.success('Оновлено');
    } catch {
      toast.error('Помилка оновлення бронювання');
    }
  };

  const handleDeleteRestoBooking = (bookingId) => {
    requestConfirm({
      title: 'Видалити бронювання столика?',
      description: 'Ця дія видалить заявку з бази ресторану назавжди.',
      confirmLabel: 'Видалити бронювання',
      action: async () => {
        try {
          await deleteDoc(doc(db, 'restaurant_bookings', bookingId));
          toast.success('Бронювання видалено');
        } catch {
          toast.error('Помилка видалення');
        }
      },
    });
  };

  const handleUpdateHallRental = async (rentalId, status) => {
    try {
      await updateDoc(doc(db, 'hall_rentals', rentalId), { status });
      toast.success('Статус оновлено');
    } catch {
      toast.error('Помилка оновлення заявки');
    }
  };

  const handleDeleteHallRental = (rentalId) => {
    requestConfirm({
      title: 'Видалити заявку на оренду залу?',
      description: 'Ця дія видалить заявку з бази назавжди.',
      confirmLabel: 'Видалити заявку',
      action: async () => {
        try {
          await deleteDoc(doc(db, 'hall_rentals', rentalId));
          toast.success('Заявку видалено');
        } catch {
          toast.error('Помилка видалення');
        }
      },
    });
  };

  const handleAddPromo = async (code, discount) => {
    try {
      await setDoc(doc(db, 'promos', code), { discount, createdAt: serverTimestamp() });
      toast.success(`Промокод ${code} створено`);
      return true;
    } catch {
      toast.error('Помилка створення промокоду');
      return false;
    }
  };

  const handleDeletePromo = (promoId) => {
    requestConfirm({
      title: `Видалити промокод ${promoId}?`,
      description: 'Код перестане діяти на сайті та на касі одразу після видалення.',
      confirmLabel: 'Видалити промокод',
      action: async () => {
        try {
          await deleteDoc(doc(db, 'promos', promoId));
          toast.success('Промокод видалено');
        } catch {
          toast.error('Помилка видалення');
        }
      },
    });
  };

  const handleSaveMovie = async (editingId, movieData) => {
    try {
      if (editingId) {
        await updateDoc(doc(db, 'movies', editingId), movieData);
        toast.success('Фільм оновлено');
      } else {
        await addDoc(collection(db, 'movies'), movieData);
        toast.success('Фільм додано в афішу');
      }
      return true;
    } catch {
      toast.error('Помилка збереження фільму');
      return false;
    }
  };

  const handleToggleMovieHidden = async (movie) => {
    try {
      await updateDoc(doc(db, 'movies', movie.id), { isHidden: !movie.isHidden });
      toast.success(movie.isHidden ? 'Фільм повернуто в афішу' : 'Фільм приховано з сайту');
    } catch {
      toast.error('Помилка оновлення статусу');
    }
  };

  const handleDeleteMovie = (movieId) => {
    requestConfirm({
      title: 'Видалити фільм з афіші?',
      description: 'Фільм зникне зі списку сеансів на сайті та в касі.',
      confirmLabel: 'Видалити фільм',
      action: async () => {
        try {
          await deleteDoc(doc(db, 'movies', movieId));
          toast.success('Фільм видалено');
        } catch {
          toast.error('Помилка видалення');
        }
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#232521] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#DFDACF] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen w-full bg-[#232521] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#F6F2EB] p-8 sm:p-10 rounded-3xl border border-white/10 shadow-2xl">
          <div className="mb-7 flex flex-col items-center text-center">
            <h1 className="sr-only">MOKA Admin — Панель керування</h1>
            <img
              src={mokaAdminLogo}
              alt="MOKA Admin — staff panel"
              width={900}
              height={405}
              className="h-16 sm:h-20 w-auto object-contain select-none"
            />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@moka.ua"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Пароль
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isLoginProcessing || lockoutSeconds > 0}
              className="w-full py-3.5 mt-2 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              {isLoginProcessing ? (
                <Loader2 size={18} className="animate-spin" />
              ) : lockoutSeconds > 0 ? (
                `Почекайте ${lockoutSeconds} сек.`
              ) : (
                'Увійти'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <a
              href={PUBLIC_SITE_URL}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B5650] hover:text-[#232521] transition-colors"
            >
              <ArrowLeft size={14} /> Повернутися на сайт
            </a>
          </div>
        </div>
      </div>
    );
  }

  const newRentalsCount = hallRentals.filter((r) => r.status === 'new').length;
  const tabs = [
    { id: 'cinema', label: 'Замовлення', icon: Ticket },
    { id: 'scanner', label: 'Сканер', icon: QrCode },
    { id: 'resto', label: 'Ресторан', icon: Utensils },
    {
      id: 'rentals',
      label: newRentalsCount > 0 ? `Оренда залу (${newRentalsCount})` : 'Оренда залу',
      icon: Sparkles,
    },
    { id: 'promos', label: 'Промокоди', icon: Percent },
    { id: 'movies', label: 'Фільми', icon: Film },
  ];

  if (standaloneScanner) {
    return (
      <div className="min-h-screen bg-[#DFDACF] text-[#1C1E1A] p-4 sm:p-6">
        <div className="max-w-lg mx-auto space-y-4">
          <header className="bg-white px-4 py-3 rounded-2xl border border-[#232521]/8 flex items-center justify-between gap-3">
            <img
              src={mokaAdminLogo}
              alt="MOKA Admin"
              width={900}
              height={405}
              className="h-9 w-auto object-contain select-none"
            />
            <div className="flex items-center gap-2 text-xs font-semibold">
              <a
                href="/"
                className="px-3 py-2 rounded-xl bg-[#F6F2EB] text-[#232521] hover:bg-[#EAE5DC] transition-colors"
              >
                Панель
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl text-[#5B5650] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                aria-label="Вийти"
              >
                <LogOut size={16} />
              </button>
            </div>
          </header>
          <ScannerTab orders={cinemaOrders} onCheckInOrder={handleCheckInOrder} standalone />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#DFDACF] text-[#1C1E1A] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Верхняя панель */}
        <header className="bg-white px-5 py-3.5 rounded-2xl border border-[#232521]/8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="sr-only">MOKA Admin</h1>
            <img
              src={mokaAdminLogo}
              alt="MOKA Admin — staff panel"
              width={900}
              height={405}
              className="h-10 sm:h-11 w-auto object-contain select-none"
            />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Синхронізація live
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <a
              href={PUBLIC_SITE_URL}
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-[#F6F2EB] text-[#232521] hover:bg-[#EAE5DC] transition-colors"
            >
              На сайт
            </a>
            <a
              href="/customer-screen"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F6F2EB] text-[#232521] hover:bg-[#EAE5DC] transition-colors"
            >
              Екран клієнта <ExternalLink size={13} />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[#5B5650] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut size={15} /> Вийти
            </button>
          </div>
        </header>

        {/* Навигация вкладок */}
        <nav className="flex flex-wrap items-center gap-2" aria-label="Розділи адмін-панелі">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#A34A28] text-white'
                    : 'bg-white text-[#232521]/75 hover:text-[#232521] border border-[#232521]/8'
                }`}
              >
                <Icon size={16} strokeWidth={1.75} /> {tab.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveTab('cashier')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors sm:ml-auto cursor-pointer ${
              activeTab === 'cashier'
                ? 'bg-[#232521] text-white'
                : 'bg-white text-[#232521] border-2 border-[#232521] hover:bg-[#232521] hover:text-white'
            }`}
          >
            <MonitorPlay size={16} strokeWidth={1.75} /> Каса (Офлайн)
          </button>
        </nav>

        {/* Контент активной вкладки */}
        <main>
          {activeTab === 'cinema' && (
            <OrdersTab
              orders={cinemaOrders}
              onCancelOrderAndReleaseSeats={handleCancelOrderAndReleaseSeats}
              onDeleteArchivedOrder={handleDeleteArchivedOrder}
            />
          )}

          {activeTab === 'scanner' && (
            <ScannerTab orders={cinemaOrders} onCheckInOrder={handleCheckInOrder} />
          )}

          {activeTab === 'resto' && (
            <RestaurantTab
              bookings={restoBookings}
              onUpdateBooking={handleUpdateRestoBooking}
              onDeleteBooking={handleDeleteRestoBooking}
            />
          )}

          {activeTab === 'rentals' && (
            <HallRentalsTab
              rentals={hallRentals}
              onUpdateRental={handleUpdateHallRental}
              onDeleteRental={handleDeleteHallRental}
            />
          )}

          {activeTab === 'promos' && (
            <PromosTab
              promos={promos}
              onAddPromo={handleAddPromo}
              onDeletePromo={handleDeletePromo}
            />
          )}

          {activeTab === 'movies' && (
            <MoviesTab
              movies={movies}
              onSaveMovie={handleSaveMovie}
              onDeleteMovie={handleDeleteMovie}
              onToggleHidden={handleToggleMovieHidden}
            />
          )}

          {activeTab === 'cashier' && <CashierTab movies={movies} promos={promos} />}
        </main>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Підтвердити'}
        isBusy={isConfirmBusy}
        onConfirm={executeConfirm}
        onCancel={() => !isConfirmBusy && setConfirmState(null)}
      />
    </div>
  );
}
