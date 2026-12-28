import { useState } from 'react';
import { Eye, EyeOff, Film, Globe, Pencil, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { buildMovieSeo, toDateInputValue } from '../../shared/helpers';

const INITIAL_FORM = {
  title: '',
  genre: '',
  image: '',
  trailerUrl: '',
  description: '',
  year: '',
  duration: '',
  rating: '16+',
  startDate: '',
  endDate: '',
  sessions: ['18:00'],
  isHidden: false,
  slug: '',
  seoTitle: '',
  seoDescription: '',
};

export default function MoviesTab({ movies, onSaveMovie, onDeleteMovie, onToggleHidden }) {
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const handleEditClick = (movie) => {
    setEditingMovieId(movie.id);
    setMovieForm({
      title: movie.title || '',
      genre: movie.genre || '',
      image: movie.image || '',
      trailerUrl: movie.trailerUrl || '',
      description: movie.description || '',
      year: movie.year ? String(movie.year) : '',
      duration: movie.duration || '',
      rating: movie.rating || '16+',
      startDate: toDateInputValue(movie.startDate),
      endDate: toDateInputValue(movie.endDate),
      sessions: Array.isArray(movie.sessions) && movie.sessions.length > 0 ? movie.sessions : ['18:00'],
      isHidden: Boolean(movie.isHidden),
      slug: movie.slug || '',
      seoTitle: movie.seoTitle || '',
      seoDescription: movie.seoDescription || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingMovieId(null);
    setMovieForm(INITIAL_FORM);
  };

  const handleSessionChange = (index, value) => {
    const next = [...movieForm.sessions];
    next[index] = value;
    setMovieForm((prev) => ({ ...prev, sessions: next }));
  };

  const addSessionTime = () => {
    setMovieForm((prev) => ({
      ...prev,
      sessions: [...(prev.sessions || []), '20:00'],
    }));
  };

  const removeSessionTime = (index) => {
    setMovieForm((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!movieForm.startDate || !movieForm.endDate) {
      toast.error('Вкажіть дати початку та завершення прокату');
      return;
    }
    if (movieForm.endDate < movieForm.startDate) {
      toast.error('Дата кінця не може бути раніше дати початку');
      return;
    }

    const uniqueSessions = Array.from(
      new Set((movieForm.sessions || []).map((s) => s.trim()).filter(Boolean))
    ).sort();

    if (uniqueSessions.length === 0) {
      toast.error('Додайте хоча б один сеанс');
      return;
    }

    setIsSaving(true);
    const baseMovie = {
      title: movieForm.title.trim(),
      genre: movieForm.genre.trim(),
      image: movieForm.image.trim(),
      trailerUrl: movieForm.trailerUrl.trim(),
      description: movieForm.description.trim(),
      year: movieForm.year.trim(),
      duration: movieForm.duration.trim(),
      rating: movieForm.rating.trim() || '0+',
      startDate: movieForm.startDate,
      endDate: movieForm.endDate,
      sessions: uniqueSessions,
      isHidden: Boolean(movieForm.isHidden),
      slug: movieForm.slug.trim(),
      seoTitle: movieForm.seoTitle.trim(),
      seoDescription: movieForm.seoDescription.trim(),
    };
    const autoSeo = buildMovieSeo(baseMovie);
    const ok = await onSaveMovie(editingMovieId, {
      ...baseMovie,
      slug: autoSeo.slug,
      seoTitle: autoSeo.seoTitle,
      seoDescription: autoSeo.seoDescription,
    });
    setIsSaving(false);

    if (ok) {
      handleCancelEdit();
    }
  };

  const seoPreview = buildMovieSeo(movieForm);

  return (
    <div className="bg-white rounded-3xl border border-[#232521]/8 overflow-hidden flex flex-col lg:flex-row min-h-[600px]">
      {/* Форма создания / редактирования */}
      <div className="w-full lg:w-[380px] shrink-0 p-6 border-b lg:border-b-0 lg:border-r border-[#232521]/8 bg-[#F6F2EB]/60 relative">
        {editingMovieId && (
          <button
            type="button"
            onClick={handleCancelEdit}
            aria-label="Скасувати редагування"
            className="absolute top-5 right-5 p-2 rounded-full bg-white text-[#5B5650] hover:text-red-600 shadow-sm cursor-pointer"
          >
            <X size={16} />
          </button>
        )}

        <h2 className="text-lg font-bold text-[#232521] mb-5 flex items-center gap-2">
          <Plus size={18} className="text-[#A34A28]" />
          {editingMovieId ? 'Редагувати фільм' : 'Новий фільм'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Назва фільму
            </label>
            <input
              type="text"
              required
              value={movieForm.title}
              onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
              placeholder="Дюна: Частина друга"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">Жанр</label>
              <input
                type="text"
                required
                value={movieForm.genre}
                onChange={(e) => setMovieForm({ ...movieForm, genre: e.target.value })}
                placeholder="Фантастика"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">Вік</label>
              <input
                type="text"
                required
                value={movieForm.rating}
                onChange={(e) => setMovieForm({ ...movieForm, rating: e.target.value })}
                placeholder="16+"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Посилання на постер (URL)
            </label>
            <input
              type="url"
              required
              value={movieForm.image}
              onChange={(e) => setMovieForm({ ...movieForm, image: e.target.value })}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-medium"
            />
            {movieForm.image && (
              <div className="mt-2 flex items-center gap-3 p-2 rounded-xl bg-white border border-[#232521]/10">
                <img
                  src={movieForm.image}
                  alt="Попередній перегляд постера"
                  className="w-12 h-16 object-cover rounded-lg bg-[#DFDACF]"
                />
                <span className="text-xs text-[#5B5650]">Попередній перегляд постера</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Трейлер YouTube (необов’язково)
            </label>
            <input
              type="url"
              value={movieForm.trailerUrl}
              onChange={(e) => setMovieForm({ ...movieForm, trailerUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Рік (необов’язково)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={movieForm.year}
                onChange={(e) => setMovieForm({ ...movieForm, year: e.target.value.replace(/\D/g, '') })}
                placeholder="2026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Тривалість
              </label>
              <input
                type="text"
                value={movieForm.duration}
                onChange={(e) => setMovieForm({ ...movieForm, duration: e.target.value })}
                placeholder="118 хв"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Опис фільму для сторінки та Google
            </label>
            <textarea
              rows={3}
              value={movieForm.description}
              onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })}
              placeholder="Короткий синопсис сюжету..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-medium resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Початок прокату
              </label>
              <input
                type="date"
                required
                value={movieForm.startDate}
                onChange={(e) => setMovieForm({ ...movieForm, startDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                Кінець прокату
              </label>
              <input
                type="date"
                required
                value={movieForm.endDate}
                onChange={(e) => setMovieForm({ ...movieForm, endDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#232521]/10">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#5B5650]">Сеанси (час)</label>
              <button
                type="button"
                onClick={addSessionTime}
                className="text-xs font-semibold text-[#A34A28] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Додати час
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(movieForm.sessions || []).map((session, index) => (
                <div
                  key={index}
                  className="flex items-center bg-white border border-[#232521]/15 rounded-lg overflow-hidden"
                >
                  <input
                    type="time"
                    required
                    value={session}
                    onChange={(e) => handleSessionChange(index, e.target.value)}
                    className="px-2 py-1.5 text-base sm:text-sm font-semibold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removeSessionTime(index)}
                    aria-label="Прибрати сеанс"
                    className="p-2 text-[#5B5650] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#232521]/10 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#232521]">
              <Globe size={14} className="text-[#A34A28]" />
              Автоматичне SEO для Google
            </div>

            <div className="p-3 rounded-xl bg-white border border-[#232521]/10 space-y-0.5">
              <p className="text-[10px] text-emerald-700 font-medium truncate">
                moka-complex.pages.dev/cinema/film/{seoPreview.slug}
              </p>
              <p className="text-xs font-bold text-[#1a0dab] leading-snug line-clamp-1">
                {seoPreview.seoTitle}
              </p>
              <p className="text-[11px] text-[#5B5650] leading-snug line-clamp-2">
                {seoPreview.seoDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <input
                type="text"
                value={movieForm.slug}
                onChange={(e) => setMovieForm({ ...movieForm, slug: e.target.value })}
                placeholder={`Slug (авто: ${seoPreview.slug})`}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#232521]/12 focus:border-[#A34A28] text-base sm:text-xs font-medium"
              />
              <input
                type="text"
                value={movieForm.seoTitle}
                onChange={(e) => setMovieForm({ ...movieForm, seoTitle: e.target.value })}
                placeholder="SEO Title (генерується автоматично)"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#232521]/12 focus:border-[#A34A28] text-base sm:text-xs font-medium"
              />
              <input
                type="text"
                value={movieForm.seoDescription}
                onChange={(e) => setMovieForm({ ...movieForm, seoDescription: e.target.value })}
                placeholder="SEO Description (генерується автоматично)"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#232521]/12 focus:border-[#A34A28] text-base sm:text-xs font-medium"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-[#232521] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={movieForm.isHidden}
              onChange={(e) => setMovieForm({ ...movieForm, isHidden: e.target.checked })}
              className="w-4 h-4 accent-[#A34A28] rounded"
            />
            Приховати фільм на сайті (чернетка)
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className={`w-full py-3.5 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
              editingMovieId
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-[#232521] hover:bg-[#A34A28]'
            }`}
          >
            {editingMovieId ? 'Зберегти зміни' : 'Додати в афішу'}
          </button>
        </form>
      </div>

      {/* Список текущей афиши */}
      <div className="flex-1 p-6 bg-white">
        <h2 className="text-lg font-bold text-[#232521] mb-5 flex items-center gap-2">
          <Film size={18} className="text-[#A34A28]" /> Поточна афіша ({movies.length})
        </h2>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {movies.map((movie) => (
            <div
              key={movie.id}
              className={`p-4 rounded-2xl border flex gap-4 transition-colors ${
                movie.isHidden
                  ? 'bg-[#F6F2EB]/40 border-dashed border-[#232521]/20 opacity-75'
                  : 'bg-[#F6F2EB]/50 border-[#232521]/8'
              }`}
            >
              <img
                src={movie.image || ''}
                alt={movie.title || 'Постер'}
                className="w-20 h-28 object-cover rounded-xl shrink-0 bg-[#DFDACF]"
              />
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#232521] truncate" title={movie.title}>
                      {movie.title || 'Без назви'}
                    </h3>
                    <p className="text-xs font-medium text-[#A34A28] mt-0.5">
                      {movie.genre || '—'} · {movie.rating || '0+'}
                    </p>
                  </div>
                  {movie.isHidden && (
                    <span className="px-2 py-0.5 rounded-md bg-[#232521]/10 text-[#5B5650] text-[11px] font-semibold shrink-0">
                      Приховано
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#5B5650] tabular-nums mt-1.5">
                  {toDateInputValue(movie.startDate)} — {toDateInputValue(movie.endDate)}
                </p>

                <div className="flex flex-wrap gap-1 mt-2">
                  {(movie.sessions || []).map((s) => (
                    <span
                      key={s}
                      className="text-xs bg-white border border-[#232521]/10 text-[#232521] font-medium px-2 py-0.5 rounded-md tabular-nums"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                {/* Кнопки всегда видны (работают на планшетах и телефонах) */}
                <div className="mt-auto pt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditClick(movie)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#232521]/12 text-xs font-semibold text-[#232521] hover:border-[#A34A28] hover:text-[#A34A28] transition-colors cursor-pointer"
                  >
                    <Pencil size={12} /> Редагувати
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHidden(movie)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#232521]/12 text-xs font-semibold text-[#5B5650] hover:text-[#232521] transition-colors cursor-pointer"
                    title={movie.isHidden ? 'Показати на сайті' : 'Приховати з сайту'}
                  >
                    {movie.isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                    {movie.isHidden ? 'Показати' : 'Приховати'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMovie(movie.id)}
                    aria-label="Видалити фільм"
                    className="ml-auto p-1.5 rounded-lg text-red-600 bg-red-50 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {movies.length === 0 && (
            <div className="col-span-full text-center text-[#5B5650] py-12 text-sm font-medium">
              Афіша порожня — додайте перший фільм зліва
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
