import { useSearchParams } from 'react-router';
import { useYear } from '../../app/YearContext';
import { timeOf } from '../attendance/registerTime';

// The time of a list of work: day, week, month (at first) or other dates of the school year, in the address like the attendance register.
export default function useTime() {
  const { selected: year } = useYear();
  const [params, setParams] = useSearchParams();
  const time = timeOf(params, year);
  const set = (changes) =>
    setParams(
      (now) => {
        Object.entries(changes).forEach(([key, value]) => (value === null ? now.delete(key) : now.set(key, value)));
        return now;
      },
      { replace: true, preventScrollReset: true },
    );
  // For a link to another page with the same time.
  const query = new URLSearchParams(['period', 'day', 'month', 'from', 'to'].flatMap((k) => (params.get(k) ? [[k, params.get(k)]] : []))).toString();
  return { time, year, set, query: query && `?${query}` };
}
