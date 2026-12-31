/* A local design demonstration. All records are synthetic and stay in this page's memory. */
const SAMPLE = [
  {
    id: 'interview',
    audience: 'personal',
    category: 'interview',
    priority: 'high',
    title: 'Interview invitation from Lumen',
    body: 'Lumen invited you to interview for Product Designer.',
    source: 'Lumen recruiting',
    visibility: 'Only you',
    time: '5 minutes ago',
    detail: 'Reply by 5 PM today. The To-do stays open after you read this update.',
    action: 'View task',
    actionKind: 'task',
    unread: true,
    resolved: false,
  },
  {
    id: 'matches',
    audience: 'personal',
    category: 'jobs',
    priority: 'low',
    title: '12 new jobs match your profile',
    body: 'Your deputy grouped today’s matching jobs into one update.',
    source: 'JobDeputy',
    visibility: 'Only you',
    time: '28 minutes ago',
    action: 'See matches',
    actionKind: 'matches',
    unread: true,
  },
  {
    id: 'drive',
    audience: 'organization',
    category: 'jobs',
    priority: 'low',
    title: 'New recruitment drive',
    body: 'Harbor Institute shared a product design recruitment drive.',
    source: 'Harbor Institute careers',
    visibility: 'Eligible members',
    time: '1 hour ago',
    detail:
      'A shared announcement for eligible Harbor Institute members. Personal application results never appear here.',
    action: 'View announcement',
    actionKind: 'details',
    unread: true,
  },
  {
    id: 'submitted',
    audience: 'personal',
    category: 'applications',
    priority: 'low',
    title: 'Application submitted',
    body: 'Your application for Design Systems Engineer at Northwind was sent.',
    source: 'JobDeputy',
    visibility: 'Only you',
    time: 'Yesterday',
    action: 'View applications',
    actionKind: 'applications',
    unread: false,
  },
  {
    id: 'paused',
    audience: 'personal',
    category: 'system',
    priority: 'low',
    title: 'Auto Apply is paused',
    body: 'Your deputy paused application work. Your saved jobs are still here.',
    source: 'JobDeputy',
    visibility: 'Only you',
    time: 'Yesterday',
    action: 'View details',
    actionKind: 'details',
    detail:
      'This sample shows an account update. A real alert would explain the verified cause and link to the place to fix it.',
    unread: false,
  },
  {
    id: 'workshop',
    audience: 'organization',
    category: 'interview',
    priority: 'low',
    title: 'Mock interview workshop',
    body: 'Harbor Institute announced a practice session for members.',
    source: 'Harbor Institute careers',
    visibility: 'All members',
    time: 'Monday',
    action: 'View announcement',
    actionKind: 'details',
    detail:
      'The organization view holds shared news. It does not show anyone’s private interview outcome.',
    unread: false,
  },
];

const params = new URLSearchParams(location.search);
let items = structuredClone(SAMPLE);
let state = ['full', 'empty', 'error', 'loading'].includes(params.get('state'))
  ? params.get('state')
  : 'full';
let member = params.get('member') !== '0';
let tab = 'all';
let unreadOnly = false;
let category = 'all';
let allRows = false;
let taskOpen = true;
let focusAfterClose = null;
const expanded = new Set();
const $ = (id) => document.getElementById(id);
const panel = $('notification-panel');
const bell = $('bell');
const list = $('notifications-list');

const personIcon =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.25" r="3.75"/><path d="M4.75 20c.6-3.75 3.4-6 7.25-6s6.65 2.25 7.25 6"/></svg>';
const buildingIcon =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16M6 20V5l6-2 6 2v15M9 8h1m4 0h1M9 12h1m4 0h1M10 20v-4h4v4"/></svg>';

function visibleItems() {
  return items.filter((item) => member || item.audience === 'personal');
}

function announce(message) {
  $('announcement').textContent = message;
}

function renderBadge() {
  const badge = $('bell-badge');
  badge.className = 'bell-badge';
  badge.textContent = '';
  if (state !== 'full') {
    bell.setAttribute('aria-label', 'Notifications');
    return;
  }
  const visible = visibleItems();
  const urgent = visible.some((item) => item.priority === 'high' && !item.resolved);
  const unread = visible.filter((item) => item.unread).length;
  if (urgent) {
    badge.classList.add('high');
    badge.textContent = '!';
  } else if (unread > 0) {
    badge.classList.add('low');
  }
  bell.setAttribute(
    'aria-label',
    `Notifications, ${unread} unread${urgent ? ', urgent task open' : ''}`,
  );
}

