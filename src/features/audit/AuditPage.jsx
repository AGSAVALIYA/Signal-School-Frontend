import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import DataTable from '../../shared/components/DataTable';
import { Row, Rows } from '../../shared/components/pieces';
import useDesktop from '../../shared/hooks/useDesktop';
import { fmtDateTime } from '../../shared/utils/format';
import { auditDetail } from './detail';

const PAGE = 50;
// Kinds of change shown to the principal → action prefixes understood by GET /audit?areas=
const AREAS = {
  attendance: ['attendance'],
  students: ['student'],
  teaching: ['syllabus', 'marks', 'diary', 'work'],
  health: ['health'],
  staff: ['user', 'assignment', 'role', 'machine'],
  years: ['year'],
  setup: ['school', 'organization', 'section', 'subject', 'grade', 'activity', 'holiday'],
};

export default function AuditPage() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const [userId, setUserId] = useState('');
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);
  const staff = useGet('/users');
  const q = useGet(
    '/audit',
    { pageSize: PAGE, page, userId: userId || undefined, areas: area ? AREAS[area].join(',') : undefined },
    { placeholderData: keepPreviousData },
  );
  const turn = (to) => {
    setPage(to);
    window.scrollTo({ top: 0 });
  };
  const filter = (set) => (e) => {
    set(e.target.value);
    setPage(1);
  };
  return (
    <>
      <PageHeader title={t('nav.audit')} subtitle={t('audit.subtitle')} />
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, mb: 2 }}>
        <TextField
          select
          label={t('audit.person')}
          value={userId}
          onChange={filter(setUserId)}
          sx={{ maxWidth: { sm: 280 } }}
          slotProps={{ select: { displayEmpty: true } }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {(staff.data?.data || []).map((u) => (
            <MenuItem key={u.id} value={u.id}>
              {u.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label={t('audit.area')}
          value={area}
          onChange={filter(setArea)}
          sx={{ maxWidth: { sm: 280 } }}
          slotProps={{ select: { displayEmpty: true } }}
        >
          <MenuItem value="">{t('common.all')}</MenuItem>
          {Object.keys(AREAS).map((k) => (
            <MenuItem key={k} value={k}>
              {t(`audit.areas.${k}`)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      <Query q={q}>
        {({ data, meta }) => {
          const pages = Math.max(1, Math.ceil(meta.total / PAGE));
          return data.length ? (
            <>
              {desktop ? (
                <DataTable
                  label={t('nav.audit')}
                  rows={data}
                  columns={[
                    { key: 'when', title: t('audit.when'), short: true, quiet: true, cell: (l) => fmtDateTime(l.createdAt) },
                    { key: 'who', title: t('audit.person'), cell: (l) => l.User?.name },
                    { key: 'what', title: t('audit.what'), cell: (l) => <b>{t(`audit.actions.${l.action}`, { defaultValue: l.action })}</b> },
                    { key: 'details', title: t('audit.details'), cell: (l) => auditDetail(t, l) },
                  ]}
                />
              ) : (
                <Rows>
                  {data.map((l) => (
                    <Row
                      key={l.id}
                      title={t(`audit.actions.${l.action}`, { defaultValue: l.action })}
                      detail={[auditDetail(t, l), l.User?.name, fmtDateTime(l.createdAt)].filter(Boolean).join(', ')}
                    />
                  ))}
                </Rows>
              )}
              {pages > 1 && (
                <Stack direction="row" sx={{ p: 2, gap: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Button disabled={page <= 1} onClick={() => turn(page - 1)}>
                    {t('common.newer')}
                  </Button>
                  <Box sx={{ color: 'text.secondary' }}>{t('common.pageOf', { page, pages })}</Box>
                  <Button disabled={page >= pages} onClick={() => turn(page + 1)}>
                    {t('common.older')}
                  </Button>
                </Stack>
              )}
            </>
          ) : (
            <EmptyState icon="audit" title={t('audit.none')} text={userId || area ? t('audit.noneText') : undefined} />
          );
        }}
      </Query>
    </>
  );
}
