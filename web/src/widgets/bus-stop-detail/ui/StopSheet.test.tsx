import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import {
  busArrivalsFixture,
  busStopDetailFixture,
  busStopsFixture,
} from '@/shared/api/mocks/fixtures';
import { server } from '@/shared/api/mocks/node';
import { BUS_FAVORITES_STORAGE_KEY, env } from '@/shared/config';
import type { GeoPosition } from '@/shared/lib';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { expectNoAxeViolations } from '../../../../test/axe';
import { findStaleNotice } from '../../../../test/staleNotice';
import { StopSheetBody, StopSheetHeader } from './StopSheet';

const BUS_STOPS_URL = `${env.apiBaseUrl}/v1/bus/stops`;
const SOL: GeoPosition = { lat: 40.41702, lng: -3.70243 };
const BAD_GATEWAY = 502;
const UNAVAILABLE = 503;
const TOO_MANY_REQUESTS = 429;
const RETRY_AFTER_SECONDS = '60';
const FAILURE_TEXT = 'No se pudo cargar la parada';

// The sheet puts the header in its fixed slot and the body in the part that scrolls.
function renderDetail(number = '72') {
  return renderWithRouter(
    <>
      <StopSheetHeader number={number} center={SOL} />
      <StopSheetBody number={number} center={SOL} />
    </>,
    { initialEntries: [`/?service=bus&stop=${number}`] },
  );
}

function respondDetail(resolver: () => Response) {
  server.use(http.get(`${BUS_STOPS_URL}/:number`, resolver));
}

function failDetail(status: number, headers: Record<string, string> = {}) {
  respondDetail(() => HttpResponse.json({ title: 'Failed', status }, { status, headers }));
}

function findLines() {
  return screen.findByRole('list', { name: 'Líneas de la parada' });
}

