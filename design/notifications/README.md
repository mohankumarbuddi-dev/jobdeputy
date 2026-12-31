# Notification design concept

Open [index.html](index.html) directly in a browser. It is a local, interactive mock-up for [issue #1](https://github.com/mohankumarbuddi-dev/jobdeputy/issues/1). The notification panel opens in the middle of the screen. It uses sample data and makes no API calls. It is not wired into the production app.

The [screenshots](screenshots/) cover desktop, tablet, 390px and 320px phones, day and night, plus the phone's empty and error states. On this Mac, run `node design/notifications/capture.mjs` from the worktree root to regenerate them and check the main interactions.

## See it in the current app locally

From the repository root, run `pnpm --filter @jobdeputy/web dev --mode e2e --host 127.0.0.1` and open `http://127.0.0.1:5173/?demo&notifications-demo`. Use the local fake sign-in, then click the bell beside the profile button. A compact preview opens below the header. **View all notifications** opens the centered notification screen with the same sample items. This demo is limited to the local `e2e` build; the normal app keeps its existing bell.

The app screenshots show the [desktop preview](screenshots/app-desktop-preview.png) and [centered View all screen](screenshots/app-desktop-day.png), plus the [390px preview](screenshots/app-phone-preview.png), [320px preview](screenshots/app-phone-320-preview.png), and [night preview](screenshots/app-phone-night-preview.png).

## What to try

- Open the bell. Its red badge shows an unresolved urgent item. Read that item; the badge stays until the linked To-do is completed.
- Choose **Mark all as read**. Low-priority unread dots clear independently of the urgent To-do.
- Close the panel and **Confirm availability** in To-do. The bell then shows a quiet dot if unread informational items remain.
- Switch between **All**, **For you**, and **Organization**. Turn off **Organization member** to see the organization tab and its items disappear.
- Try **Unread only**, the type filter, **View all notifications**, empty, error, loading, and night mode.

## Design choices

The concept follows Mohan's comment: one bell, audience tabs, per-person read state, priority separate from unread, and actionable items remaining in To-do. The organization view is a future-facing example. Current JobDeputy is a job-seeker app; employer and internal employee dashboards are outside this concept.

All names, jobs, times, and counts are synthetic preview content. Real notifications must come from the signed-in person's records and authorized organization membership. The supplied hex colors are represented with the repository's existing green, orange, danger, and muted tokens, as the project keeps its brand tokens fixed. Push, SMS, and email delivery are outside this in-app concept.
