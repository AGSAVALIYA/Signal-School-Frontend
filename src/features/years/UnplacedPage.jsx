import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { BottomBar } from '../../shared/components/pieces';
import { EmptyState, ErrorState, PageHeader, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDate } from '../../shared/utils/format';
import PromotionStep from './PromotionStep';
import { fromUnplaced, withoutClass } from './plan';

function Choose({ year, data, onSave, saving }) {
  const { t } = useTranslation();
  const [start] = useState(() => fromUnplaced(data));
  const [plan, setPlan] = useState(start);
  const [done, setDone] = useState(false);
  useUnsaved(plan !== start && !done);
  const missing = new Set(withoutClass(plan.promotions, plan.sections));
  const ready = plan.promotions.filter((p) => !missing.has(p));
  const save = async () => {
    setDone(true); // the page is left after the save, and that is no loss
    const ok = await onSave(
      ready.map((p) => ({
        enrollmentId: p.enrollmentId,
        action: p.action,
        targetSectionId: p.targetKey ? Number(p.targetKey) : null,
        reason: p.reason || null,
      })),
    );
    if (!ok) setDone(false);
  };
  return (
    <>
      <PromotionStep
        plan={plan}
        setPlan={setPlan}
        help={t(year.status === 'planned' ? 'years.childrenPlanned' : 'years.childrenHelp', { name: year.name, date: fmtDate(year.startDate) })}
      />
      <BottomBar sx={{ mt: 3 }}>
        <Button variant="contained" size="large" disabled={!ready.length || saving} onClick={save} sx={{ flex: 1, maxWidth: 420 }}>
          {saving ? t('common.saving') : t('years.saveClasses', { count: ready.length })}
        </Button>
      </BottomBar>
    </>
  );
}

// Children who are at the school but in no class of a year: who came after the new year was prepared and has no clear next
// class, or was forgotten. The same choices as in the new-year wizard, child by child; those still open can wait.
export default function UnplacedPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const run = useAction();
  const { years } = useYear();
  const year = years.find((y) => y.id === Number(id));
  const q = useGet(year ? `/academic-years/${id}/unplaced` : null);
  const save = useSend((items) => api.post(`/academic-years/${id}/promotions`, { items }), { invalidate: ['/'] });
  const saveAll = async (items) => {
    const ok = await run(() => save.mutateAsync(items), t('common.saved'));
    if (ok) navigate('/years', { replace: true });
    return ok;
  };
  return (
    <>
      <PageHeader back="/years" title={t('years.childrenTitle')} subtitle={year?.name} />
      {years.length > 0 && !year && <ErrorState error={{ code: 'NOT_FOUND' }} />}
      <Query q={q} loading={years.length > 0 && !year ? <span /> : undefined}>
        {({ data }) =>
          data.promotions.length ? (
            <Choose key={data.promotions.map((p) => p.enrollmentId).join()} year={year} data={data} onSave={saveAll} saving={save.isPending} />
          ) : (
            <EmptyState icon="students" title={t('years.childrenNone')} />
          )
        }
      </Query>
    </>
  );
}