describe('StopSheetHeader and StopSheetBody', () => {
  it('shows the number, name, address and the distance from the nearby stops', async () => {
    await renderDetail();

    expect(await screen.findByRole('heading', { name: 'Puerta del Sol' })).toBeInTheDocument();
    expect(screen.getByText('Parada 72 · 12 m')).toBeInTheDocument();
    expect(screen.getByText('Puerta del Sol nº 1')).toBeInTheDocument();
  });

  it('shows no distance for a stop beyond the nearby radius', async () => {
    server.use(http.get(BUS_STOPS_URL, () => HttpResponse.json({ ...busStopsFixture, stops: [] })));

    await renderDetail();

    expect(await screen.findByRole('heading', { name: 'Puerta del Sol' })).toBeInTheDocument();
    expect(screen.getByText('Parada 72')).toBeInTheDocument();
  });

  it('lists one row per line', async () => {
    await renderDetail();

    const list = await findLines();
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the line data, with the night line in text', async () => {
    await renderDetail();

    const lines = await findLines();
    expect(within(lines).getByText('Hacia Cibeles')).toBeInTheDocument();
    expect(within(lines).getByText(/^23:30–05:30 · cada /)).toBeInTheDocument();
    expect(within(lines).getByText('Nocturno')).toBeInTheDocument();
    expect(within(lines).getByText(/8–12 min/)).toBeInTheDocument();
    expect(within(lines).getAllByText('Nocturno')).toHaveLength(1);
  });

  it('shows a 404 as not found, without retry, and goes back to the list', async () => {
    const user = userEvent.setup();
    const { router } = await renderDetail('99999999');

    expect(
      await screen.findByRole('heading', { name: 'Parada no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    // The header has its own «Volver a la lista»; the notice's comes after it.
    const [, noticeBack] = screen.getAllByRole('button', { name: 'Volver a la lista' });
    await user.click(noticeBack as HTMLElement);

    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('says which number has no stop, and keeps that number in the header', async () => {
    await renderDetail('99999');

    expect(
      await screen.findByText(
        'No hay ninguna parada de la EMT con el número 99999. Revisa el número que aparece en el poste.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Parada 99999' })).toBeInTheDocument();
  });

  it('does not ask for the arrivals of a stop that is not found', async () => {
    let asked = 0;
    server.use(
      http.get(`${BUS_STOPS_URL}/:number/arrivals`, () => {
        asked += 1;
        return HttpResponse.json(busArrivalsFixture);
      }),
    );

    await renderDetail('99999999');

    expect(
      await screen.findByRole('heading', { name: 'Parada no encontrada' }),
    ).toBeInTheDocument();
    expect(asked).toBe(0);
  });

  it('shows the arrivals, and keeps the lines when they fail', async () => {
    server.use(
      http.get(`${BUS_STOPS_URL}/:number/arrivals`, () =>
        HttpResponse.json({ title: 'Bad Gateway', status: BAD_GATEWAY }, { status: BAD_GATEWAY }),
      ),
    );

    await renderDetail();

    expect(await screen.findByText('Llegadas no disponibles')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Líneas de la parada' })).toBeInTheDocument();
  });

  it('shows the address, the next arrivals with their age, and then the lines', async () => {
    await renderDetail();

    const arrivals = await screen.findByRole('heading', { level: 3, name: 'Próximas llegadas' });
    expect(await screen.findByText(/^Actualizado/)).toBeInTheDocument();
    const lines = screen.getByRole('heading', {
      level: 3,
      name: 'Líneas de esta parada · horario de hoy',
    });
    expect(screen.getByText('Puerta del Sol nº 1')).toBeInTheDocument();
    expect(arrivals.compareDocumentPosition(lines)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it.each([
    ['header', () => screen.getByRole('button', { name: 'Volver a la lista' })],
    ['body', () => screen.getByRole('heading', { level: 3, name: 'Próximas llegadas' })],
  ])('closes the detail with Escape from its %s', async (_part, target) => {
    const user = userEvent.setup();
    const { router } = await renderDetail();
    await screen.findByRole('heading', { level: 3, name: 'Próximas llegadas' });
    const element = target();
    element.tabIndex = -1;
    element.focus();

    await user.keyboard('{Escape}');

    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('has no axe violations with a stop open', async () => {
    const { container } = await renderDetail();
    await screen.findByRole('list', { name: 'Líneas de la parada' });

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });

  it('closes the detail with its back button', async () => {
    const user = userEvent.setup();
    const { router } = await renderDetail();

    await user.click(await screen.findByRole('button', { name: 'Volver a la lista' }));

    expect(router.state.location.href).toBe('/?service=bus');
  });

  it('keeps the stop with a stale notice when the API says it is old', async () => {
    respondDetail(() => HttpResponse.json({ ...busStopDetailFixture, stale: true }));

    await renderDetail();

    expect(await screen.findByRole('heading', { name: 'Puerta del Sol' })).toBeInTheDocument();
    expect(await findStaleNotice()).toBeInTheDocument();
  });

  it('offers a retry after a failure, and shows the stop when it works', async () => {
    const user = userEvent.setup();
    let calls = 0;
    respondDetail(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({ title: 'Bad Gateway', status: BAD_GATEWAY }, { status: BAD_GATEWAY })
        : HttpResponse.json(busStopDetailFixture);
    });

    await renderDetail();

    expect(await screen.findByText(FAILURE_TEXT)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Puerta del Sol' })).toBeInTheDocument();
  });

  it('offers a retry when there is no response at all', async () => {
    respondDetail(() => HttpResponse.error());

    await renderDetail();

    expect(await screen.findByText(FAILURE_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
  });

  it.each([
    ['503', UNAVAILABLE],
    ['429', TOO_MANY_REQUESTS],
  ])('keeps "Reintentar" waiting for Retry-After after a %s', async (_status, status) => {
    failDetail(status, { 'Retry-After': RETRY_AFTER_SECONDS });

    await renderDetail();

    expect(await screen.findByText(FAILURE_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDisabled();
  });

  describe('favorite star', () => {
    afterEach(() => localStorage.clear());

    it('marks the stop as a favorite bus stop from the header', async () => {
      const user = userEvent.setup();
      await renderDetail();
      await screen.findByRole('heading', { name: 'Puerta del Sol' });

      const star = screen.getByRole('button', { name: 'Favorita' });
      await user.click(star);

      expect(star).toHaveAttribute('aria-pressed', 'true');
      expect(localStorage.getItem(BUS_FAVORITES_STORAGE_KEY)).toBe('["72"]');
    });

    it('has no star while the stop loads', async () => {
      server.use(http.get(`${BUS_STOPS_URL}/:number`, () => delay('infinite')));
      await renderDetail();

      expect(await screen.findByRole('heading', { name: 'Parada 72' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });

    it('has no star for a stop that is not found', async () => {
      await renderDetail('99999999');

      await screen.findByRole('heading', { name: 'Parada no encontrada' });
      expect(screen.queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });

    it('has no star after a load error', async () => {
      failDetail(BAD_GATEWAY);
      await renderDetail();

      await screen.findByText(FAILURE_TEXT);
      expect(screen.queryByRole('button', { name: 'Favorita' })).not.toBeInTheDocument();
    });
  });

  describe('EMT credit', () => {
    function findEmtLink() {
      return screen.findByRole('link', { name: 'EMT de Madrid' });
    }

    it('credits EMT at the foot of a loaded stop', async () => {
      await renderDetail();

      await findLines();
      expect(await findEmtLink()).toHaveAttribute('href', 'https://www.emtmadrid.es');
    });

    it('credits EMT while the stop loads', async () => {
      server.use(http.get(`${BUS_STOPS_URL}/:number`, () => delay('infinite')));

      await renderDetail();

      expect(await findEmtLink()).toHaveAttribute('href', 'https://www.emtmadrid.es');
    });

    it('credits EMT for a stop that is not found', async () => {
      await renderDetail('99999999');

      await screen.findByRole('heading', { name: 'Parada no encontrada' });
      expect(await findEmtLink()).toHaveAttribute('href', 'https://www.emtmadrid.es');
    });

    it('credits EMT when the stop fails to load', async () => {
      failDetail(BAD_GATEWAY);

      await renderDetail();

      expect(await screen.findByText(FAILURE_TEXT)).toBeInTheDocument();
      expect(await findEmtLink()).toHaveAttribute('href', 'https://www.emtmadrid.es');
    });
  });
});
