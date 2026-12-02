import { useRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useStopListFocusReturn } from './useStopListFocusReturn';

// A list with the DOM contract of widgets/bus-stop-list, beside a card that takes the focus as
// its close button would.
function Page({ openStop }: { openStop?: string }) {
  const panelRef = useStopListFocusReturn(openStop);
  return (
    <>
      <div ref={panelRef}>
        <section data-stop-list="">
          <h3 tabIndex={-1}>Paradas cercanas</h3>
          <ul>
            <li data-stop-number="72">
              <button type="button">Parada 72</button>
            </li>
            <li data-stop-number="73">
              <button type="button">Parada 73</button>
            </li>
          </ul>
        </section>
      </div>
      <button type="button">Cerrar la ficha de la parada</button>
    </>
  );
}

function row(number: string) {
  return screen.getByRole('button', { name: `Parada ${number}` });
}

function heading() {
  return screen.getByRole('heading', { name: 'Paradas cercanas' });
}

function focusCard() {
  screen.getByRole('button', { name: 'Cerrar la ficha de la parada' }).focus();
}

describe('useStopListFocusReturn', () => {
  it('returns the focus to the row the closed stop was opened from', async () => {
    const { rerender } = render(<Page />);
    await userEvent.click(row('72'));
    rerender(<Page openStop="72" />);
    focusCard();

    rerender(<Page />);

    expect(row('72')).toHaveFocus();
  });

  it('returns it to the last row chosen when the stop changed from the list', async () => {
    const { rerender } = render(<Page />);
    await userEvent.click(row('72'));
    rerender(<Page openStop="72" />);
    await userEvent.click(row('73'));
    rerender(<Page openStop="73" />);
    focusCard();

    rerender(<Page />);

    expect(row('73')).toHaveFocus();
  });

  it('focuses the list heading when the stop was not opened from the list', () => {
    const { rerender } = render(<Page openStop="72" />);
    focusCard();

    rerender(<Page />);

    expect(heading()).toHaveFocus();
  });

  it('focuses the list heading when another stop was opened after the row', async () => {
    const { rerender } = render(<Page />);
    await userEvent.click(row('72'));
    rerender(<Page openStop="72" />);
    rerender(<Page openStop="99" />);
    focusCard();

    rerender(<Page />);

    expect(heading()).toHaveFocus();
  });

  it('leaves the focus where it is when a stop opens', async () => {
    const { rerender } = render(<Page />);
    await userEvent.click(row('72'));

    rerender(<Page openStop="72" />);

    expect(row('72')).toHaveFocus();
  });
});

// The mobile sheet: the list unmounts while a stop is open, and the hidden sheet is inert.
function SheetPage({ openStop, isHidden = false }: { openStop?: string; isHidden?: boolean }) {
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const listFallback = useRef<HTMLButtonElement>(null);
  const panelRef = useStopListFocusReturn(openStop, { detailHeading, listFallback });
  return (
    <>
      <button ref={listFallback} type="button">
        Ocultar
      </button>
      <section inert={isHidden}>
        {openStop === undefined ? (
          <div ref={panelRef}>
            <section data-stop-list="">
              <h3 tabIndex={-1}>Paradas cercanas</h3>
              <ul>
                <li data-stop-number="72">
                  <button type="button">Parada 72</button>
                </li>
              </ul>
            </section>
          </div>
        ) : (
          <h2 ref={detailHeading} tabIndex={-1}>
            Puerta del Sol
          </h2>
        )}
      </section>
    </>
  );
}

describe('useStopListFocusReturn in the sheet', () => {
  it('moves the focus to the stop name when the stop opens from its row', async () => {
    const { rerender } = render(<SheetPage />);
    await userEvent.click(row('72'));

    rerender(<SheetPage openStop="72" />);

    expect(screen.getByRole('heading', { name: 'Puerta del Sol' })).toHaveFocus();
  });

  it('leaves the focus where it is when the stop opens from elsewhere', () => {
    const { rerender } = render(<SheetPage />);

    rerender(<SheetPage openStop="72" />);

    expect(document.body).toHaveFocus();
  });

  it('returns the focus to the row once the list is back', async () => {
    const { rerender } = render(<SheetPage />);
    await userEvent.click(row('72'));
    rerender(<SheetPage openStop="72" />);

    rerender(<SheetPage />);

    expect(row('72')).toHaveFocus();
  });

  it('gives the focus to the fallback when the list comes back in the hidden sheet', async () => {
    const { rerender } = render(<SheetPage />);
    await userEvent.click(row('72'));
    rerender(<SheetPage openStop="72" isHidden />);

    rerender(<SheetPage isHidden />);

    expect(screen.getByRole('button', { name: 'Ocultar' })).toHaveFocus();
  });
});

// The same stop in two sections: favorites first, then the nearby ones.
function TwoSectionPage({ openStop }: { openStop?: string }) {
  const panelRef = useStopListFocusReturn(openStop);
  return (
    <>
      <div ref={panelRef}>
        {['favorites', 'nearby'].map((section) => (
          <section key={section} data-stop-list={section}>
            <h3 tabIndex={-1}>{section === 'favorites' ? 'Favoritas' : 'Paradas cercanas'}</h3>
            <ul>
              <li data-stop-number="72">
                <button type="button">{`Parada 72 en ${section}`}</button>
              </li>
            </ul>
          </section>
        ))}
      </div>
      <button type="button">Cerrar la ficha de la parada</button>
    </>
  );
}

describe('useStopListFocusReturn with the stop in two sections', () => {
  it.each(['favorites', 'nearby'])(
    'returns the focus to the row in %s the stop was opened from',
    async (section) => {
      const { rerender } = render(<TwoSectionPage />);
      await userEvent.click(screen.getByRole('button', { name: `Parada 72 en ${section}` }));
      rerender(<TwoSectionPage openStop="72" />);
      focusCard();

      rerender(<TwoSectionPage />);

      expect(screen.getByRole('button', { name: `Parada 72 en ${section}` })).toHaveFocus();
    },
  );

  it('focuses the first list heading, «Favoritas», when the stop was not opened from the list', () => {
    const { rerender } = render(<TwoSectionPage openStop="72" />);
    focusCard();

    rerender(<TwoSectionPage />);

    expect(screen.getByRole('heading', { name: 'Favoritas' })).toHaveFocus();
  });
});