function renderTask() {
  $('task-status').textContent = taskOpen ? '1 open' : 'All done';
  $('task-nav-count').textContent = taskOpen ? '1' : '✓';
  if (!taskOpen) {
    $('task-content').innerHTML =
      '<p class="item-title">Interview availability confirmed</p><p class="item-copy">The sample To-do is complete. The notification can remain in your history.</p>';
  }
}

function renderTabs() {
  if (!member && tab === 'organization') tab = 'all';
  $('tab-organization').hidden = !member;
  for (const button of $('tabs').querySelectorAll('[role="tab"]')) {
    const selected = button.dataset.tab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  $('notification-results').setAttribute('aria-labelledby', `tab-${tab}`);
}

function renderItem(item) {
  const high = item.priority === 'high' && !item.resolved;
  const audience = item.audience === 'personal' ? 'Personal' : 'Organization';
  const icon = item.audience === 'personal' ? personIcon : buildingIcon;
  const detail =
    expanded.has(item.id) && item.detail
      ? `<div class="notification-details">${item.detail}</div>`
      : '';
  return `<article class="notification ${item.unread ? 'unread' : ''} ${high ? 'high' : ''}" data-id="${item.id}">
    <div class="notification-head">
      <span class="audience-icon ${item.audience}" aria-hidden="true">${icon}</span>
      <div class="notification-heading">
        <div class="notification-kicker"><span>${audience}</span><span>·</span><span>${item.category === 'jobs' ? 'Job matches' : item.category[0].toUpperCase() + item.category.slice(1)}</span>${high ? '<span class="urgent">· ⚠ Needs a reply</span>' : ''}</div>
        <h3>${item.title}</h3>
      </div>
      ${item.unread ? '<span class="unread-dot" aria-label="Unread"></span>' : ''}
    </div>
    <p>${item.body}</p>
    <div class="meta"><span>From ${item.source}</span><span>${item.visibility}</span><span>${item.time}</span></div>
    <div class="notification-actions">
      <button type="button" data-action="${item.actionKind}" data-id="${item.id}">${item.action}</button>
      ${item.unread ? `<button type="button" class="read-action" data-action="read" data-id="${item.id}">Mark as read</button>` : ''}
    </div>
    ${detail}
  </article>`;
}

function renderState(title, body, icon, action) {
  $('panel-state').hidden = false;
  $('panel-state').innerHTML =
    `<div class="state-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${body}</p>${action ? '<button type="button" class="primary-button" id="retry">Try again</button>' : ''}`;
}

function renderList() {
  list.innerHTML = '';
  $('panel-state').hidden = true;
  $('view-all').hidden = true;
  $('mark-all').disabled = state !== 'full' || visibleItems().every((item) => !item.unread);
  $('unread-summary').textContent =
    state === 'full' ? `${visibleItems().filter((item) => item.unread).length} unread` : 'Preview';
  if (state === 'loading') {
    list.innerHTML =
      '<div class="skeleton" aria-label="Loading notifications"><div></div><div></div><div></div></div>';
    return;
  }
  if (state === 'error') {
    renderState(
      'Updates could not load',
      'Your notifications are still here. Try again to refresh this preview.',
      '!',
      true,
    );
    return;
  }
  if (state === 'empty') {
    renderState(
      'You’re all caught up',
      'New updates will appear here when your deputy has something to share.',
      '✓',
      false,
    );
    return;
  }
  const filtered = visibleItems()
    .filter((item) => tab === 'all' || item.audience === tab)
    .filter((item) => !unreadOnly || item.unread)
    .filter((item) => category === 'all' || item.category === category)
    .sort(
      (a, b) =>
        Number(b.priority === 'high' && !b.resolved) - Number(a.priority === 'high' && !a.resolved),
    );
  if (filtered.length === 0) {
    renderState('Nothing in this view', 'Try another tab or turn off Unread only.', '✓', false);
    return;
  }
  const rows = allRows ? filtered : filtered.slice(0, 4);
  list.innerHTML = rows.map(renderItem).join('');
  if (filtered.length > 4) {
    $('view-all').hidden = false;
    $('view-all').innerHTML = allRows
      ? 'Show recent notifications <span aria-hidden="true">↑</span>'
      : 'View all notifications <span aria-hidden="true">→</span>';
  }
}

function render() {
  renderBadge();
  renderTask();
  renderTabs();
  renderList();
  $('demo-state').value = state;
  $('member').checked = member;
  $('unread-only').checked = unreadOnly;
  $('category').value = category;
  const themeLabel = document.documentElement.dataset.mode === 'night' ? 'Day mode' : 'Night mode';
  $('theme').textContent = themeLabel;
  $('panel-theme').textContent = themeLabel;
}

function openPanel(opener) {
  focusAfterClose = opener;
  if (!panel.open) panel.showModal();
  $(`tab-${tab}`).focus();
}

function closePanel(target) {
  focusAfterClose = target || focusAfterClose;
  panel.close();
}

function chooseTab(next) {
  tab = next;
  allRows = false;
  render();
  $(`tab-${tab}`).focus();
}

bell.addEventListener('click', () => openPanel(bell));
$('open-panel').addEventListener('click', () => openPanel($('open-panel')));
$('close-panel').addEventListener('click', () => closePanel());
panel.addEventListener('close', () => {
  focusAfterClose?.focus();
  focusAfterClose = null;
});
panel.addEventListener('click', (event) => {
  if (event.target === panel) closePanel();
});
$('tabs').addEventListener('click', (event) => {
  const next = event.target.closest('[role="tab"]')?.dataset.tab;
  if (next) chooseTab(next);
});
$('tabs').addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const options = member ? ['all', 'personal', 'organization'] : ['all', 'personal'];
  const current = options.indexOf(tab);
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? options.length - 1
        : (current + (event.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
  chooseTab(options[next]);
});
$('unread-only').addEventListener('change', (event) => {
  unreadOnly = event.target.checked;
  allRows = false;
  render();
});
$('category').addEventListener('change', (event) => {
  category = event.target.value;
  allRows = false;
  render();
});
$('mark-all').addEventListener('click', () => {
  for (const item of visibleItems()) item.unread = false;
  render();
  announce('All visible notifications marked as read. Open tasks remain in To-do.');
});
$('view-all').addEventListener('click', () => {
  allRows = !allRows;
  renderList();
});
list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const item = items.find((entry) => entry.id === button.dataset.id);
  if (!item) return;
  if (button.dataset.action === 'read') {
    item.unread = false;
    render();
    announce(`${item.title} marked as read.`);
    return;
  }
  item.unread = false;
  if (button.dataset.action === 'details') {
    if (expanded.has(item.id)) expanded.delete(item.id);
    else expanded.add(item.id);
    render();
    list.querySelector(`[data-id="${item.id}"] [data-action="details"]`)?.focus();
    return;
  }
  const target = $(button.dataset.action === 'task' ? 'tasks' : button.dataset.action);
  render();
  if (target) {
    closePanel(target);
    target.scrollIntoView({ block: 'start' });
  }
});
$('confirm-task').addEventListener('click', () => {
  taskOpen = false;
  items.find((item) => item.id === 'interview').resolved = true;
  render();
  announce('Interview availability confirmed. The To-do is complete.');
});
$('demo-state').addEventListener('change', (event) => {
  state = event.target.value;
  render();
  announce(`Preview state: ${state}.`);
});
$('member').addEventListener('change', (event) => {
  member = event.target.checked;
  render();
  announce(member ? 'Organization updates shown.' : 'Organization updates hidden.');
});
function toggleTheme() {
  document.documentElement.dataset.mode =
    document.documentElement.dataset.mode === 'night' ? 'day' : 'night';
  render();
}
$('theme').addEventListener('click', toggleTheme);
$('panel-theme').addEventListener('click', toggleTheme);
$('reset').addEventListener('click', () => {
  items = structuredClone(SAMPLE);
  state = 'full';
  member = true;
  tab = 'all';
  unreadOnly = false;
  category = 'all';
  allRows = false;
  taskOpen = true;
  expanded.clear();
  document.documentElement.dataset.mode = 'day';
  $('task-content').innerHTML =
    '<p class="item-title">Confirm interview availability</p><p class="item-copy">Lumen invited you to interview for Product Designer. Your reply is due today at 5 PM.</p><button id="confirm-task" class="primary-button" type="button">Confirm availability</button>';
  $('confirm-task').addEventListener('click', () => {
    taskOpen = false;
    items.find((item) => item.id === 'interview').resolved = true;
    render();
    announce('Interview availability confirmed. The To-do is complete.');
  });
  render();
  announce('Sample preview reset.');
});
$('panel-state').addEventListener('click', (event) => {
  if (event.target.id !== 'retry') return;
  state = 'full';
  render();
  announce('Sample notifications loaded.');
});

document.documentElement.dataset.mode = params.get('mode') === 'night' ? 'night' : 'day';
render();
if (params.get('open') !== '0') openPanel(null);
