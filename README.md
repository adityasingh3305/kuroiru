<div align="center">

# 黒色 · Kuroiru

**A modern anime tracker and streaming discovery platform, with no database and no sign-up.**

[![Live App](https://img.shields.io/badge/Live%20App-Kuroiru-bbdbdf?style=for-the-badge&logo=railway&logoColor=151515&labelColor=151515)](https://kuroiru-production.up.railway.app)
![Next.js](https://img.shields.io/badge/Next.js-16-bbdbdf?style=for-the-badge&logo=nextdotjs&logoColor=151515&labelColor=151515)
![React](https://img.shields.io/badge/React-19-bbdbdf?style=for-the-badge&logo=react&logoColor=151515&labelColor=151515)
![PWA](https://img.shields.io/badge/PWA-Ready-bbdbdf?style=for-the-badge&logo=pwa&logoColor=151515&labelColor=151515)

[**Open the live app →**](https://kuroiru-production.up.railway.app)

</div>

---

## Overview

Kuroiru is a fast, privacy-focused anime tracker and discovery platform. It runs entirely on the client, so there is no account to create and no server to set up. Your watchlist is stored on your device and stays under your control.

- **No sign-up required.** Open the app and start tracking.
- **No database.** Watchlist and history are stored locally.
- **Optional AniList sync.** Connect your AniList account via OAuth when you want it.
- **Installable.** Works as a Progressive Web App on desktop and mobile.

---

## Screenshots

### Discovery & Airing Dashboard

Hero carousel with trending releases, seasonal spotlights, the weekly broadcast schedule, and all-time favorites.

<p align="center">
  <img src="./public/screenshots/home.png" width="96%" alt="Kuroiru home screen" />
</p>

### Advanced Browse & Filters

Filter by genre, year, season, format, airing status, and sort order.

<p align="center">
  <img src="./public/screenshots/browse.png" width="96%" alt="Kuroiru browse and filter view" />
</p>

---

## Features

| Feature | Description |
| --- | --- |
| **Zero-database architecture** | No server-side storage. Your watchlist and history are saved locally on your device, which keeps page transitions fast and removes the need for an account. |
| **AniList two-way sync** | Connect your AniList account via OAuth. Statuses, episode progress, and scores sync in both directions across *Watching*, *Completed*, *Planning*, *Paused*, and *Dropped*. |
| **AnimeThemes video player** | Stream Opening (OP) and Ending (ED) videos in the app, with song titles, artist credits, episode ranges, and alternate versions. |
| **Airing calendar & countdowns** | A day-by-day weekly schedule for currently airing anime, with live countdowns to each broadcast, episode titles, and runtime information. |
| **Advanced browse & filtering** | Combine filters for genre, year, season, format, and status, with multiple sorting options. |
| **Progressive Web App** | Install on iOS, Android, and desktop Chrome or Edge for a native-like experience. |

---

## Progressive Web App

Kuroiru is a fully installable PWA. Use **Add to Home Screen** (or the install prompt in Chrome / Edge) to get:

- **Home screen installation** on iOS, Android, and desktop
- **Offline asset caching** through a Service Worker, so your local watchlist stays accessible without a connection
- **OLED-friendly dark theme** (`#151515`)

---

## Tech Stack

- **Framework:** Next.js 16
- **UI:** React 19
- **Data sources:** AniList (GraphQL API), AnimeThemes API
- **Authentication:** AniList OAuth (optional)
- **Hosting:** Railway

---

## Getting Started

> Adjust the commands and environment variables below to match your project.

### Prerequisites

- Node.js 18 or later
- npm, pnpm, or yarn

### Installation

```bash
git clone https://github.com/<your-username>/kuroiru.git
cd kuroiru
npm install
