import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/content/content.store';
import { churchJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Avatar } from '../../shared/ui/avatar';
import { Carousel } from '../../shared/ui/carousel';
import { Icon } from '../../shared/ui/icon';
import { NewsCard } from '../../shared/ui/news-card';
import { PageHero } from '../../shared/ui/page-hero';
import { Picture } from '../../shared/ui/picture';
import { RichTextView } from '../../shared/ui/rich-text';

@Component({
  selector: 'app-home-view',
  imports: [RouterLink, Avatar, Carousel, Icon, NewsCard, PageHero, Picture, RichTextView],
  template: `
    <app-page-hero
      [eyebrow]="site().churchName"
      [heading]="home().heroHeading"
      [lead]="home().heroText"
    >
      <a class="btn" routerLink="/news">Latest news <app-icon name="arrow-right" /></a>
      <a class="btn btn--ghost" routerLink="/gallery">Photo gallery</a>
    </app-page-hero>

    <section class="container section" aria-labelledby="pillars-h">
      <h2 id="pillars-h" class="visually-hidden">Our foundations</h2>
      <ul class="grid grid--3 plain-list">
        @for (pillar of pillars(); track pillar.id) {
          <li class="card pillar">
            <app-picture [image]="pillar.icon" sizes="200px" />
            <h3>{{ pillar.title }}</h3>
            <blockquote>
              <p>{{ pillar.verse }}</p>
              <footer>{{ pillar.reference }}</footer>
            </blockquote>
          </li>
        }
      </ul>
    </section>

    <section class="container section split" aria-labelledby="about-h">
      <div>
        <h2 id="about-h">{{ home().aboutHeading }}</h2>
        <app-rich-text [blocks]="home().aboutBody" />
        <a class="btn btn--ghost" routerLink="/history"
          >Read our history <app-icon name="arrow-right"
        /></a>
      </div>
      @if (churchPhoto(); as photo) {
        <app-picture [image]="photo.image" sizes="(min-width: 900px) 520px, 100vw" />
      }
    </section>

    @if (parallax(); as photo) {
      <section class="parallax" aria-label="Our church">
        <img
          class="parallax__img"
          [src]="photo.image.url"
          alt=""
          width="1600"
          height="900"
          loading="lazy"
          decoding="async"
        />
        <div class="parallax__caption container">
          <p>{{ photo.caption }}</p>
        </div>
      </section>
    }

    <section class="container section" aria-labelledby="guide-h">
      <h2 id="guide-h">Spiritual guidance</h2>
      <p class="lead">{{ home().guidanceIntro }}</p>
      @for (leader of leaders().patron; track leader.id) {
        <article class="card leader leader--patron">
          <app-avatar [photo]="leader.photo" />
          <div>
            <h3>{{ leader.name }}</h3>
            <p>{{ leader.role }}</p>
            @if (leader.tagline) {
              <p class="muted">{{ leader.tagline }}</p>
            }
          </div>
        </article>
      }
      <ul class="grid grid--3 plain-list">
        @for (leader of leaders().metropolitan; track leader.id) {
          <li class="card leader">
            <app-avatar [photo]="leader.photo" />
            <div>
              <h3>{{ leader.name }}</h3>
              <p>{{ leader.role }}</p>
            </div>
          </li>
        }
      </ul>
      @if (smallLeaders().length) {
        <ul class="leader-chips plain-list">
          @for (leader of smallLeaders(); track leader.id) {
            <li>
              <app-avatar [photo]="leader.photo" /><span
                >{{ leader.name }}<small>{{ leader.role }}</small></span
              >
            </li>
          }
        </ul>
      }
    </section>

    @if (churchPhotos().length) {
      <section class="container section" aria-labelledby="church-h">
        <h2 id="church-h">Our church</h2>
        <app-carousel [slides]="churchPhotos()" />
      </section>
    }

    <section class="container section" aria-labelledby="news-h">
      <div class="section__head">
        <h2 id="news-h">Latest news</h2>
        <a routerLink="/news">All news <app-icon name="arrow-right" /></a>
      </div>
      <div class="grid grid--3">
        @for (post of latest(); track post.id) {
          <app-news-card [post]="post" />
        }
      </div>
    </section>

    <section class="container section" aria-labelledby="yt-h">
      <div class="card cta">
        <div>
          <h2 id="yt-h">{{ home().youtubeHeading }}</h2>
          <p>{{ home().youtubeText }}</p>
        </div>
        <a class="btn" [href]="site().youtubeUrl" target="_blank" rel="noopener noreferrer"
          ><app-icon name="youtube" /> {{ site().youtubeLabel }}</a
        >
      </div>
    </section>
  `,
})
export class HomeView {
  private readonly store = inject(ContentStore);
  protected readonly site = this.store.site;
  protected readonly home = this.store.home;
  protected readonly pillars = this.store.pillars;
  protected readonly leaders = this.store.leaders;
  protected readonly churchPhotos = this.store.churchPhotos;
  protected readonly parallax = this.store.parallaxPhoto;
  protected readonly churchPhoto = computed(
    () => this.churchPhotos().find((p) => !p.useInParallax) ?? this.churchPhotos()[0],
  );
  protected readonly latest = computed(() => this.store.news().slice(0, 3));
  protected readonly smallLeaders = computed(() => [
    ...this.leaders().clergy,
    ...this.leaders().officer,
  ]);

  constructor() {
    inject(SeoService).update({
      title: this.site().unitName,
      description: this.site().tagline,
      path: '/',
      jsonLd: [churchJsonLd(this.site())],
    });
  }
}
