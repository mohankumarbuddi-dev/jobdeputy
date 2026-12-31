import { type KeyboardEvent, useRef, useState } from 'react';
import { BellIcon, BuildingIcon, PersonIcon } from '@/components/icons.tsx';
import { useNightMode } from '@/components/landing/day-night.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.tsx';
import { copy, fill } from '@/copy/index.ts';

const text = copy.appHeader.notifications;
const demo = text.demo;
const rows = [
  { id: 'interview', audience: 'personal', category: 'interviews', urgent: true },
  { id: 'matches', audience: 'personal', category: 'jobs', urgent: false },
  { id: 'drive', audience: 'organization', category: 'jobs', urgent: false },
  { id: 'submitted', audience: 'personal', category: 'applications', urgent: false },
] as const;

type Row = (typeof rows)[number];
type Id = Row['id'];
type Tab = 'all' | Row['audience'];
type Category = 'all' | Row['category'] | 'system';
const initialUnread: Record<Id, boolean> = {
  interview: true,
  matches: true,
  drive: true,
  submitted: false,
};

/** Local test-build preview only: no notification API calls and no account data. */
export function NotificationDemo() {
  const night = useNightMode();
  const bell = useRef<HTMLButtonElement>(null);
  const unreadFilter = useRef<HTMLInputElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [taskOpen, setTaskOpen] = useState(true);
  const [member, setMember] = useState(true);
  const [tab, setTab] = useState<Tab>('all');
  const [category, setCategory] = useState<Category>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [expanded, setExpanded] = useState<Id | null>(null);

  const available = rows.filter((row) => member || row.audience === 'personal');
  const unreadCount = available.filter((row) => unread[row.id]).length;
  const shown = available
    .filter((row) => tab === 'all' || row.audience === tab)
    .filter((row) => category === 'all' || row.category === category)
    .filter((row) => !unreadOnly || unread[row.id])
    .sort((a, b) => Number(b.urgent && taskOpen) - Number(a.urgent && taskOpen));
  const recent = available.slice(0, 3);

  function viewAll(id?: Id) {
    if (id) setExpanded(id);
    setPreviewOpen(false);
    setAllOpen(true);
  }

  function markRead(id: Id) {
    if (unreadOnly) unreadFilter.current?.focus();
    setUnread((current) => ({ ...current, [id]: false }));
  }

  function chooseTab(next: Tab) {
    setTab(next);
    requestAnimationFrame(() => document.getElementById(`notification-demo-tab-${next}`)?.focus());
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const options: Tab[] = member ? ['all', 'personal', 'organization'] : ['all', 'personal'];
    const current = options.indexOf(tab);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? options.length - 1
          : (current + (event.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
    chooseTab(options[next] ?? 'all');
  }

  function reset() {
    setUnread(initialUnread);
    setTaskOpen(true);
    setMember(true);
    setTab('all');
    setCategory('all');
    setUnreadOnly(false);
    setExpanded(null);
  }

  function markAllRead() {
    if (unreadOnly) unreadFilter.current?.focus();
    setUnread((current) => {
      const next = { ...current };
      for (const row of available) next[row.id] = false;
      return next;
    });
  }

  return (
    <>
      <Popover open={previewOpen} onOpenChange={setPreviewOpen}>
        <PopoverTrigger asChild>
          <button
            ref={bell}
            type="button"
            aria-label={`${text.label}, ${fill(demo.unread, { count: String(unreadCount) })}${taskOpen ? `, ${demo.urgent}` : ''}`}
            className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-surface text-ink outline-none hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-[379px]:size-10"
          >
            <BellIcon />
            {taskOpen ? (
              <span
                aria-hidden="true"
                className="absolute -end-0.5 -top-0.5 grid size-4 place-items-center rounded-full border-2 border-paper bg-danger-ink text-[10px] leading-none font-black text-white"
              >
                !
              </span>
            ) : unreadCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute end-0 top-0 size-2.5 rounded-full border-2 border-paper bg-muted-foreground"
              />
            ) : null}
          </button>
        </PopoverTrigger>
        <PopoverContent
          data-mode={night ? 'night' : undefined}
          aria-label={demo.recent}
          alignOffset={-170}
          className="flex max-h-[min(440px,calc(100dvh-96px))] w-[min(360px,calc(100vw-20px))] flex-col overflow-hidden p-0"
          onCloseAutoFocus={(event) => {
            if (allOpen) event.preventDefault();
          }}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <p className="m-0 text-[10px] font-extrabold tracking-[0.12em] text-green-ink uppercase">
                {demo.eyebrow}
              </p>
              <h2 className="mt-0.5 font-display text-xl leading-tight text-ink">{demo.recent}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {fill(demo.unread, { count: String(unreadCount) })}
              </p>
            </div>
            <button
              type="button"
              aria-label={demo.closePreview}
              onClick={() => setPreviewOpen(false)}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-paper-deep text-xl text-ink outline-none focus-visible:outline-2 focus-visible:outline-ring"
            >
              ×
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto">
            {recent.map((row) => {
              const words = demo.items[row.id];
              const urgent = row.urgent && taskOpen;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => viewAll(row.id)}
                  className="flex w-full cursor-pointer items-start gap-3 border-b border-line-soft px-4 py-3 text-start outline-none hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-9 shrink-0 place-items-center rounded-xl ${row.audience === 'personal' ? 'bg-green-wash text-green-ink' : 'bg-orange-soft text-danger-ink'}`}
                  >
                    {row.audience === 'personal' ? <PersonIcon /> : <BuildingIcon />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-xs leading-snug font-extrabold text-ink">
                        {words.title}
                      </span>
                      {unread[row.id] && (
                        <span
                          className="mt-1 size-2 shrink-0 rounded-full bg-green-ink"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="mt-1 block text-[11px] leading-relaxed text-ink-soft">
                      {words.body}
                    </span>
                    <span className="mt-1.5 block text-[10px] text-muted-foreground">
                      {row.audience === 'personal' ? demo.personalLabel : demo.organizationLabel}
                      {urgent ? ` · ${demo.needsReply}` : ''} · {words.time}
                    </span>
                    {unread[row.id] && <span className="sr-only">{demo.unreadItem}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => viewAll()}
            className="min-h-12 cursor-pointer border-t border-line bg-paper px-4 text-sm font-extrabold text-ink outline-none hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring"
          >
            {demo.viewAll}
          </button>
        </PopoverContent>
      </Popover>
      <Dialog open={allOpen} onOpenChange={setAllOpen}>
        <DialogContent
          data-mode={night ? 'night' : undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            bell.current?.focus();
          }}
          className="inset-auto top-1/2 left-1/2 flex h-[min(760px,calc(100dvh-20px))] w-[calc(100vw-20px)] max-w-[640px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[24px] border border-line bg-paper p-0 text-ink sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[min(760px,calc(100dvh-32px))] sm:w-[min(640px,calc(100vw-32px))]"
        >
          <div className="border-b border-line px-5 pt-5 sm:px-6 sm:pt-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="m-0 text-[11px] font-extrabold tracking-[0.13em] text-green-ink uppercase">
                  {demo.eyebrow}
                </p>
                <DialogTitle className="mt-1 font-display text-[33px] leading-tight font-normal text-ink">
                  {text.label}
                </DialogTitle>
                <DialogDescription className="mt-1 max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
                  {demo.description}
                </DialogDescription>
              </div>
              <DialogClose
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-paper-deep text-2xl leading-none text-ink outline-none focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={demo.close}
              >
                ×
              </DialogClose>
            </div>
            <div className="flex min-h-11 items-center justify-between gap-3 text-xs font-bold">
              <span>{fill(demo.unread, { count: String(unreadCount) })}</span>
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={markAllRead}
                className="min-h-11 cursor-pointer text-green-ink underline underline-offset-4 disabled:opacity-50"
              >
                {demo.markAll}
              </button>
            </div>
            <div
              role="tablist"
              aria-label={text.label}
              onKeyDown={onTabKeyDown}
              className="flex gap-2 pb-3"
            >
              {(['all', 'personal', ...(member ? ['organization'] : [])] as Tab[]).map((option) => (
                <button
                  key={option}
                  id={`notification-demo-tab-${option}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === option}
                  aria-controls="notification-demo-list"
                  tabIndex={tab === option ? 0 : -1}
                  onClick={() => chooseTab(option)}
                  className={`min-h-11 cursor-pointer rounded-full px-3 text-xs font-bold outline-none focus-visible:outline-2 focus-visible:outline-ring ${tab === option ? 'bg-ink text-paper' : 'text-muted-foreground hover:bg-paper-deep'}`}
                >
                  {demo[option]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5 text-xs sm:px-6">
            <label className="flex min-h-11 items-center gap-2 font-semibold">
              <input
                ref={unreadFilter}
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => setUnreadOnly(event.target.checked)}
                className="size-4 accent-green-ink"
              />
              {demo.unreadOnly}
            </label>
            <label className="flex items-center gap-2 text-muted-foreground">
              {demo.type}
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as Category)}
                className="min-h-11 max-w-[125px] rounded-lg border border-line-strong bg-paper px-2 text-ink"
              >
                <option value="all">{demo.allTypes}</option>
                <option value="interviews">{demo.interviews}</option>
                <option value="jobs">{demo.jobs}</option>
                <option value="applications">{demo.applications}</option>
                <option value="system">{demo.system}</option>
              </select>
            </label>
          </div>

          <div
            id="notification-demo-list"
            role="tabpanel"
            aria-labelledby={`notification-demo-tab-${tab}`}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6"
          >
            {shown.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong px-5 py-12 text-center">
                <h3 className="font-display text-2xl">{demo.empty}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{demo.emptyDetail}</p>
              </div>
            ) : (
              shown.map((row) => {
                const words = demo.items[row.id];
                const urgent = row.urgent && taskOpen;
                return (
                  <article
                    key={row.id}
                    className={`rounded-2xl border bg-surface-strong p-4 ${unread[row.id] ? 'border-line-strong' : 'border-line'} ${urgent ? 'border-s-[3px] border-s-danger-ink' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`grid size-10 shrink-0 place-items-center rounded-xl ${row.audience === 'personal' ? 'bg-green-wash text-green-ink' : 'bg-orange-soft text-danger-ink'}`}
                      >
                        {row.audience === 'personal' ? <PersonIcon /> : <BuildingIcon />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-x-2 text-[10px] font-bold text-muted-foreground">
                          <span>
                            {row.audience === 'personal'
                              ? demo.personalLabel
                              : demo.organizationLabel}
                          </span>
                          <span>·</span>
                          <span>{demo[row.category]}</span>
                          {urgent && <span className="text-danger-ink">· ⚠ {demo.needsReply}</span>}
                        </div>
                        <h3 className="mt-1 text-sm leading-snug font-extrabold text-ink">
                          {words.title}
                        </h3>
                      </div>
                      {unread[row.id] && (
                        <>
                          <span
                            className="mt-1 size-2 shrink-0 rounded-full bg-green-ink"
                            aria-hidden="true"
                          />
                          <span className="sr-only">{demo.unreadItem}</span>
                        </>
                      )}
                    </div>
                    <div className="ms-[52px]">
                      <p className="mt-2 text-xs leading-relaxed text-ink-soft">{words.body}</p>
                      <p className="mt-2 flex flex-wrap gap-x-2 text-[10px] text-muted-foreground">
                        <span>{fill(demo.from, { source: words.source })}</span>
                        <span>· {row.audience === 'personal' ? demo.onlyYou : demo.members}</span>
                        <span>· {words.time}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-4">
                        <button
                          type="button"
                          onClick={() => {
                            markRead(row.id);
                            setExpanded(expanded === row.id ? null : row.id);
                          }}
                          className="min-h-11 cursor-pointer text-xs font-bold text-green-ink underline underline-offset-4"
                        >
                          {words.action}
                        </button>
                        {unread[row.id] && (
                          <button
                            type="button"
                            onClick={() => markRead(row.id)}
                            className="min-h-11 cursor-pointer text-xs font-semibold text-muted-foreground underline underline-offset-4"
                          >
                            {demo.markRead}
                          </button>
                        )}
                      </div>
                      {expanded === row.id && (
                        <p className="rounded-lg bg-paper-deep p-3 text-xs leading-relaxed">
                          {words.detail}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line px-5 py-2 text-[10px] text-muted-foreground sm:px-6">
            <span>{demo.foot}</span>
            <div className="flex flex-wrap items-center gap-x-3">
              <label className="flex min-h-11 items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={member}
                  onChange={(event) => {
                    setMember(event.target.checked);
                    if (!event.target.checked && tab === 'organization') setTab('all');
                  }}
                  className="size-4 accent-green-ink"
                />
                {demo.member}
              </label>
              <button
                type="button"
                onClick={() => setTaskOpen(false)}
                disabled={!taskOpen}
                className="min-h-11 cursor-pointer text-green-ink underline underline-offset-4 disabled:opacity-60"
              >
                {taskOpen ? demo.sampleTask : demo.taskDone}
              </button>
              <button
                type="button"
                onClick={reset}
                className="min-h-11 cursor-pointer text-green-ink underline underline-offset-4"
              >
                {demo.reset}
              </button>
            </div>
          </div>
          <span className="sr-only" role="status">
            {taskOpen ? demo.urgent : demo.taskDone}
          </span>
        </DialogContent>
      </Dialog>
    </>
  );
}
