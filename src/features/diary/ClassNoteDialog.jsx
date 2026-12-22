import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useAction } from '../../shared/hooks/useNotify';
import { useSections } from '../../shared/components/SectionSelect';
import { todayISO } from '../../shared/utils/format';
import NoteDialog from './NoteDialog';

export default function ClassNoteDialog({ section, date: initialDate, onClose }) {
  const { t } = useTranslation();
  const { me } = useAuth();
  const run = useAction();
  const { sections } = useSections();
  const subjects = sections.find((s) => s.id === Number(section.id))?.Subjects || [];
  const [date, setDate] = useState(initialDate || todayISO());
  const q = useGet(date ? `/diary/sections/${section.id}` : null, { from: date, to: date });
  const save = useSend((fd) => api.put(`/diary/sections/${section.id}/${date}`, fd), { invalidate: ['/diary'] });
  return (
    <NoteDialog
      title={t('diary.classNoteTitle', { name: section.name })}
      label={t('diary.notePlaceholder')}
      subjects={subjects}
      date={date}
      onDate={setDate}
      entry={q.data?.data.find((e) => e.createdBy === me.id)}
      loading={q.isLoading}
      onClose={onClose}
      onSubmit={(fd) => run(() => save.mutateAsync(fd), t('diary.saved'))}
    />
  );
}
