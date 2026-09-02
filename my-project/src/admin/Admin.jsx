import React, { useState, useEffect } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc, setDoc, runTransaction, serverTimestamp, deleteDoc, addDoc, updateDoc } from 'firebase/firestore'; 
import { auth, db } from '../shared/firebase';
import { LogOut, Film, Utensils, Loader2, MonitorPlay, Wallet, Banknote, CreditCard, Ticket, Archive, Download, Trash2, CheckCircle2, Armchair, Percent, Plus, X } from 'lucide-react'; 
import toast from 'react-hot-toast';
import { getDatesForMovie, getFullDateName } from '../shared/helpers';

const getTicketPrice = (date, sessionTime) => {
  if (!date || !sessionTime) return 0;
  const d = new Date(date);
  const day = d.getDay();
  const isWeekend = day === 0 || day === 5 || day === 6; 
  if (isWeekend) return 175; 
  const [hours] = sessionTime.split(':').map(Number);
  return hours < 17 ? 120 : 140;
};

// Функція перевірки, чи минув час КІНОТЕАТРУ
const isCinemaOrderPast = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return true;
  // Формат YYYYMMDD
  if (dateStr.length === 8) {
    const year = parseInt(dateStr.slice(0, 4));
    const month = parseInt(dateStr.slice(4, 6)) - 1;
    const day = parseInt(dateStr.slice(6, 8));
    const [hours, mins] = timeStr.split(':').map(Number);
    const sessionDate = new Date(year, month, day, hours, mins);
    return sessionDate < new Date();
  }
  return true;
};

// Функція перевірки, чи минув час РЕСТОРАНУ
const isRestoOrderPast = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return true;
  try {
    // Ресторан зберігає дату у форматі YYYY-MM-DD
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hours, mins] = timeStr.split(':').map(Number);
    const sessionDate = new Date(year, month - 1, day, hours, mins);
    return sessionDate < new Date();
  } catch (error) {
    return true;
  }
};

const formatDateForInput = (dateObj) => {
  if (!dateObj) return '';
  try {
    const d = new Date(dateObj);
    if (isNaN(d)) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  } catch (e) {
    return '';
  }
};

