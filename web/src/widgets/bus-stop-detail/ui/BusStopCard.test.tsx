import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { busArrivalsFixture, busStopsFixture } from '@/shared/api/mocks/fixtures';
import { server } from '@/shared/api/mocks/node';
import { BUS_FAVORITES_STORAGE_KEY, env } from '@/shared/config';
import type { GeoPosition } from '@/shared/lib';
import { expectNoAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { BusStopCard } from './BusStopCard';

const BUS_STOPS_URL = `${env.apiBaseUrl}/v1/bus/stops`;
const SOL: GeoPosition = { lat: 40.41702, lng: -3.70243 };
const BAD_GATEWAY = 502;
const MISSING_STOP = '99999999';

function renderCard(search = '?service=bus&stop=72') {
  return renderWithRouter(<BusStopCard center={SOL} />, { initialEntries: [`/${search}`] });
}

function findCard(name = 'Puerta del Sol') {
  return screen.findByRole('region', { name });
}

function countArrivalRequests() {
  const counter = { asked: 0 };
  server.use(
    http.get(`${BUS_STOPS_URL}/:number/arrivals`, () => {
      counter.asked += 1;
      return HttpResponse.json(busArrivalsFixture);
    }),
  );
  return counter;
}

describe('BusStopCard', () => {
  it('shows nothing without a stop in the URL', async () => {
    const { container } = await renderCard('?service=bus');

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the number, distance, name and address of the stop', async () => {
    await renderCard();

    const card = await findCard();
    expect(within(card).getByRole('heading', { level: 2, name: 'Puerta del Sol' })).toBeVisible();
    expect(within(card).getByText('Parada 72 · 12 m')).toBeInTheDocument();
    expect(within(card).getByText('Puerta del Sol nº 1')).toBeInTheDocument();
  });

  it('shows no distance for a stop beyond the nearby radius', async () => {
    server.use(http.get(BUS_STOPS_URL, () => HttpResponse.json({ ...busStopsFixture, stops: [] })));

    await renderCard();

    expect(within(await findCard()).getByText('Parada 72')).toBeInTheDocument();
  });

  it('shows the next arrivals with their update time, and the line table', async () => {
    await renderCard();

    const card = await findCard();
    expect(
      await within(card).findByRole('heading', { level: 3, name: 'Próximas llegadas' }),
    ).toBeInTheDocument();
    expect(within(card).getByText(/^Actualizado/)).toBeInTheDocument();
    expect(
      within(card).getByRole('table', { name: 'Líneas de la parada y horario de hoy' }),
    ).toBeInTheDocument();
  });

  it('keeps its header out of the scroll: only the body scrolls', async () => {
    await renderCard();

    const card = await findCard();
    const scroller = (
      await within(card).findByRole('heading', { name: 'Próximas llegadas' })
    ).closest('.overflow-y-auto');
    expect(scroller).not.toBeNull();
    expect(scroller).not.toContainElement(
      within(card).getByRole('button', { name: 'Cerrar la ficha de la parada' }),
    );
    expect(scroller).not.toContainElement(within(card).getByRole('heading', { level: 2 }));
    expect(card.parentElement).not.toHaveClass('overflow-y-auto');
  });

  it('closes with its button by removing ?stop', async () => {
    const user = userEvent.setup();
    const { router } = await renderCard();

    await user.click(
      within(await findCard()).getByRole('button', { name: 'Cerrar la ficha de la parada' }),
    );

    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('closes with Escape from inside it', async () => {
    const user = userEvent.setup();
    const { router } = await renderCard();
    within(await findCard())
      .getByRole('button', { name: 'Cerrar la ficha de la parada' })
      .focus();

    await user.keyboard('{Escape}');

    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('leaves the focus where it was when it opens', async () => {
    await renderCard();

    await findCard();
    expect(document.body).toHaveFocus();
  });

  it('shows a 404 as not found, asks for no arrivals and goes back to the list', async () => {
    const user = userEvent.setup();
    const arrivals = countArrivalRequests();
    const { router } = await renderCard(`?service=bus&stop=${MISSING_STOP}`);

    const card = await findCard(`Parada ${MISSING_STOP}`);
    expect(
      await within(card).findByText(
        `No hay ninguna parada de la EMT con el número ${MISSING_STOP}. Revisa el número que aparece en el poste.`,
      ),
    ).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    expect(arrivals.asked).toBe(0);

    await user.click(within(card).getByRole('button', { name: 'Volver a la lista' }));
    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('shows a 502 as a load error with a retry, not as not found', async () => {
    server.use(
      http.get(`${BUS_STOPS_URL}/:number`, () =>
        HttpResponse.json({ title: 'Bad Gateway', status: BAD_GATEWAY }, { status: BAD_GATEWAY }),
      ),
    );

    await renderCard();

    const card = await findCard('Parada 72');
    expect(await within(card).findByText('No se pudo cargar la parada')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(within(card).queryByText(/No hay ninguna parada/)).not.toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = await renderCard();
    await within(await findCard()).findByRole('heading', { name: 'Próximas llegadas' });

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });

  describe('favorite star', () => {
    afterEach(() => localStorage.clear());

    it('marks the stop as a favorite bus stop', async () => {
      const user = userEvent.setup();
      await renderCard();

      const star = within(await findCard()).getByRole('button', { name: 'Favorita' });
      expect(star).toHaveAttribute('aria-pressed', 'false');
      await user.click(star);

      expect(star).toHaveAttribute('aria-pressed', 'true');
      expect(localStorage.getItem(BUS_FAVORITES_STORAGE_KEY)).toBe('["72"]');
    });

    it('has no star while the stop loads', async () => {
      server.use(http.get(`${BUS_STOPS_URL}/:number`, () => delay('infinite')));
      await renderCard();

      const card = await findCard('Parada 72');
      expect(within(card).queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });

    it('has no star for a stop that is not found', async () => {
      await renderCard(`?service=bus&stop=${MISSING_STOP}`);

      const card = await findCard(`Parada ${MISSING_STOP}`);
      await within(card).findByText(/No hay ninguna parada/);
      expect(within(card).queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });

    it('has no star after a load error', async () => {
      server.use(
        http.get(`${BUS_STOPS_URL}/:number`, () =>
          HttpResponse.json({ title: 'Bad Gateway', status: BAD_GATEWAY }, { status: BAD_GATEWAY }),
        ),
      );
      await renderCard();

      const card = await findCard('Parada 72');
      await within(card).findByText('No se pudo cargar la parada');
      expect(within(card).queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });
  });
});
