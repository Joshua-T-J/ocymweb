import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit, validate } from '@angular/forms/signals';
import { isHoneypotTripped, validateContact } from '../../../shared/contact-validation';
import { ContentStore } from '../../core/content/content.store';
import { breadcrumbJsonLd } from '../../core/seo/json-ld';
import { SeoService } from '../../core/seo/seo.service';
import { Avatar } from '../../shared/avatar/avatar';
import { Icon } from '../../shared/icon/icon';
import { Picture } from '../../shared/picture/picture';
import { PageHero } from '../../shared/page-hero/page-hero';
import { ContactApi } from './contact-api';

type Status = 'idle' | 'sending' | 'sent' | 'rate-limited' | 'failed';
type Field = 'firstName' | 'lastName' | 'email' | 'subject' | 'message';

interface ContactModel {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  /** Honeypot. */
  website: string;
}

const EMPTY: ContactModel = {
  firstName: '',
  lastName: '',
  email: '',
  subject: '',
  message: '',
  website: '',
};

@Component({
  selector: 'app-contact',
  imports: [Avatar, FormField, Icon, PageHero, Picture],
  templateUrl: './contact.html',
})
export class Contact {
  private readonly store = inject(ContentStore);
  private readonly api = inject(ContactApi);
  protected readonly site = this.store.site;
  protected readonly team = this.store.coordinators;
  protected readonly hasTeam = computed(
    () => this.team().officer.length + this.team().member.length > 0,
  );
  protected readonly photo = computed(() => this.store.parallaxPhoto()?.image);
  protected readonly status = signal<Status>('idle');
  protected readonly sent = computed(() => this.status() === 'sent');

  private readonly model = signal<ContactModel>({ ...EMPTY });

  protected readonly contactForm = form(this.model, (path) => {
    required(path.firstName, { message: 'Enter your first name.' });
    required(path.lastName, { message: 'Enter your last name.' });
    required(path.email, { message: 'Enter a valid email address.' });
    required(path.subject, { message: 'Enter a subject.' });
    required(path.message, { message: 'Write a message.' });
    maxLength(path.firstName, 40, { message: 'Keep it under 40 characters.' });
    maxLength(path.lastName, 40, { message: 'Keep it under 40 characters.' });
    // One rule set, shared with the server, so the two can never drift apart.
    for (const field of ['email', 'subject', 'message'] as const) {
      validate(path[field], (ctx) => {
        const value = ctx.valueOf(path);
        const message = validateContact(this.toPayload(value))[field];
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
        "Contact St Stephen's OCYM Pandithitta: the unit president (vicar), secretary, treasurer and committee, plus the church address and a message form.",
      path: '/contact',
      jsonLd: [breadcrumbJsonLd(crumbs, this.site())],
    });
  }

  protected invalid(field: Field): 'true' | null {
    const state = this.contactForm[field]();
    return state.touched() && state.invalid() ? 'true' : null;
  }

  protected errorOf(field: Field): string {
    const state = this.contactForm[field]();
    return state.touched() ? (state.errors()[0]?.message ?? '') : '';
  }

  protected reset(): void {
    this.model.set({ ...EMPTY });
    this.status.set('idle');
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.contactForm, async () => {
      const payload = this.toPayload(this.model());
      if (isHoneypotTripped(payload)) {
        this.status.set('sent'); // Pretend success so bots learn nothing.
        return;
      }
      this.status.set('sending');
      this.status.set(await this.api.send(payload));
    });
  }

  private toPayload(value: ContactModel) {
    return {
      name: `${value.firstName} ${value.lastName}`.trim(),
      email: value.email,
      subject: value.subject,
      message: value.message,
      website: value.website,
    };
  }
}
