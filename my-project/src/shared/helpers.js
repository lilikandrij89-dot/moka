export const generateDates = (daysCount) => {
  const dates = [];
  let current = new Date(); 
  for (let i = 0; i < daysCount; i++) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

export const getDatesForMovie = (movie) => {
  const dates = [];
  const today = new Date();
  today.setHours(0,0,0,0);
  const startTimestamp = typeof movie.startDate === 'string' ? new Date(movie.startDate).getTime() : movie.startDate.getTime();
  const endTimestamp = typeof movie.endDate === 'string' ? new Date(movie.endDate).getTime() : movie.endDate.getTime();

  let current = new Date(Math.max(today.getTime(), startTimestamp));
  const end = new Date(endTimestamp);
  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

export const isSessionPast = (sessionDate, sessionTime) => {
  if (!sessionDate || !sessionTime) return false;
  const now = new Date();
  const sDate = new Date(sessionDate);
  sDate.setHours(0,0,0,0);
  const today = new Date(now);
  today.setHours(0,0,0,0);

  if (sDate.getTime() === today.getTime()) {
    const [hours, minutes] = sessionTime.split(':').map(Number);
    const timeToCompare = new Date(now);
    timeToCompare.setHours(hours, minutes, 0, 0);
    return now > timeToCompare;
  }
  return sDate < today;
};

export const getWeekday = (date) => new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(date);
export const getMonthShort = (date) => new Intl.DateTimeFormat('uk-UA', { month: 'short' }).format(date);
export const getFullDateName = (date) => new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', weekday: 'long' }).format(date);