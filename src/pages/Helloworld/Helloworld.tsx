import { useState } from 'react';
import { Button } from '@/components/ui/button';

const TEST_CODE = `import { twd, screenDom, userEvent } from 'twd-js'
import { describe, it } from 'twd-js/runner'

describe('Hello World Page', () => {
  it('counts the clicks', async () => {
    await twd.visit('/')

    const button = await screenDom.findByText('Count is 0')
    await userEvent.click(button)

    twd.should(button, 'have.text', 'Count is 1')
  })
})`;

export default function Helloworld() {
  const [count, setCount] = useState(0);
  // Typing in the note changes only the content; adding it changes the layout.
  const [note, setNote] = useState('');
  const [notes, setNotes] = useState<string[]>([]);

  return (
    <div data-testid="snapshot-target" className="space-y-12 py-6">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="w-fit rounded-full border bg-accent px-3 py-1 text-[13px] font-semibold text-accent-foreground">
            React Router, data mode
          </p>
          <h1
            className="mt-5 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl"
            data-testid="welcome-title"
          >
            Welcome to TWD
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Test While Developing: the tests in the sidebar run here, in your real app, while you write it.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button
              onClick={() => setCount((count) => count + 1)}
              size="lg"
              className="min-w-40"
              data-testid="counter-button"
            >
              Count is {count}
            </Button>
            <p className="text-sm text-muted-foreground">
              Click the button to test TWD features
            </p>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Get started by reading the{' '}
            <a
              href="https://twd.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand underline underline-offset-4"
            >
              documentation
            </a>
            .
          </p>
        </div>

        <figure className="overflow-hidden rounded-lg border bg-card">
          <figcaption className="border-b px-4 py-2 font-mono text-xs text-muted-foreground">
            A test for this page
          </figcaption>
          <pre tabIndex={0} className="overflow-x-auto p-4 text-xs leading-6">
            <code>{TEST_CODE}</code>
          </pre>
        </figure>
      </section>

      <section className="max-w-xl space-y-3">
        <label htmlFor="note" className="text-sm font-medium">Note</label>
        <textarea
          id="note"
          data-testid="note-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-md border border-input bg-card p-3 text-sm"
          placeholder="Write a note..."
        />
        <Button variant="outline" data-testid="add-note" onClick={() => setNotes([...notes, note])}>
          Add note
        </Button>
        <ul data-testid="note-list" className="space-y-1 text-left text-sm">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
