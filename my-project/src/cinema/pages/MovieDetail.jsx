import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  MapPin,
  Play,
  Share2,
  Ticket,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '../../shared/firebase';
import { COLORS, CONTACTS, enrichMovieMeta } from '../../shared/data';
import {
  buildMovieSeo,
  clearMovieJsonLd,
  extractYouTubeId,
  formatCompactDate,
  getDatesForMovie,
  getMonthShort,
  getWeekday,
  isMovieActiveOnDate,
  parseLocalDate,
  toDateInputValue,
  toSessionDateKey,
  updateMoviePageMeta,
} from '../../shared/helpers';
import { getTicketPrice, HALL_CONFIG } from '../../shared/pricing';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import ModalShell from '../../shared/components/ModalShell';

const isMovie3D = (movie) =>
  Boolean(
    movie?.is3D ||
      String(movie?.format || '').toUpperCase().includes('3D') ||
      String(movie?.genre || '').toUpperCase().includes('3D') ||
      String(movie?.description || '').toUpperCase().includes('3D')
  );

export default function MovieDetail() {
  const { movieId } = useParams();
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTrailer, setActiveTrailer] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, 'movies'));
        if (!active) return;
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              startDate: parseLocalDate(data.startDate) || new Date(),
              endDate: parseLocalDate(data.endDate) || new Date(),
              sessions: Array.isArray(data.sessions) ? data.sessions : [],
            };
          })
          .filter((m) => !m.isHidden);
        setMovies(list);
      } catch (err) {
        console.error('Movie load error:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      clearMovieJsonLd();
    };
  }, []);

  const movie = useMemo(() => {
    if (!movieId) return null;
    const found =
      movies.find((m) => m.id === movieId || m.slug === movieId || buildMovieSeo(m).slug === movieId) ||
      null;
    return found ? enrichMovieMeta(found) : null;
  }, [movies, movieId]);

  const otherMovies = useMemo(() => {
    const today = new Date();
    return movies
      .filter((m) => m.id !== movie?.id && isMovieActiveOnDate(m, today))
      .slice(0, 4);
  }, [movies, movie]);

  const availableDates = useMemo(() => getDatesForMovie(movie).slice(0, 7), [movie]);
  const [selectedDate, setSelectedDate] = useState(null);
  const activeDate = selectedDate && availableDates.some((d) => d.getTime() === selectedDate.getTime())
    ? selectedDate
    : availableDates[0] || new Date();

  // Автоматическая SEO-оптимизация + Movie & ScreeningEvent JSON-LD при открытии страницы фильма
  useEffect(() => {
    if (!movie) return undefined;
    const { slug, seoTitle, seoDescription } = buildMovieSeo(movie);
    const origin = (import.meta.env.VITE_SITE_URL || 'https://moka-complex.pages.dev').replace(/\/+$/, '');
    const path = `/cinema/film/${slug}`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Movie',
      name: movie.title,
      image: movie.image,
      description: movie.description || seoDescription,
      genre: movie.genre,
      contentRating: movie.rating || undefined,
      datePublished: movie.year ? String(movie.year) : undefined,
      url: `${origin}${path}`,
      potentialAction: {
        '@type': 'WatchAction',
        target: `${origin}${path}`,
      },
      ...(movie.sessions?.length > 0 && {
        releasedEvent: {
          '@type': 'ScreeningEvent',
          name: `${movie.title} — MOKA Cinema`,
          startDate: `${toDateInputValue(movie.startDate)}T${movie.sessions[0]}:00+02:00`,
          location: {
            '@type': 'MovieTheater',
            name: 'MOKA Cinema',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'ТРЦ «Mary-Gio», вул. Центральна, 156',
              addressLocality: 'Маршинці',
              addressRegion: 'Чернівецька область',
              addressCountry: 'UA',
            },
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'UAH',
            lowPrice: 120,
            highPrice: 175,
            url: `${origin}${path}`,
          },
        },
      }),
    };

    updateMoviePageMeta({
      title: seoTitle,
      description: seoDescription,
      image: movie.image,
      pathname: path,
      jsonLd,
    });

    return () => clearMovieJsonLd();
  }, [movie]);

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: movie?.title || 'MOKA Cinema', url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success('Посилання на фільм скопійовано');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Не вдалося скопіювати посилання');
    }
  };

  const handleBookSession = (sessionTime) => {
    if (!movie) return;
    const dateKey = toSessionDateKey(activeDate);
    navigate(`/cinema?movie=${encodeURIComponent(movie.id)}&date=${dateKey}&session=${encodeURIComponent(sessionTime)}`);
  };

  const trailerId = movie ? extractYouTubeId(movie.trailerUrl) : null;
  const movie3D = movie ? isMovie3D(movie) : false;

  return (
    <div
      className="min-h-screen font-smooth flex flex-col"
      style={{ backgroundColor: COLORS.dark, color: COLORS.beige }}
    >
      {/* Компактна шапка сторінки фільму */}
      <header className="sticky top-0 z-40 bg-[#232521]/95 backdrop-blur-md border-b border-[#DFDACF]/12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            to="/cinema"
            className="tactile min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#DFDACF] hover:text-[#D97952] transition-colors"
          >
            <ArrowLeft size={17} /> До афіші
          </Link>

          <div className="hidden sm:block">
            <Logo dark onClick={() => navigate('/cinema')} />
          </div>

          <div className="inline-flex items-center p-0.5 rounded-full bg-[#DFDACF]/10 border border-[#DFDACF]/18">
            <Link
              to="/restaurant"
              className="px-3 py-1.5 rounded-full text-[11px] font-extrabold text-[#DFDACF]/75 hover:text-white"
            >
              Ресторан
            </Link>
            <Link
              to="/cinema"
              className="px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-[#DFDACF] text-[#232521]"
            >
              Кіно
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-12">
        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#DFDACF]">
            <Loader2 size={36} className="animate-spin text-[#D97952]" />
            <span className="text-xs uppercase font-bold tracking-widest">Завантажуємо фільм...</span>
          </div>
        ) : !movie ? (
          <div className="py-24 text-center space-y-4">
            <h1 className="text-3xl font-extrabold text-white">Фільм не знайдено</h1>
            <p className="text-sm text-[#DFDACF]/75">
              Можливо, прокат уже завершився або посилання застаріло.
            </p>
            <Link
              to="/cinema"
              className="tactile inline-flex items-center gap-2 min-h-[48px] px-7 py-3 rounded-full bg-[#A34A28] text-white text-sm font-extrabold"
            >
              <ArrowLeft size={16} /> Повернутися до афіші
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-start">
              {/* Повний вертикальний постер 2:3 */}
              <div className="md:col-span-4 lg:col-span-4">
                <div className="relative aspect-[2/3] max-w-[320px] md:max-w-none mx-auto rounded-[2rem] overflow-hidden border-4 border-[#DFDACF]/15 shadow-2xl bg-[#1C1E1A]">
                  <img
                    src={movie.image}
                    alt={`Постер до фільму ${movie.title}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    {movie.rating && (
                      <span className="bg-[#232521]/90 text-[#DFDACF] px-2.5 py-1 rounded-lg text-xs font-extrabold border border-[#DFDACF]/20">
                        {movie.rating}
                      </span>
                    )}
                    {movie3D && (
                      <span className="bg-[#A34A28] text-white px-2.5 py-1 rounded-lg text-xs font-extrabold">
                        3D
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Інформація про фільм + розклад */}
              <div className="md:col-span-8 space-y-6">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#D97952] mb-2">
                    MOKA Cinema · Камерний зал на {HALL_CONFIG.totalSeats} крісел
                  </p>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white leading-tight">
                    {movie.title}
                  </h1>
                  {movie.originalTitle && (
                    <p className="text-sm font-semibold text-[#DFDACF]/60 mt-1">
                      {movie.originalTitle}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm font-semibold text-[#DFDACF]/80">
                    <span>{movie.genre}</span>
                    {movie.year && <span className="tabular-nums">{movie.year}</span>}
                    {movie.duration && <span className="tabular-nums">{movie.duration}</span>}
                    <span className="inline-flex items-center gap-1.5 tabular-nums text-[#DFDACF]/90">
                      <CalendarDays size={14} className="text-[#D97952] shrink-0" />
                      {formatCompactDate(toDateInputValue(movie.startDate))} —{' '}
                      {formatCompactDate(toDateInputValue(movie.endDate))}
                    </span>
                  </div>
                </div>

                {movie.description ? (
                  <p className="text-sm sm:text-base text-[#DFDACF]/85 leading-relaxed max-w-[64ch]">
                    {movie.description}
                  </p>
                ) : (
                  <p className="text-sm sm:text-base text-[#DFDACF]/75 leading-relaxed max-w-[60ch]">
                    Дивіться «{movie.title}» у камерному залі MOKA Cinema в с. Маршинці (ТРЦ «Mary-Gio»).
                    Онлайн-бронювання до 6 місць без передоплати — оплата на касі перед сеансом.
                  </p>
                )}

                <div className="flex flex-wrap gap-2.5">
                  {trailerId && (
                    <button
                      type="button"
                      onClick={() => setActiveTrailer({ title: movie.title, videoId: trailerId })}
                      className="tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                    >
                      <Play size={15} fill="currentColor" /> Дивитись трейлер
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleShare}
                    className="tactile min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#DFDACF]/12 hover:bg-[#DFDACF]/20 border border-[#DFDACF]/25 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                  >
                    {copiedLink ? <Check size={15} /> : <Share2 size={15} />}
                    {copiedLink ? 'Посилання скопійовано' : 'Поділитися фільмом'}
                  </button>
                </div>

                {/* Вибір дати та сеансу */}
                <div className="bg-[#DFDACF]/[0.06] border border-[#DFDACF]/15 rounded-3xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                      <Ticket size={18} className="text-[#D97952]" /> Обрати сеанс
                    </h2>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#DFDACF]/75">
                      <MapPin size={13} className="text-[#D97952]" /> ТРЦ «Mary-Gio», Маршинці
                    </span>
                  </div>

                  {availableDates.length > 0 ? (
                    <>
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                        {availableDates.map((d) => {
                          const selected = d.getTime() === activeDate.getTime();
                          return (
                            <button
                              key={d.getTime()}
                              type="button"
                              onClick={() => setSelectedDate(d)}
                              className={`tactile shrink-0 min-w-[78px] min-h-[52px] px-3 py-2 rounded-2xl border text-center cursor-pointer ${
                                selected
                                  ? 'bg-[#DFDACF] border-[#DFDACF] text-[#232521]'
                                  : 'bg-[#DFDACF]/6 border-[#DFDACF]/18 text-[#DFDACF] hover:border-[#D97952]'
                              }`}
                            >
                              <span className="block text-[11px] font-semibold opacity-80 capitalize">
                                {getWeekday(d)}
                              </span>
                              <span className="block text-sm font-extrabold tabular-nums">
                                {d.getDate()} {getMonthShort(d)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        {movie.sessions.map((session) => (
                          <button
                            key={session}
                            type="button"
                            onClick={() => handleBookSession(session)}
                            className="tactile min-h-[48px] px-5 py-2.5 rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold inline-flex items-center gap-2.5 tabular-nums cursor-pointer shadow-md"
                          >
                            <Clock size={15} /> {session}
                            <span className="px-2 py-0.5 rounded-lg bg-white/18 text-xs">
                              {getTicketPrice(activeDate, session)} ₴
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-[#DFDACF]/75">
                      На найближчі дні активних сеансів немає. Зателефонуйте{' '}
                      <a href={CONTACTS.cinemaPhoneHref} className="text-[#D97952] font-bold underline">
                        {CONTACTS.cinemaPhoneDisplay}
                      </a>
                      .
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Ще в прокаті */}
            {otherMovies.length > 0 && (
              <section className="mt-14 pt-10 border-t border-[#DFDACF]/15">
                <h2 className="text-2xl font-extrabold text-white mb-6">Ще в прокаті</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {otherMovies.map((item) => {
                    const itemSlug = buildMovieSeo(item).slug;
                    return (
                      <Link
                        key={item.id}
                        to={`/cinema/film/${itemSlug}`}
                        className="group bg-[#DFDACF]/[0.05] rounded-2xl overflow-hidden border border-[#DFDACF]/15 hover:border-[#D97952]/70 transition-colors"
                      >
                        <div className="aspect-[2/3] overflow-hidden bg-[#1C1E1A]">
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                          />
                        </div>
                        <div className="p-3">
                          <h3 className="text-sm font-extrabold text-white line-clamp-2">
                            {item.title}
                          </h3>
                          <p className="text-[11px] text-[#DFDACF]/65 mt-0.5 line-clamp-1">
                            {item.genre}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <div className="bg-[#DFDACF] text-[#232521] rounded-t-[2.25rem] md:rounded-t-[3.5rem] mt-10">
        <Footer scrollToTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
      </div>

      <ModalShell
        isOpen={Boolean(activeTrailer)}
        onClose={() => setActiveTrailer(null)}
        title={activeTrailer ? `Трейлер: ${activeTrailer.title}` : 'Трейлер'}
        maxWidthClass="max-w-3xl"
        panelClassName="!bg-[#232521] !border-[#DFDACF]/20"
      >
        {activeTrailer && (
          <div className="p-3 sm:p-5 space-y-3">
            <h3 className="text-base sm:text-lg font-extrabold text-[#DFDACF] pr-12 truncate">
              {activeTrailer.title}
            </h3>
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeTrailer.videoId}?autoplay=1&rel=0`}
                title={`Трейлер ${activeTrailer.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
