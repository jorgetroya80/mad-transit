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
