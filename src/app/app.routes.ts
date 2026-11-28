import type { Routes } from '@angular/router';

const newsList = () => import('./features/news-list/news-list').then((m) => m.NewsList);
const gallery = () => import('./features/gallery/gallery').then((m) => m.Gallery);
const videos = () => import('./features/videos/videos').then((m) => m.Videos);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  { path: 'news', loadComponent: newsList },
  { path: 'news/page/:page', loadComponent: newsList },
  { path: 'news/category/:category', loadComponent: newsList },
  { path: 'news/category/:category/page/:page', loadComponent: newsList },
  { path: 'news/language/:language', loadComponent: newsList },
  { path: 'news/language/:language/page/:page', loadComponent: newsList },
  { path: 'news/language/:language/category/:category', loadComponent: newsList },
  { path: 'news/language/:language/category/:category/page/:page', loadComponent: newsList },
  {
    path: 'news/:slug',
    loadComponent: () => import('./features/news-detail/news-detail').then((m) => m.NewsDetail),
  },
  { path: 'gallery', loadComponent: gallery },
  { path: 'gallery/page/:page', loadComponent: gallery },
  { path: 'gallery/:slug', loadComponent: gallery },
  { path: 'gallery/:slug/page/:page', loadComponent: gallery },
  { path: 'videos', loadComponent: videos },
  { path: 'videos/page/:page', loadComponent: videos },
  {
    path: 'history',
    loadComponent: () => import('./features/history/history').then((m) => m.History),
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/contact/contact').then((m) => m.Contact),
  },
  {
    path: '404',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