export default function Admin() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginProcessing, setIsLoginProcessing] = useState(false);
  
  const [activeTab, setActiveTab] = useState('cinema'); 
  const [viewMode, setViewMode] = useState('active'); 

  const [cinemaOrders, setCinemaOrders] = useState([]);
  const [restoBookings, setRestoBookings] = useState([]);
  
  const [promos, setPromos] = useState([]);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState('');

  // Каса
  const [movies, setMovies] = useState([]);
  const [cashierState, setCashierState] = useState({ movie: null, date: null, session: null });
  const [availableDates, setAvailableDates] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [isSelling, setIsSelling] = useState(false);
  const [receivedCash, setReceivedCash] = useState('');
  const [cashierPromoInput, setCashierPromoInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);

  // Стейт для управління фільмами
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState({
    title: '', genre: '', image: '', rating: '16+', startDate: '', endDate: '', sessions: ['18:00']
  });

  const currentPrice = getTicketPrice(cashierState.date, cashierState.session);
  const baseAmount = selectedSeats.length * currentPrice;
  const totalAmount = appliedDiscount > 0 ? baseAmount - Math.round(baseAmount * (appliedDiscount / 100)) : baseAmount;
  const change = receivedCash ? Number(receivedCash) - totalAmount : 0;

  const safeDateStr = cashierState.date ? `${cashierState.date.getFullYear()}${String(cashierState.date.getMonth() + 1).padStart(2, '0')}${String(cashierState.date.getDate()).padStart(2, '0')}` : '';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && !currentUser.isAnonymous) {
        setUser(currentUser);
        fetchData();
        fetchMovies();
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const fetchData = async () => {
    try {
      const cinemaSnap = await getDocs(collection(db, 'orders'));
      let cinemaData = cinemaSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      cinemaData.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setCinemaOrders(cinemaData);

      const restoSnap = await getDocs(collection(db, 'restaurant_bookings'));
      let restoData = restoSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      restoData.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setRestoBookings(restoData);

      const promoSnap = await getDocs(collection(db, 'promos'));
      setPromos(promoSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      toast.error("Немає доступу до бази даних");
    }
  };

  const fetchMovies = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'movies'));
      const fetchedMovies = querySnapshot.docs.map(doc => {
        const data = doc.data();
        let startDate = new Date();
        let endDate = new Date();
        
        try {
          if (data.startDate) startDate = data.startDate.toDate ? data.startDate.toDate() : new Date(data.startDate);
          if (data.endDate) endDate = data.endDate.toDate ? data.endDate.toDate() : new Date(data.endDate);
        } catch(e) {}

        return {
          id: doc.id,
          ...data,
          startDate: startDate,
          endDate: endDate,
          sessions: Array.isArray(data.sessions) ? data.sessions : []
        };
      });
      setMovies(fetchedMovies);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (activeTab !== 'cashier' || !cashierState?.movie) {
      localStorage.removeItem('customer_screen');
      return;
    }
    const screenData = {
      movieTitle: cashierState.movie.title,
      date: cashierState.date ? cashierState.date.getTime() : null,
      session: cashierState.session || null,
      occupiedSeats,
      selectedSeats,
      currentPrice: getTicketPrice(cashierState.date, cashierState.session),
      appliedDiscount: appliedDiscount 
    };
    localStorage.setItem('customer_screen', JSON.stringify(screenData));
  }, [cashierState, occupiedSeats, selectedSeats, activeTab, appliedDiscount]);

  useEffect(() => {
    const fetchOccupiedSeats = async () => {
      if (!cashierState.movie || !safeDateStr || !cashierState.session) return;
      const sessionId = `${cashierState.movie.id}-${safeDateStr}-${cashierState.session.replace(':', '')}`;
      try {
        const docSnap = await getDoc(doc(db, 'sessions', sessionId));
        if (docSnap.exists()) {
          setOccupiedSeats(docSnap.data().bookedSeats || []);
        } else {
          setOccupiedSeats([]);
        }
        setSelectedSeats([]); 
      } catch (error) {
        console.error(error);
      }
    };
    fetchOccupiedSeats();
  }, [cashierState.movie?.id, safeDateStr, cashierState.session]);

  const handleMovieSelect = (movie) => {
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);
    setCashierState({ movie, date: dates[0] || null, session: (movie.sessions && movie.sessions[0]) || '' });
    setSelectedSeats([]);
    setReceivedCash('');
    setCashierPromoInput('');
    setAppliedDiscount(0);
  };

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId)) return;
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(selectedSeats.filter(s => s !== seatId));
    } else {
      setSelectedSeats([...selectedSeats, seatId]);
    }
  };

  const applyCashierPromo = () => {
    if (!cashierPromoInput.trim()) {
      setAppliedDiscount(0);
      return;
    }
    const promo = promos.find(p => p.id === cashierPromoInput.trim().toUpperCase());
    if (promo) {
      setAppliedDiscount(promo.discount);
      toast.success(`Знижка -${promo.discount}% застосована!`);
    } else {
      setAppliedDiscount(0);
      toast.error("Невірний або неактивний код!");
    }
  };

  const handleCashierSale = async () => {
    if (selectedSeats.length === 0) return toast.error("Оберіть хоча б одне місце!");
    if (receivedCash && change < 0) return toast.error("Недостатньо готівки!");
    if (!safeDateStr) return toast.error("Помилка дати!");
    
    setIsSelling(true);
    const sessionId = `${cashierState.movie.id}-${safeDateStr}-${cashierState.session.replace(':', '')}`;
    const sessionRef = doc(db, 'sessions', sessionId);
    const newOrderRef = doc(collection(db, 'orders'));

    try {
      await runTransaction(db, async (transaction) => {
        const sessionDoc = await transaction.get(sessionRef);
        let currentBooked = [];
        if (sessionDoc.exists()) currentBooked = sessionDoc.data().bookedSeats || [];
        const conflicts = selectedSeats.filter(seat => currentBooked.includes(seat));
        if (conflicts.length > 0) throw new Error("Місця вже продані!");

        transaction.set(sessionRef, { bookedSeats: [...currentBooked, ...selectedSeats] }, { merge: true });
        transaction.set(newOrderRef, {
          customerName: "Каса (Офлайн)",
          customerPhone: "-", 
          movieId: cashierState.movie.id,
          movieTitle: cashierState.movie.title,
          sessionDate: safeDateStr,
          sessionTime: cashierState.session,
          seats: selectedSeats,
          totalPrice: totalAmount,
          promoUsed: appliedDiscount > 0 ? cashierPromoInput.toUpperCase() : null,
          source: 'cashier_sale', 
          createdAt: serverTimestamp()
        });
      });

      toast.success("Квитки успішно продано!");
      setSelectedSeats([]);
      setReceivedCash('');
      setCashierPromoInput('');
      setAppliedDiscount(0);
      setOccupiedSeats(prev => [...prev, ...selectedSeats]);
      fetchData(); 
    } catch (error) {
      toast.error(error.message === "Місця вже продані!" ? error.message : "Помилка продажу");
      const docSnap = await getDoc(sessionRef);
      if (docSnap.exists()) setOccupiedSeats(docSnap.data().bookedSeats || []);
    } finally {
      setIsSelling(false);
    }
  };

  const handleDeleteOrder = async (orderId, collectionName) => {
    if (!window.confirm("Ви точно хочете назавжди видалити цей запис?")) return;
    try {
      await deleteDoc(doc(db, collectionName, orderId));
      toast.success("Запис успішно видалено");
      fetchData();
    } catch (error) {
      toast.error("Помилка видалення");
    }
  };

  const handleAddPromo = async (e) => {
    e.preventDefault();
    const code = newPromoCode.trim().toUpperCase();
    const discount = parseInt(newPromoDiscount);
    if (!code || isNaN(discount) || discount <= 0 || discount > 100) return toast.error("Введіть коректний код та знижку (1-100%)");
    try {
      await setDoc(doc(db, 'promos', code), { discount, createdAt: serverTimestamp() });
      toast.success(`Промокод ${code} створено!`);
      setNewPromoCode(''); setNewPromoDiscount(''); fetchData(); 
    } catch (error) { toast.error("Помилка створення промокоду"); }
  };

  const handleDeletePromo = async (promoId) => {
    try { await deleteDoc(doc(db, 'promos', promoId)); toast.success("Промокод видалено"); fetchData(); } 
    catch (error) { toast.error("Помилка видалення"); }
  };

  // === ЛОГІКА УПРАВЛІННЯ ФІЛЬМАМИ ===
  const handleEditMovieClick = (m) => {
    setEditingMovieId(m.id);
    setMovieForm({
      title: m.title || '',
      genre: m.genre || '',
      image: m.image || '',
      rating: m.rating || '16+',
      startDate: formatDateForInput(m.startDate),
      endDate: formatDateForInput(m.endDate),
      sessions: Array.isArray(m.sessions) ? m.sessions : []
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditMovie = () => {
    setEditingMovieId(null);
    setMovieForm({ title: '', genre: '', image: '', rating: '16+', startDate: '', endDate: '', sessions: ['18:00'] });
  };

  const handleDeleteMovieClick = async (id) => {
    if (!window.confirm("Увага! Видалити цей фільм з афіші?")) return;
    try {
      await deleteDoc(doc(db, 'movies', id));
      toast.success("Фільм видалено");
      fetchMovies();
    } catch (error) {
      toast.error("Помилка видалення");
    }
  };

  const handleMovieSubmit = async (e) => {
    e.preventDefault();
    if (!movieForm.sessions || movieForm.sessions.length === 0) return toast.error("Додайте хоча б один сеанс!");
    
    const sortedSessions = [...movieForm.sessions].sort();

    const movieData = {
      title: movieForm.title,
      genre: movieForm.genre,
      image: movieForm.image,
      rating: movieForm.rating,
      startDate: movieForm.startDate, 
      endDate: movieForm.endDate,
      sessions: sortedSessions,
    };

    try {
      if (editingMovieId) {
        await updateDoc(doc(db, 'movies', editingMovieId), movieData);
        toast.success("Фільм успішно оновлено!");
      } else {
        await addDoc(collection(db, 'movies'), movieData);
        toast.success("Фільм додано в афішу!");
      }
      handleCancelEditMovie();
      fetchMovies();
    } catch (error) {
      toast.error("Помилка збереження фільму");
    }
  };

  const handleSessionChange = (index, value) => {
    const newSessions = [...movieForm.sessions];
    newSessions[index] = value;
    setMovieForm({ ...movieForm, sessions: newSessions });
  };

  const addSessionTime = () => {
    const currentSessions = Array.isArray(movieForm.sessions) ? movieForm.sessions : [];
    setMovieForm({ ...movieForm, sessions: [...currentSessions, '12:00'] });
  };

  const removeSessionTime = (index) => {
    const newSessions = movieForm.sessions.filter((_, i) => i !== index);
    setMovieForm({ ...movieForm, sessions: newSessions });
  };

  const exportToCSV = () => {
    const headers = "Дата,Час,Клієнт,Телефон,Фільм/Деталі,Місця/Гості,Сума,Тип\n";
    let rows = "";
    if (activeTab === 'cinema') {
      rows = cinemaOrders.map(o => {
        const dateFmt = o.sessionDate && o.sessionDate.length === 8 ? `${o.sessionDate.slice(6,8)}.${o.sessionDate.slice(4,6)}.${o.sessionDate.slice(0,4)}` : o.sessionDate;
        return `${dateFmt},${o.sessionTime},${o.customerName},${o.customerPhone},${o.movieTitle},"${(o.seats||[]).join('-')}",${o.totalPrice},${o.source === 'cashier_sale' ? 'Каса' : 'Сайт'}`;
      }).join("\n");
    } else if (activeTab === 'resto') {
      rows = restoBookings.map(b => `${b.date},${b.time},${b.name},${b.phone},Бронь столика,${b.guests},0,Сайт`).join("\n");
    }
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.setAttribute("download", `moka_${activeTab}_report.csv`);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
    toast.success("Звіт завантажено!");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoginProcessing(true);
    try { await signInWithEmailAndPassword(auth, email, password); toast.success("Вхід виконано"); } 
    catch (error) { toast.error("Невірний логін або пароль!"); }
    setIsLoginProcessing(false);
  };

  const handleLogout = async () => { await signOut(auth); };

  // === ВИПРАВЛЕНО: ФІЛЬТРАЦІЯ АРХІВУ ===
  const activeCinemaOrders = cinemaOrders.filter(o => !isCinemaOrderPast(o.sessionDate, o.sessionTime));
  const archivedCinemaOrders = cinemaOrders.filter(o => isCinemaOrderPast(o.sessionDate, o.sessionTime));
  
  const activeRestoBookings = restoBookings.filter(b => !isRestoOrderPast(b.date, b.time));
  const archivedRestoBookings = restoBookings.filter(b => isRestoOrderPast(b.date, b.time));

  const displayedCinema = viewMode === 'active' ? activeCinemaOrders : archivedCinemaOrders;
  const displayedResto = viewMode === 'active' ? activeRestoBookings : archivedRestoBookings;

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const todayCinemaOrders = cinemaOrders.filter(o => {
    if (!o.createdAt) return false;
    const orderDate = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
    return orderDate >= startOfToday;
  });

  const dailyRevenue = todayCinemaOrders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);
  const dailyTickets = todayCinemaOrders.reduce((sum, order) => sum + (order.seats?.length || 0), 0);
  const dailyOnlineRevenue = todayCinemaOrders.filter(o => o.source !== 'cashier_sale').reduce((sum, order) => sum + (order.totalPrice || 0), 0);
  const dailyOfflineRevenue = todayCinemaOrders.filter(o => o.source === 'cashier_sale').reduce((sum, order) => sum + (order.totalPrice || 0), 0);

  if (isLoading) return <div className="h-screen w-full bg-[#232521] flex items-center justify-center"><Loader2 className="w-10 h-10 text-[#DFDACF] animate-spin" /></div>;

  if (!user) {
    return (
      <div className="h-screen w-full bg-[#232521] flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-[#DFDACF] p-8 md:p-12 rounded-[2rem] shadow-2xl w-full max-w-md">
          <h2 className="text-4xl font-handwritten text-[#A34A28] mb-6 text-center">MOKA Admin</h2>
          <div className="space-y-4">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-5 py-4 rounded-xl border-2 border-transparent focus:border-[#A34A28] outline-none font-bold" placeholder="Email" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-5 py-4 rounded-xl border-2 border-transparent focus:border-[#A34A28] outline-none font-bold" placeholder="Пароль" />
            <button type="submit" disabled={isLoginProcessing} className="w-full py-4 bg-[#A34A28] text-white rounded-xl font-black uppercase tracking-widest hover:bg-[#8f3c2a] transition-colors flex justify-center mt-4">
              {isLoginProcessing ? <Loader2 className="animate-spin" /> : 'Увійти'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#DFDACF] font-smooth p-4 md:p-8">
      <div className="max-w-7xl mx-auto flex justify-between items-center bg-white px-6 py-4 rounded-2xl shadow-sm mb-8 overflow-x-auto hide-scrollbar">
        <h1 className="text-2xl font-black text-[#232521] flex items-center gap-2 shrink-0 pr-4">MOKA <span className="text-[#A34A28]">DASHBOARD</span></h1>
        <button onClick={handleLogout} className="flex items-center gap-2 text-sm font-bold text-[#232521]/60 hover:text-red-500 transition-colors shrink-0">
          <LogOut size={18} /> Вийти
        </button>
      </div>

      <div className="max-w-7xl mx-auto flex flex-wrap gap-3 mb-6 items-center">
        <button onClick={() => setActiveTab('cinema')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-all ${activeTab === 'cinema' ? 'bg-[#A34A28] text-white shadow-md' : 'bg-white text-[#232521]/60 hover:bg-white/80'}`}>
          <Ticket size={16} /> Замовлення
        </button>
        <button onClick={() => setActiveTab('resto')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-all ${activeTab === 'resto' ? 'bg-[#A34A28] text-white shadow-md' : 'bg-white text-[#232521]/60 hover:bg-white/80'}`}>
          <Utensils size={16} /> Ресторан
        </button>
        <button onClick={() => setActiveTab('promos')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-all ${activeTab === 'promos' ? 'bg-[#A34A28] text-white shadow-md' : 'bg-white text-[#232521]/60 hover:bg-white/80'}`}>
          <Percent size={16} /> Промокоди
        </button>
        <button onClick={() => setActiveTab('movies')} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold uppercase tracking-widest text-xs transition-all ${activeTab === 'movies' ? 'bg-[#A34A28] text-white shadow-md' : 'bg-white text-[#232521]/60 hover:bg-white/80'}`}>
          <Film size={16} /> Фільми
        </button>

        <button onClick={() => setActiveTab('cashier')} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold uppercase tracking-widest text-xs transition-all md:ml-auto ${activeTab === 'cashier' ? 'bg-[#232521] text-white shadow-md' : 'bg-white text-[#232521] border-2 border-[#232521] hover:bg-gray-50'}`}>
          <MonitorPlay size={16} /> Каса (Офлайн)
        </button>
      </div>

      <div className="max-w-7xl mx-auto">

        {/* --- ВКЛАДКА УПРАВЛІННЯ ФІЛЬМАМИ (CMS) --- */}
        {activeTab === 'movies' && (
          <div className="bg-white rounded-3xl shadow-sm border border-white/50 overflow-hidden flex flex-col lg:flex-row min-h-[600px]">
            
            <div className="w-full lg:w-1/3 p-6 md:p-8 border-r border-gray-100 bg-[#DFDACF]/20 relative">
              {editingMovieId && (
                <button onClick={handleCancelEditMovie} className="absolute top-6 right-6 text-gray-400 hover:text-red-500 bg-white p-2 rounded-full shadow-sm">
                  <X size={16} />
                </button>
              )}
              <h2 className="text-xl font-black text-[#232521] mb-6 flex items-center gap-2">
                <Plus className="text-[#A34A28]"/> 
                {editingMovieId ? 'Редагувати фільм' : 'Новий фільм'}
              </h2>
              
              <form onSubmit={handleMovieSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Назва фільму</label>
                  <input type="text" required value={movieForm.title} onChange={e=>setMovieForm({...movieForm, title: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold text-sm" placeholder="Дюна: Частина друга" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Жанр</label>
                    <input type="text" required value={movieForm.genre} onChange={e=>setMovieForm({...movieForm, genre: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold text-sm" placeholder="Фантастика" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Вік</label>
                    <input type="text" required value={movieForm.rating} onChange={e=>setMovieForm({...movieForm, rating: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold text-sm" placeholder="16+" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Посилання на постер (URL)</label>
                  <input type="url" required value={movieForm.image} onChange={e=>setMovieForm({...movieForm, image: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-medium text-xs text-gray-600" placeholder="https://..." />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Дата початку</label>
                    <input type="date" required value={movieForm.startDate} onChange={e=>setMovieForm({...movieForm, startDate: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold text-sm" />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-1.5 block">Дата кінця</label>
                    <input type="date" required value={movieForm.endDate} onChange={e=>setMovieForm({...movieForm, endDate: e.target.value})} className="w-full p-3.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold text-sm" />
                  </div>
                </div>
                
                <div className="border-t border-gray-200 pt-4 mt-2">
                  <label className="text-[10px] uppercase font-black text-gray-500 mb-2 flex justify-between items-center">
                    <span>Сеанси (Час)</span>
                    <button type="button" onClick={addSessionTime} className="text-[#A34A28] hover:bg-[#A34A28]/10 px-2 py-1 rounded flex items-center gap-1"><Plus size={12}/> Додати</button>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(movieForm.sessions) && movieForm.sessions.map((session, index) => (
                      <div key={index} className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden focus-within:border-[#A34A28]">
                        <input type="time" required value={session} onChange={(e) => handleSessionChange(index, e.target.value)} className="p-2 outline-none font-bold text-sm w-[90px]" />
                        <button type="button" onClick={() => removeSessionTime(index)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50"><X size={14}/></button>
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className={`w-full mt-4 py-4 text-white rounded-xl font-black uppercase tracking-widest transition-colors ${editingMovieId ? 'bg-green-600 hover:bg-green-700 shadow-md' : 'bg-[#232521] hover:bg-[#A34A28]'}`}>
                  {editingMovieId ? 'Зберегти зміни' : 'Додати в афішу'}
                </button>
              </form>
            </div>

            <div className="w-full lg:w-2/3 p-6 md:p-8 bg-gray-50">
              <h2 className="text-xl font-black text-[#232521] mb-6 flex items-center gap-2"><Film className="text-[#A34A28]"/> Поточна Афіша</h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {movies.map(movie => (
                  <div key={movie.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex gap-4 relative group">
                    <img src={movie.image || ''} alt={movie.title || 'Постер'} className="w-20 h-28 object-cover rounded-xl shrink-0 border border-gray-100" />
                    <div className="flex-1 min-w-0 py-1">
                      <h3 className="font-black text-[#232521] truncate mb-1" title={movie.title}>{movie.title || 'Без назви'}</h3>
                      <p className="text-[10px] font-bold text-[#A34A28] uppercase mb-2">{movie.genre || 'Невідомо'} • {movie.rating || '0+'}</p>
                      
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-xs text-gray-600 font-medium">
                          {movie.startDate ? formatDateForInput(movie.startDate).slice(5).replace('-','.') : ''}
                          {' — '}
                          {movie.endDate ? formatDateForInput(movie.endDate).slice(5).replace('-','.') : ''}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(movie.sessions) && movie.sessions.map(s => <span key={s} className="text-[9px] bg-gray-100 text-gray-600 font-bold px-1.5 py-0.5 rounded">{s}</span>)}
                      </div>
                    </div>

                    <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditMovieClick(movie)} className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-colors shadow-sm text-[10px] font-bold uppercase">Ред.</button>
                      <button onClick={() => handleDeleteMovieClick(movie.id)} className="p-2 bg-red-100 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors shadow-sm"><Trash2 size={14}/></button>
                    </div>
                  </div>
                ))}
                {movies.length === 0 && <div className="col-span-2 text-center text-gray-400 py-10 font-bold">Афіша порожня</div>}
              </div>
            </div>
          </div>
        )}

        {/* --- ВКЛАДКА ПРОМОКОДІВ --- */}
        {activeTab === 'promos' && (
          <div className="bg-white rounded-3xl shadow-sm border border-white/50 overflow-hidden flex flex-col md:flex-row min-h-[500px]">
            <div className="w-full md:w-1/3 p-8 border-r border-gray-100 bg-[#DFDACF]/20">
              <h2 className="text-xl font-black text-[#232521] mb-6 flex items-center gap-2"><Plus className="text-[#A34A28]"/> Новий промокод</h2>
              <form onSubmit={handleAddPromo} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-black text-gray-500 mb-2 block">Код (напр. FRIDAY20)</label>
                  <input type="text" value={newPromoCode} onChange={(e)=>setNewPromoCode(e.target.value.toUpperCase())} required placeholder="MOKA10" className="w-full p-4 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold uppercase" />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-black text-gray-500 mb-2 block">Знижка (%)</label>
                  <input type="number" min="1" max="100" value={newPromoDiscount} onChange={(e)=>setNewPromoDiscount(e.target.value)} required placeholder="10" className="w-full p-4 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold" />
                </div>
                <button type="submit" className="w-full mt-4 py-4 bg-[#232521] text-white rounded-xl font-black uppercase tracking-widest hover:bg-[#A34A28] transition-colors">
                  Створити
                </button>
              </form>
            </div>

            <div className="w-full md:w-2/3 p-8">
              <h2 className="text-xl font-black text-[#232521] mb-6 flex items-center gap-2"><Percent className="text-[#A34A28]"/> Активні промокоди</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {promos.map(promo => (
                  <div key={promo.id} className="bg-gray-50 p-5 rounded-2xl border border-gray-100 flex justify-between items-center relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-2 h-full bg-[#A34A28]"></div>
                    <div className="pl-2">
                      <div className="text-xl font-black text-[#232521] tracking-wider">{promo.id}</div>
                      <div className="text-sm font-bold text-green-600">Знижка: -{promo.discount}%</div>
                    </div>
                    <button onClick={() => handleDeletePromo(promo.id)} className="p-3 bg-red-100 text-red-500 rounded-full hover:bg-red-500 hover:text-white transition-colors cursor-pointer">
                      <Trash2 size={16}/>
                    </button>
                  </div>
                ))}
                {promos.length === 0 && <div className="col-span-2 text-gray-400 font-bold text-center py-10">Промокоди ще не створені</div>}
              </div>
            </div>
          </div>
        )}
        
        {/* КАССА */}
        {activeTab === 'cashier' && (
          <div className="bg-white rounded-3xl shadow-sm border border-white/50 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
            <div className="w-full md:w-1/3 p-6 border-r border-gray-100 bg-[#DFDACF]/20">
              <h2 className="text-xl font-black text-[#232521] mb-6 flex items-center gap-2"><MonitorPlay className="text-[#A34A28]"/> Оберіть сеанс</h2>
              <div className="space-y-4 mb-6 max-h-[350px] overflow-y-auto pr-2 custom-scroll">
                {movies.map(movie => (
                  <div key={movie.id} onClick={() => handleMovieSelect(movie)} className={`p-3 rounded-2xl cursor-pointer border-2 transition-all flex gap-4 ${cashierState.movie?.id === movie.id ? 'border-[#A34A28] bg-white shadow-md' : 'border-transparent bg-white shadow-sm hover:border-gray-300'}`}>
                    <img src={movie.image} alt={movie.title} className="w-12 h-16 object-cover rounded-lg" />
                    <div>
                      <div className="font-bold text-[#232521] text-sm leading-tight mb-1">{movie.title}</div>
                      <div className="text-[10px] uppercase font-bold text-[#A34A28]">{movie.genre}</div>
                    </div>
                  </div>
                ))}
              </div>

              {cashierState.movie && (
                <div className="space-y-4 animate-fade-in-up">
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-2 block">Дата</label>
                    <select 
                      className="w-full p-3 rounded-xl border border-gray-200 font-bold text-sm outline-none focus:border-[#A34A28]"
                      value={cashierState.date ? cashierState.date.getTime() : ''}
                      onChange={(e) => setCashierState({...cashierState, date: new Date(Number(e.target.value))})}
                    >
                      {availableDates.map(d => (
                        <option key={d.getTime()} value={d.getTime()}>{getFullDateName(d)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-black text-gray-500 mb-2 block">Час сеансу</label>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(cashierState.movie.sessions) && cashierState.movie.sessions.map(session => {
                        const isPassed = isCinemaOrderPast(safeDateStr, session);
                        return (
                          <button 
                            key={session} 
                            disabled={isPassed}
                            onClick={() => setCashierState({...cashierState, session})}
                            className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-colors disabled:cursor-not-allowed
                              ${isPassed 
                                ? 'bg-gray-100 border-gray-100 text-gray-400 opacity-60' 
                                : cashierState.session === session 
                                  ? 'border-[#A34A28] bg-[#A34A28] text-white' 
                                  : 'border-gray-200 bg-white text-[#232521]/70 hover:border-[#A34A28]/50'
                              }`}
                          >
                            {session}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="w-full md:w-2/3 p-6 flex flex-col justify-between relative">
              {!cashierState.movie ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <Armchair size={48} className="mb-4 opacity-20"/>
                  <p className="font-bold">Оберіть фільм зліва, щоб відкрити схему залу</p>
                </div>
              ) : (
                <>
                  <div>
                    <div className="text-center mb-6">
                      <h3 className="text-[#A34A28] font-handwritten text-3xl mb-2">Екран</h3>
                      <div className="w-full max-w-[300px] mx-auto h-[3px] bg-gradient-to-r from-transparent via-[#232521]/20 to-transparent rounded-full"></div>
                    </div>
                    
                    <div className="flex flex-col gap-4 items-center min-w-max mx-auto overflow-x-auto pb-4">
                      {[...Array(6)].map((_, rowIndex) => (
                        <div key={rowIndex} className="flex gap-4 items-center">
                          <span className="text-xs text-[#232521]/40 font-black w-4 text-right">Р{rowIndex + 1}</span>
                          <div className="flex gap-3">
                            {[...Array(5)].map((_, colIndex) => {
                              const seatId = `${rowIndex + 1}-${colIndex + 1}`;
                              const isOccupied = occupiedSeats.includes(seatId);
                              const isSelected = selectedSeats.includes(seatId);
                              const isPassedSession = isCinemaOrderPast(safeDateStr, cashierState.session);
                              const isDisabled = isOccupied || isPassedSession;

                              return (
                                <button 
                                  key={seatId} 
                                  disabled={isDisabled} 
                                  onClick={() => toggleSeat(seatId)} 
                                  className={`w-11 h-11 flex items-center justify-center transition-all relative rounded-xl border-2 cursor-pointer disabled:cursor-not-allowed ${isDisabled ? 'bg-[#232521] border-[#232521] text-white/20 shadow-inner' : isSelected ? 'bg-[#A34A28] border-[#A34A28] text-white scale-110 shadow-md' : 'bg-white border-gray-200 text-gray-300 hover:border-[#A34A28]'}`}
                                >
                                  <Armchair size={18} strokeWidth={2.5} />
                                </button>
                              );
                            })}
                          </div>
                          <span className="text-xs text-[#232521]/40 font-black w-4 opacity-0 sm:opacity-100">Р{rowIndex + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 border-t border-gray-100 pt-6 bg-[#DFDACF]/20 p-6 rounded-3xl">
                    <div className="flex flex-col lg:flex-row justify-between gap-6">
                      <div className="flex-1">
                        <div className="text-[10px] uppercase font-black text-gray-400 mb-2">Обрані крісла:</div>
                        <div className="font-bold text-[#232521] text-lg max-w-[250px] break-words mb-2">
                          {selectedSeats.length > 0 ? selectedSeats.join(', ') : '—'}
                        </div>
                        {currentPrice > 0 && <div className="text-sm font-black text-[#232521]/60 mb-4">{selectedSeats.length} шт. × {currentPrice} ₴</div>}
                        
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={cashierPromoInput}
                            onChange={(e) => setCashierPromoInput(e.target.value.toUpperCase())}
                            placeholder="Промокод"
                            className="w-full p-2.5 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-white outline-none font-bold uppercase text-sm"
                          />
                          <button 
                            onClick={applyCashierPromo}
                            className="px-4 bg-[#232521] text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#A34A28] transition-colors"
                          >
                            OK
                          </button>
                        </div>
                        
                        <div className="text-3xl font-black text-[#A34A28] mt-4 border-t border-gray-200 pt-2 flex items-center gap-2">
                          {totalAmount} ₴ 
                          {appliedDiscount > 0 && <span className="text-sm bg-green-500 text-white px-2 py-1 rounded-md">-{appliedDiscount}%</span>}
                        </div>
                      </div>

                      <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                        <label className="text-[10px] uppercase font-black text-gray-400 mb-2 flex justify-between">
                          <span>Отримано готівки (₴)</span>
                          {totalAmount > 0 && (
                            <button 
                              type="button" 
                              onClick={() => setReceivedCash(String(totalAmount))}
                              className="text-[#A34A28] hover:text-[#8f3c2a] flex items-center gap-1"
                            >
                              <CheckCircle2 size={12}/> Без решти
                            </button>
                          )}
                        </label>
                        <input 
                          type="number" 
                          value={receivedCash} 
                          onChange={(e) => setReceivedCash(e.target.value)}
                          placeholder="Введіть суму..."
                          className="w-full p-3 rounded-xl border-2 border-transparent focus:border-[#A34A28] bg-gray-50 outline-none font-black text-xl mb-3"
                        />
                        <div className="flex justify-between items-center border-t border-gray-100 pt-3">
                          <span className="text-xs font-black uppercase text-gray-400">Здача:</span>
                          <span className={`text-2xl font-black ${change < 0 ? 'text-red-500' : 'text-green-600'}`}>
                            {receivedCash ? `${change} ₴` : '0 ₴'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={handleCashierSale}
                      disabled={selectedSeats.length === 0 || isSelling || (receivedCash && change < 0) || !safeDateStr}
                      className="w-full mt-6 py-4 bg-[#232521] text-white rounded-xl font-black uppercase tracking-widest hover:bg-[#A34A28] transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isSelling ? <Loader2 className="animate-spin" size={20}/> : <Ticket size={20}/>} Продати квитки
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* --- СТАТИСТИКА ТА ІСТОРІЯ --- */}
        {(activeTab === 'cinema' || activeTab === 'resto') && (
          <>
            {activeTab === 'cinema' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#A34A28]/10 flex items-center justify-center"><Wallet className="text-[#A34A28]" /></div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">Дохід за сьогодні</div>
                    <div className="text-2xl font-black text-[#232521]">{dailyRevenue} ₴</div>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#232521]/10 flex items-center justify-center"><Ticket className="text-[#232521]" /></div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-gray-400">Квитків за сьогодні</div>
                    <div className="text-2xl font-black text-[#232521]">{dailyTickets} шт.</div>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1"><CreditCard size={12}/> Сайт (Сьогодні)</span>
                    <span className="font-bold text-sm text-[#232521]">{dailyOnlineRevenue} ₴</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#A34A28] flex items-center gap-1"><Banknote size={12}/> Каса (Сьогодні)</span>
                    <span className="font-bold text-sm text-[#A34A28]">{dailyOfflineRevenue} ₴</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center mb-4 bg-white p-2 rounded-2xl shadow-sm">
              <div className="flex gap-2">
                <button 
                  onClick={() => setViewMode('active')} 
                  className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'active' ? 'bg-[#232521] text-[#DFDACF]' : 'text-gray-400 hover:bg-gray-50'}`}
                >
                  Майбутні сеанси
                </button>
                <button 
                  onClick={() => setViewMode('archive')} 
                  className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${viewMode === 'archive' ? 'bg-gray-200 text-gray-600' : 'text-gray-400 hover:bg-gray-50'}`}
                >
                  <Archive size={14} /> Архів
                </button>
              </div>
              
              <button 
                onClick={exportToCSV}
                className="px-5 py-2.5 bg-[#A34A28]/10 text-[#A34A28] rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#A34A28]/20 transition-all flex items-center gap-2 mr-2"
              >
                <Download size={14} /> Експорт у CSV
              </button>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-white/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-400 text-[10px] uppercase tracking-widest border-b border-gray-100">
                      <th className="px-6 py-4 font-black">Дата / Час</th>
                      <th className="px-6 py-4 font-black">Клієнт</th>
                      <th className="px-6 py-4 font-black">Контакт</th>
                      <th className="px-6 py-4 font-black">{activeTab === 'cinema' ? 'Фільм / Деталі' : 'Деталі'}</th>
                      {viewMode === 'archive' && <th className="px-6 py-4 font-black text-right">Дії</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    
                    {activeTab === 'cinema' && displayedCinema.map(order => (
                      <tr key={order.id} className={`transition-colors ${viewMode === 'archive' ? 'opacity-70' : ''} ${order.source === 'cashier_sale' ? 'bg-[#DFDACF]/10 hover:bg-[#DFDACF]/30' : 'hover:bg-gray-50'}`}>
                        <td className="px-6 py-4 border-l-4 border-transparent" style={{ borderLeftColor: order.source === 'cashier_sale' ? '#232521' : 'transparent' }}>
                          <div className="font-bold text-[#232521]">{order.sessionDate && order.sessionDate.length === 8 ? `${order.sessionDate.slice(6,8)}.${order.sessionDate.slice(4,6)}.${order.sessionDate.slice(0,4)}` : order.sessionDate}</div>
                          <div className="text-sm text-[#A34A28] font-black">{order.sessionTime}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-[#232521] flex items-center gap-2">
                            {order.customerName}
                            {order.source === 'cashier_sale' && <span className="bg-[#232521] text-white text-[9px] px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1"><Banknote size={10}/> Каса</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium">{order.customerPhone}</td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-[#232521] mb-1">{order.movieTitle}</div>
                          <div className="text-xs bg-gray-100 px-2 py-1 rounded-md inline-block font-bold">
                            Місця: {Array.isArray(order.seats) ? order.seats.join(', ') : '—'} <span className="text-[#A34A28]">({order.totalPrice} ₴)</span>
                          </div>
                        </td>
                        {viewMode === 'archive' && (
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => handleDeleteOrder(order.id, 'orders')} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                          </td>
                        )}
                      </tr>
                    ))}

                    {activeTab === 'resto' && displayedResto.map(booking => (
                      <tr key={booking.id} className={`hover:bg-gray-50 transition-colors ${viewMode === 'archive' ? 'opacity-70' : ''}`}>
                        <td className="px-6 py-4">
                          <div className="font-bold text-[#232521]">{booking.date}</div>
                          <div className="text-sm text-[#A34A28] font-black">{booking.time}</div>
                        </td>
                        <td className="px-6 py-4 font-bold text-[#232521]">{booking.name}</td>
                        <td className="px-6 py-4 text-sm font-medium">{booking.phone}</td>
                        <td className="px-6 py-4">
                          <div className="text-xs font-black uppercase tracking-widest bg-[#DFDACF] px-3 py-1.5 rounded-full inline-block">
                            Гостей: {booking.guests}
                          </div>
                        </td>
                        {viewMode === 'archive' && (
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => handleDeleteOrder(booking.id, 'restaurant_bookings')} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16}/></button>
                          </td>
                        )}
                      </tr>
                    ))}
                    
                    {((activeTab === 'cinema' && displayedCinema.length === 0) || (activeTab === 'resto' && displayedResto.length === 0)) && (
                      <tr><td colSpan="5" className="text-center py-12 text-gray-400 font-bold flex flex-col items-center"><Archive size={32} className="mb-2 opacity-20"/> У цій категорії порожньо</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}