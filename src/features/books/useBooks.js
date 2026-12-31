import { useGet } from '../../api/hooks';

export const useBooks = (sectionId) => useGet('/books', sectionId ? { sectionId } : undefined);
// One book. Without internet the list of all books knows it, too.
export function useBook(id) {
  const q = useGet(`/books/${id}`, undefined, { staleTime: 600000 });
  const all = useBooks();
  const known = all.data?.data.find((b) => b.id === id);
  return { ...q, book: q.data?.data ?? known, isPending: q.isPending || (q.isError && all.isPending) };
}
export const megabytes = (bytes) => Math.max(1, Math.round(bytes / 1048576));

// Where somebody stopped reading, on this phone.
const KEY = (id) => `book-page.${id}`;
export const lastPage = (id) => Number(localStorage.getItem(KEY(id))) || 1;
export const rememberPage = (id, n) => localStorage.setItem(KEY(id), n);
