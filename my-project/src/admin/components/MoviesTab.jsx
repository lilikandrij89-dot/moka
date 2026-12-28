import { useState } from 'react';
import { Eye, EyeOff, Film, Pencil, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { toDateInputValue } from '../../shared/helpers';

const INITIAL_FORM = {
  title: '',
  genre: '',
  image: '',
  trailerUrl: '',
  rating: '16+',
  startDate: '',
  endDate: '',
  sessions: ['18:00'],
  isHidden: false,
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
      rating: movie.rating || '16+',
      startDate: toDateInputValue(movie.startDate),
      endDate: toDateInputValue(movie.endDate),
      sessions: Array.isArray(movie.sessions) && movie.sessions.length > 0 ? movie.sessions : ['18:00'],
      isHidden: Boolean(movie.isHidden),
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
    const ok = await onSaveMovie(editingMovieId, {
      title: movieForm.title.trim(),
      genre: movieForm.genre.trim(),
      image: movieForm.image.trim(),
      trailerUrl: movieForm.trailerUrl.trim(),
      rating: movieForm.rating.trim() || '0+',
      startDate: movieForm.startDate,
      endDate: movieForm.endDate,
      sessions: uniqueSessions,
      isHidden: Boolean(movieForm.isHidden),
    });
    setIsSaving(false);

    if (ok) {
      handleCancelEdit();
    }
  };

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
