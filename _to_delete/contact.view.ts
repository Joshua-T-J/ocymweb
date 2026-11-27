import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import {
  CONTACT_LIMITS,
  isHoneypotTripped,
  validateContact,
  type ContactInput,
} from '../../../shared/contact-validation';
import { ContentStore } from '../../core/content/content.store';
import { SeoService } from '../../core/seo/seo.service';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { Icon } from '../../shared/ui/icon';
import { PageHero } from '../../shared/ui/page-hero';
import { ContactApi } from './contact-api';

type Status = 'idle' | 'sending' | 'sent' | 'rate-limited' | 'failed';

@Component({
  selector: 'app-contact-view',
  imports: [FormField, Icon, PageHero],
  template: `
    <app-page-hero
      eyebrow="Contact"
      heading="Get in touch"
      lead="Questions, prayer requests or ideas for the unit? Write to us or call."
    />
    <section class="container section contact-grid">
      <div class="card contact-card">
        <h2>Visit us</h2>
        <address>
          @for (line of site().addressLines; track line) {
            {{ line }}<br />
          }
        </address>
        <ul class="plain-list">
          <li>
            <app-icon name="phone" />
            <a [href]="'tel:' + site().phone">{{ site().phone }}</a>
          </li>
          <li>
            <app-icon name="pin" />
            <a [href]="site().mapUrl" target="_blank" rel="noopener noreferrer"
              >Open in Google Maps</a
            >
          </li>
          <li>
            <app-icon name="facebook" />
            <a [href]="site().facebookUrl" target="_blank" rel="noopener noreferrer">Facebook</a>
          </li>
          <li>
            <app-icon name="youtube" />
            <a [href]="site().youtubeUrl" target="_blank" rel="noopener noreferrer">{{
              site().youtubeLabel
            }}</a>
          </li>
        </ul>
      </div>

      <form class="card contact-form" (submit)="onSubmit($event)" novalidate>
        <h2>Send a message</h2>
        <div class="field">
          <label for="c-name">Name</label>
          <input
            id="c-name"
            type="text"
            autocomplete="name"
            [formField]="contactForm.name"
            [attr.aria-invalid]="invalid('name')"
            aria-describedby="c-name-err"
          />
          <p id="c-name-err" class="field__error" role="alert">
            {{ errorOf('name') }}
          </p>
        </div>
        <div class="field">
          <label for="c-email">Email</label>
          <input
            id="c-email"
            type="email"
            autocomplete="email"
            [formField]="contactForm.email"
            [attr.aria-invalid]="invalid('email')"
            aria-describedby="c-email-err"
          />
          <p id="c-email-err" class="field__error" role="alert">
            {{ errorOf('email') }}
          </p>
        </div>
        <div class="field">
          <label for="c-subject">Subject <span class="muted">(optional)</span></label>
          <input
            id="c-subject"
            type="text"
            [formField]="contactForm.subject"
            [attr.aria-invalid]="invalid('subject')"
            aria-describedby="c-subject-err"
          />
          <p id="c-subject-err" class="field__error" role="alert">
            {{ errorOf('subject') }}
          </p>
        </div>
        <div class="field">
          <label for="c-message">Message</label>
          <textarea
            id="c-message"
            rows="6"
            [formField]="contactForm.message"
            [attr.aria-invalid]="invalid('message')"
            aria-describedby="c-message-err"
          ></textarea>
          <p id="c-message-err" class="field__error" role="alert">
            {{ errorOf('message') }}
          </p>
        </div>
        <div class="hp" aria-hidden="true">
          <label for="c-website">Leave this field empty</label>
          <input
            id="c-website"
            type="text"
            tabindex="-1"
            autocomplete="off"
            [formField]="contactForm.website"
          />
        </div>
        <button type="submit" class="btn" [disabled]="status() === 'sending'">
          {{ status() === 'sending' ? 'Sending…' : 'Send message' }}
        </button>
        <p class="form-status" role="status" aria-live="polite">
          @switch (status()) {
            @case ('sent') {
              Thank you. Your message has been sent.
            }
            @case ('rate-limited') {
              Too many messages. Please try again later or call us.
            }
            @case ('failed') {
              Sorry, the message could not be sent. Please call us instead.
            }
          }
        </p>
      </form>
    </section>
  `,
})
export class ContactView {
  private readonly store = inject(ContentStore);
  private readonly api = inject(ContactApi);
  protected readonly site = this.store.site;
  protected readonly limits = CONTACT_LIMITS;
  protected readonly status = signal<Status>('idle');

  private readonly model = signal<ContactInput>({
    name: '',
    email: '',
    subject: '',
    message: '',
    website: '',
  });

  protected readonly contactForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.email, { message: 'Enter a valid email address.' });
    required(path.message, { message: 'Write a message.' });
    // One rule set, shared with the server, so the two can never drift apart.
    for (const field of ['name', 'email', 'subject', 'message'] as const) {
      validate(path[field], (ctx) => {
        const message = validateContact(ctx.valueOf(path))[field];
        return message ? { kind: 'contact', message } : undefined;
      });
    }
  });

  constructor() {
    const crumbs = [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
    ];
    inject(SeoService).update({
      title: 'Contact',
      description:
        "Contact St Stephen's OCYM Pandithitta by form or phone, and find the church address.",
      path: '/contact',
      jsonLd: [breadcrumbJsonLd(crumbs, this.site())],
    });
  }

  protected invalid(field: 'name' | 'email' | 'subject' | 'message'): 'true' | null {
    const state = this.contactForm[field]();
    return state.touched() && state.invalid() ? 'true' : null;
  }

  protected errorOf(field: 'name' | 'email' | 'subject' | 'message'): string {
    const state = this.contactForm[field]();
    return state.touched() ? (state.errors()[0]?.message ?? '') : '';
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.contactForm, async () => {
      const value = this.model();
      if (isHoneypotTripped(value)) {
        this.status.set('sent'); // Pretend success so bots learn nothing.
        return;
      }
      this.status.set('sending');
      const result = await this.api.send(value);
      this.status.set(result);
      if (result === 'sent') {
        this.model.set({
          name: '',
          email: '',
          subject: '',
          message: '',
          website: '',
        });
      }
    });
  }
}
