# Portal UI handoff

## Task and PR overview

This work is on `codex/portal-ui-beta`, targeting `beta`.

The portal UI pass is complete across the shared member, calendar, admin, and library surfaces:

- Added a shared unboxed status treatment using `Badge` and `FormStatusBadge`. Removed pills and capsules across member, calendar, admin, and library views. Removed decorative eyebrow text while preserving the official CODE brand lockup.
- Aligned the portal shell around the 900px breakpoint, fixed the sidebar active indicator geometry, restored `NavigationProgress` and `RouteFallback`, and added route-level `loading.tsx` fallbacks.
- Fixed the profile header contrast with white and light blue on navy, and clarified the typography hierarchy under “Your details.” Restored Unna for headings and empty states at regular weight with normal tracking.
- Removed `MetricCard` label truncation and raised small metadata text across Home, Calendar, Guides, Library, Announcements, and Admin Data.
- Widened the calendar, flattened nested admin cards and panels, and removed redundant admin access metrics.
- Added the “Use local demo account” sign-in action, gated to development and local mode.

## Codeponents source and update path

The Code Portal copies were last synced from [`HELL066/Codeponents`](https://github.com/HELL066/Codeponents) `main` at commit `1ac1147`. The local registry is configured in `components.json` as `https://codeponents.pages.dev/r/v1/{name}.json`, with the `@codeponents` alias pointing at `src/components/codeponents`.

To check for a newer upstream revision, run:

```sh
git ls-remote https://github.com/HELL066/Codeponents.git refs/heads/main
```

Compare the returned SHA with `1ac1147`, then review the upstream commit history and the component files that changed. To check a published registry component, fetch its JSON endpoint, for example:

```sh
curl -fsSL https://codeponents.pages.dev/r/v1/button.json
```

Compare the registry file and dependency list with the corresponding local files before updating. The registry copies source into the app, so review the diff before applying `pnpm dlx shadcn@latest add @codeponents/<component>`.

Preserve these Code Portal extensions and overrides during a refresh:

- **Manila event times:** keep the Manila wall-clock conversion and `Asia/Manila` formatting used by the calendar adapters, including `src/components/calendar-month.tsx` and `src/app/portal/calendar/event-form-date.ts`. Codeponents date controls use local `Date` values, so the adapters protect event times from the browser's timezone.
- **Event descriptions:** retain the event description field through the Codeponents event row and calendar adapters so details remain available in event listings and their accessible labels.
- **Portal theme tokens:** keep the light and dark portal token scopes in `src/components/codeponents/codeponents-theme.css`, including the `portal-shell` and `.dark` selectors. These map the component library to Code Portal's theme.
- **Title edges:** keep titles without a decorative edge fade. Review title truncation when updating library cards or Codeponents item rows.
- **App prop adapters:** retain thin adapters for existing portal data and actions, including the calendar workspace and event date picker, `src/components/portal/overview-metrics.tsx`, and `src/components/portal/admin-navigation.tsx`. Keep domain contracts at the app boundary rather than rewriting callers to match a registry shape.

## Where to evaluate Codeponents next

Most member and calendar controls already use Codeponents. Remaining low-risk candidates are:

- **Route loading views:** `src/app/portal/**/loading.tsx` and `src/app/portal/admin/admin-skeletons.tsx` still import `src/components/ui/skeleton`. Compare these skeletons with Codeponents `Skeleton` and `RouteFallback` while keeping route-specific layouts.
- **Public form controls:** `src/components/public/contact-form.tsx` and `src/components/public/article-feedback.tsx` use legacy `Button`, `Input`, or `Textarea`. `src/app/product/page.tsx` uses legacy `Input`; `src/components/public/cta-band.tsx`, `src/app/page.tsx`, `src/app/signin/page.tsx`, `src/app/unsubscribe/unsubscribe-card.tsx`, and `src/app/not-found.tsx` use legacy buttons. Evaluate controls individually and preserve the public site's reader-first layout and official brand treatment.
- **Admin email controls:** `src/app/portal/admin/email/composer.tsx`, `personalization.tsx`, `settings/settings-panels.tsx`, `inbox/thread-controls.tsx`, and `merge-sheet.tsx` still contain custom inputs, buttons, disclosures, or a native dialog. Codeponents `Field`, `Checkbox`, `RadioGroup`, `NativeSelect`, `Collapsible`, and `Dialog` are reasonable candidates where they preserve the current form behavior.
- **Custom disclosures:** `src/app/portal/admin/data/events/[id]/page.tsx`, `src/app/portal/calendar/events-list.tsx`, and `src/app/portal/calendar/[eventId]/event-manage-panel.tsx` use native `<details>` sections. Evaluate Codeponents `Collapsible` where its controlled behavior fits. The admin data member table and admin member directory already use Codeponents `DataTable` and `Table`.

The Library and Announcements surfaces are already using Codeponents in key controls. Their remaining work is visual QA with their feature flags enabled, not a broad component rewrite.

## Remaining UI polish and visual QA

- Enable the Library and Announcements feature flags and visually review their live portal views.
- Recheck Admin and Admin Data views live, including the flattened panels and table layouts.
- Check viewport widths from 320px through 1440px for horizontal overflow.
- Keep the visual guardrails: no pills or capsules, no decorative eyebrow text, Unna headings at regular weight and normal tracking, Source Sans body text, shallow cards with no cards inside cards, and the CODE brand palette.
- Keep official logo colors and proportions intact. Do not alter the brand lockup.

## Suggested PR draft

**Title:** Polish portal UI and adopt Codeponents

**Target:** `beta`

**Body:**

```md
## Summary
- Standardize unboxed status labels and remove decorative pills and eyebrow text across portal surfaces.
- Align portal navigation and loading states, refine profile and typography hierarchy, and improve small metadata legibility.
- Widen the calendar, flatten admin panels, remove redundant access metrics, and add a development-only local demo sign-in.

## Review
- Check Library and Announcements with their feature flags enabled.
- Recheck Admin and Admin Data views live and scan widths from 320px to 1440px for overflow.
```
