# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

User-chosen (2026-11-30): static Next.js export (installable PWA) hosted on **GitHub Pages**, with **Supabase** for auth, Postgres, storage and realtime; the browser talks to Supabase directly and all access control lives in RLS (`supabase/schema.sql`). User rejected Vercel because vercel.app did not open on their mobile data. Native store builds (App Store / Play Store) are a later step, likely by wrapping the PWA.

## Users

Turkish young people, mostly 18–25 and university students, using a phone one-handed between classes, on the bus, at the yurt, or around a table with friends. Their job: keep up with their circle, share what is happening right now, and talk to friends. They already know Instagram's gestures by heart.

## Product Purpose

Looply is a domestic (yerli) social network: posts, stories, reels, şipşak photos, following, and direct messages. In the test phase it is installed from the browser to the home screen. Success means a friend group can move their daily sharing and messaging here without having to learn anything new.

## Positioning

A Turkish-first social app built around the friend group (tayfa) rather than the public audience. Şipşak is the mechanism a neighbor cannot claim for free: camera-only, unfiltered, gone after 24 hours.

## Operating Context

- Used on phones, portrait, often outdoors or in bright cafeterias and at night in bed.
- Installed as a PWA via "Ana ekrana ekle"; must feel like an app (no browser chrome reliance, safe areas respected).
- Interface language is Turkish.

## Capabilities and Constraints

- Post: one or more photos with caption; like, comment, save.
- Story: photo or short video, visible 24 hours, tap-through viewer.
- Reels: vertical short video feed.
- Şipşak: in-app camera only (no gallery, no filters), visible to followers for 24 hours.
- Follow / unfollow, profiles, explore/search.
- Direct messages one-to-one and friend groups (group chat, up to 50 people).
- Private or public accounts: private ones are followed by request; non-approved users see no posts, reels or stories.
- Day/night mode chosen only in Settings (default day), never from the system theme.
- No server code: every rule must be enforced in Supabase RLS. Login is by email (looking up emails by username would expose them). No push notifications yet.
- Blocking, self-service account deletion, KVKK notice with required sign-up acknowledgement, sharing posts/reels into chats, hearts on messages.
- Undecided: reporting/moderation flow, push notifications. KVKK notice needs real data-controller details and legal review.

## Brand Commitments

- Name: "Looply" (user-chosen 2026-11-30; earlier "Zurna", before that "Mangal Tayfa").
- Standing preference (user, 2026-11-30): the interface should be as close to Instagram as possible ("ayırt edilemeyecek kadar"). Layout, gestures, density and controls follow Instagram at full fidelity. Only the name, wordmark, app icon and accent colour are our own (store review and trademark), never Instagram's logo, gradient or brand marks.
- Must never look like generic AI-made UI.

## Evidence on Hand

No real users, content, or brand assets yet. All feed content in the test build is synthetic seed data and must be labeled/replaced.

## Product Principles

1. Familiar first: every gesture a user already knows from Instagram works the same way here.
2. The tayfa is the unit: friends and their moments come before strangers and virality.
3. Now over perfect: şipşak and stories reward the honest moment, not the edited one.
4. Thumb-reachable: every primary action works one-handed on a phone.

## Accessibility & Inclusion

High accessibility is a stated requirement: WCAG 2.2 AA contrast, 44px touch targets, full screen-reader labels in Turkish, reduced-motion support, alt text on images.
