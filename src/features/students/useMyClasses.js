import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';

// Teachers may change only the children of the classes they teach; the server refuses the rest. Screens use this to
// offer only what will work: const { mine } = useMyClasses(); mine(classSectionId) → true / false.
export default function useMyClasses() {
  const { role } = useAuth();
  const teacher = role === 'teacher';
  const q = useGet(teacher ? '/today' : null);
  const ids = (q.data?.data.sections || []).map((s) => s.id);
  // Not known (offline): offer everything, the server decides.
  const unknown = !teacher || (q.isError && !q.data);
  // `none`: a teacher to whom no class was given yet.
  return { ids, none: Boolean(teacher && q.data && !ids.length), loading: q.isLoading, mine: (sectionId) => unknown || ids.includes(sectionId) };
}
