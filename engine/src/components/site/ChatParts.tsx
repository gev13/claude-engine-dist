'use client';

import { useState } from 'react';
import SiteLink from '@/components/ui/SiteLink';
// Types only from lib/chat.ts: the module itself pulls in the theme's grammar, which the browser does not need.
import type { ChatPanelData, ChatPanelLink } from '@/lib/chat';
import { linkAttrs } from '@/lib/navigation';
import { Icon } from './icons';

/* The pieces the help panel and the guided conversation (3.41) both draw:
   a link, a question that opens on its answer, and the list of questions
   with its search. Split out of ChatShell in 3.41, unchanged. */

export type Content = { state: 'idle' } | { state: 'loading' } | { state: 'failed' } | { state: 'ready'; data: ChatPanelData };

export function ItemLink({ link }: { link: ChatPanelLink }) {
  if (!link) return null;
  const inner = (
    <>
      <span>{link.label}</span>
      <Icon.ArrowRight size={14} />
    </>
  );
  // A site path goes through SiteLink (language and trailing slash); anything else is a plain link.
  return link.href.startsWith('/') && !link.href.startsWith('//') ? (
    <SiteLink href={link.href} className="he-chat__link">
      {inner}
    </SiteLink>
  ) : (
    <a {...linkAttrs({ href: link.href })} className="he-chat__link">
      {inner}
    </a>
  );
}

type Question = ChatPanelData['groups'][number]['items'][number];

/** A search box appears once there are this many questions to look through. */
export const SEARCH_FROM = 8;

/** Lower case, accents and curly quotes folded, so "cafe" finds "Café" and "don't" finds "don’t". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").toLowerCase();
}

/**
 * Questions whose question or answer has a word starting with each word
 * typed, in the panel's order — "nda" finds "NDA", not "standards".
 */
export function searchQuestions<Q extends { question: string; answer: string }>(groups: { group: string; items: Q[] }[], query: string): Q[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const starts = words.map((word) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u'));
  return groups.flatMap((g) => g.items).filter((item) => {
    const hay = foldText(`${item.question} ${item.answer}`);
    return starts.every((start) => start.test(hay));
  });
}

export function QuestionItem({ item }: { item: Question }) {
  return (
    <details className="he-chat__qa">
      <summary>
        <span>{item.question}</span>
        <Icon.Chevron size={16} />
      </summary>
      <div className="he-chat__answer">
        {item.answer && <p>{item.answer}</p>}
        <ItemLink link={item.link} />
      </div>
    </details>
  );
}

/** The services and the questions, once they have arrived. */
export function ChatHome({ data, words }: { data: ChatPanelData; words: { search: string; noMatch: string } }) {
  const [query, setQuery] = useState('');
  const total = data.groups.reduce((n, g) => n + g.items.length, 0);
  const searching = query.trim().length > 0;
  const found = searching ? searchQuestions(data.groups, query) : [];
  // One group is a list; several are each a section that opens, so the panel starts as a short list of topics.
  const folded = data.groups.length > 1;
  return (
    <>
      {data.services.length > 0 && (
        <section className="he-chat__section" aria-labelledby="he-chat-services">
          <h3 id="he-chat-services" className="he-chat__heading">
            {data.servicesHeading}
          </h3>
          <ul className="he-chat__services">
            {data.services.map((service) => (
              <li key={service.id} className="he-chat__service">
                <p className="he-chat__service-title">{service.title}</p>
                {service.text && <p className="he-chat__service-text">{service.text}</p>}
                <ItemLink link={service.link} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.groups.length > 0 && (
        <section className="he-chat__section" aria-labelledby="he-chat-faq">
          <h3 id="he-chat-faq" className="he-chat__heading">
            {data.faqHeading}
          </h3>
          {total >= SEARCH_FROM && (
            <input
              type="search"
              className="he-chat__search"
              placeholder={words.search}
              aria-label={words.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {searching ? (
            <div className="he-chat__group">
              {found.map((item) => (
                <QuestionItem key={item.id} item={item} />
              ))}
              <p className="he-chat__found" role="status">
                {found.length === 0 ? words.noMatch : ''}
              </p>
            </div>
          ) : (
            data.groups.map(({ group, items }) =>
              folded && group ? (
                <details key={group} className="he-chat__group is-folded">
                  <summary className="he-chat__group-title">
                    <span>{group}</span>
                    <span className="he-chat__count">{items.length}</span>
                    <Icon.Chevron size={16} />
                  </summary>
                  {items.map((item) => (
                    <QuestionItem key={item.id} item={item} />
                  ))}
                </details>
              ) : (
                <div key={group || '-'} className="he-chat__group">
                  {group && <p className="he-chat__group-title">{group}</p>}
                  {items.map((item) => (
                    <QuestionItem key={item.id} item={item} />
                  ))}
                </div>
              ),
            )
          )}
        </section>
      )}
    </>
  );
}
