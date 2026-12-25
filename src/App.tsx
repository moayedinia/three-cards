// One screen: an idea goes in, three cards come out, and a card opens into a first scene. The visitor's own AI
// account writes both. The idea is never lost: it waits here while the visitor connects, declines or retries.

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import { dealQuestion, ideaOf, isDeal, MAX_IDEA, readCards, sceneQuestion, SYSTEM, titleOf } from './cards.ts';
import type { StoryCard } from './cards.ts';

const IDEA_KEY = 'three-cards-idea';
const EXAMPLES = ['A lighthouse keeper gets a letter from herself', 'Two rivals share the last train home'];

function savedIdea(): string {
  try {
    return sessionStorage.getItem(IDEA_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveIdea(idea: string) {
  try {
    sessionStorage.setItem(IDEA_KEY, idea);
  } catch {
    // Private browsing can refuse storage. The idea then lasts as long as the page.
  }
}

function Card({ card, writing, onOpen }: { card: StoryCard; writing: boolean; onOpen?: () => void }) {
  return (
    <li className="card">
      <h3>{card.title || '\u00a0'}</h3>
      <p>{card.hook}</p>
      {card.twist ? <p className="twist"><span>Twist</span> {card.twist}</p> : null}
      {onOpen && !writing ? <button type="button" className="quiet" onClick={onOpen}>Write the opening</button> : null}
    </li>
  );
}

// What the visitor reads and can do while no account answers. Each state says what happened to their idea.
function ConnectStep({ waiting }: { waiting: boolean }) {
  const { state, openPicker } = useAiConnect();
  const kept = waiting ? ' Your idea is saved and goes out once you connect.' : '';
  if (state.status === 'checking') {
    return waiting ? <p className="notice" role="status">Looking for your AI…</p> : null;
  }
  if (state.status === 'connecting' || state.status === 'signingIn') {
    return <p className="notice" role="status">Finish in the window that opened. Your idea stays here.</p>;
  }
  const declined = state.status === 'error' && state.reason === 'declined';
  const title = declined ? 'You said no, so nothing was sent'
    : state.status === 'error' ? 'The connection did not finish' : 'Connect the AI you already use';
  const text = declined ? 'Your idea is still here. You can connect whenever you like.'
    : state.status === 'error' ? 'Nothing was sent. Your idea is still here.'
      : `Your own account writes the cards, so there is nothing to pay on this page.${kept}`;
  return (
    <section className="notice" role="status">
      <h2>{title}</h2>
      <p>{text}</p>
      <button type="button" onClick={openPicker}>{state.status === 'error' ? 'Try again' : 'Connect your AI'}</button>
    </section>
  );
}

export function App() {
  const { state } = useAiConnect();
  const { turns, send, stop, reset, dropFailedTurn, busy, error, answering } = useAiChat({ system: SYSTEM });
  const [idea, setIdea] = useState(savedIdea);
  const [waiting, setWaiting] = useState(false);
  const resultRef = useRef<HTMLElement>(null);

  const deal = turns.findLast((turn) => isDeal(turn.question));
  const last = turns.at(-1);
  const scene = last && !isDeal(last.question) ? last : undefined;
  const cards = deal && !deal.blocked ? readCards(deal.answer) : [];
  const dealing = busy && last === deal;
  const unreadable = Boolean(deal && !dealing && !deal.failed && !deal.stopped && cards.length === 0);

  useEffect(() => saveIdea(idea), [idea]);

  // The idea the visitor sent before connecting goes out as soon as an account answers.
  useEffect(() => {
    if (waiting && answering) {
      setWaiting(false);
      void send(dealQuestion(idea.trim()));
    }
  }, [waiting, answering, idea, send]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = idea.trim();
    if (!text || busy) {
      return;
    }
    if (!answering) {
      setWaiting(true);
      return;
    }
    reset();
    void send(dealQuestion(text));
    resultRef.current?.scrollIntoView({ block: 'start' });
  };

  const retry = () => {
    const question = last?.question;
    dropFailedTurn();
    if (question) {
      void send(question);
    }
  };

  return (
    <main>
      <header>
        <h1>Three Cards</h1>
        <p>Write one line. Get three directions your story could take.</p>
      </header>

      <form onSubmit={submit}>
        <label htmlFor="idea">Your idea</label>
        <textarea id="idea" value={idea} rows={3} maxLength={MAX_IDEA} dir="auto" enterKeyHint="done"
          placeholder="A lighthouse keeper gets a letter from herself"
          onChange={(event) => setIdea(event.target.value)} />
        {idea ? null : (
          <div className="examples">
            {EXAMPLES.map((example) => (
              <button key={example} type="button" className="quiet" onClick={() => setIdea(example)}>{example}</button>
            ))}
          </div>
        )}
        {busy ? <button type="button" onClick={stop}>Stop</button>
          : <button type="submit" disabled={!idea.trim()}>Deal three cards</button>}
      </form>

      {answering ? (
        <p className="account">
          Written by {state.status === 'connected' ? `your ${state.providerName} account` : 'a free answer'}
        </p>
      ) : <ConnectStep waiting={waiting} />}

      <section ref={resultRef} aria-live="polite" aria-busy={busy}>
        {deal && cards.length > 0 ? <h2 dir="auto">{ideaOf(deal.question)}</h2> : null}
        {dealing && cards.length === 0 ? <p role="status">Dealing your cards…</p> : null}
        {cards.length > 0 ? (
          <ol className="cards" dir="auto">
            {cards.map((card, index) => (
              <Card key={index} card={card} writing={busy}
                onOpen={answering && card.twist ? () => void send(sceneQuestion(card)) : undefined} />
            ))}
          </ol>
        ) : null}
        {scene ? (
          <article className="scene" dir="auto">
            <h2>{titleOf(scene.question)}</h2>
            <p>{scene.answer || (busy ? 'Writing the opening…' : '')}</p>
          </article>
        ) : null}
        {last?.stopped ? <p role="status">Stopped. What was written stays here.</p> : null}
        {deal?.blocked ? <p role="status">{deal.answer}</p> : null}
        {unreadable && !deal?.blocked ? (
          <p role="alert">Your AI answered in a form this page cannot read. Deal again to retry.</p>
        ) : null}
        {error ? (
          <div className="notice" role="alert">
            <p>{error}</p>
            {last?.failed ? <button type="button" onClick={retry}>Try again</button> : null}
          </div>
        ) : null}
      </section>

      <footer>
        <p>Your idea goes to the AI account you connect, and this page keeps no copy on a server.</p>
        <p>Made by May with Claude Code. Runs on <a href="https://github.com/tensorpass/aiconnect">AI Connect</a>.</p>
      </footer>
    </main>
  );
}
