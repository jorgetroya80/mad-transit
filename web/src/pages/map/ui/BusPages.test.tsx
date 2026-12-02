import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { nearbyBusStopsFixture } from '@/shared/api/mocks/fixtures';
import { server } from '@/shared/api/mocks/node';
import { BUS_FAVORITES_STORAGE_KEY, env } from '@/shared/config';
import type { ComponentProps } from 'react';
import type * as SharedUi from '@/shared/ui';
import { stubMatchMedia } from '../../../../test/matchMedia';
import { renderWithRouter } from '../../../../test/renderWithRouter';

type MapProps = ComponentProps<typeof SharedUi.BaseMap>;

const map = vi.hoisted(() => ({ props: [] as MapProps[] }));

// jsdom has no WebGL: the map is a plain element here, which keeps the props it got.
vi.mock('@/shared/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof SharedUi>()),
  BaseMap: (props: MapProps) => {
    map.props.push(props);
    return <div data-testid="base-map" />;
  },
}));

function lastMapProps(): MapProps {
  const props = map.props.at(-1);
  if (!props) throw new Error('The map was not rendered');
  return props;
}

const USER = { lat: 40.4169, lng: -3.7033 };
const PERMISSION_DENIED = 1;
const STOP_LABEL = /^Parada 72, Puerta del Sol/;

// The location answers at once; `denied` makes the browser refuse it.
function stubGeolocation({ denied = false } = {}) {
  Object.defineProperty(navigator, 'geolocation', {
    value: {
      getCurrentPosition: (onSuccess: PositionCallback, onError?: PositionErrorCallback) => {
        if (denied)
          onError?.({ code: PERMISSION_DENIED, PERMISSION_DENIED } as GeolocationPositionError);
        else
          onSuccess({ coords: { latitude: USER.lat, longitude: USER.lng } } as GeolocationPosition);
      },
    },
    configurable: true,
  });
}

function renderBus(initialEntry: string) {
  return renderWithRouter(undefined, { initialEntries: [initialEntry] });
}

function sheetHandle(name: string) {
  return screen.getByRole('button', { name });
}

function emtLinks() {
  return screen.getAllByRole('link', { name: 'EMT de Madrid' });
}

describe('bus pages', () => {
  beforeEach(() => stubGeolocation());
  afterEach(() => {
    map.props = [];
    localStorage.clear();
  });

  describe('from md', () => {
    beforeEach(() => stubMatchMedia(true));

    it('lists the nearby stops in the Paradas panel, next to their map', async () => {
      await renderBus('/?service=bus');

      expect(screen.getByRole('region', { name: 'Paradas' })).toBeInTheDocument();
      expect(screen.getByTestId('base-map')).toBeInTheDocument();
      expect(await screen.findByRole('button', { name: STOP_LABEL })).toBeInTheDocument();
    });

    it('lists the stops from Sol, with their distances, when the permission is denied', async () => {
      stubGeolocation({ denied: true });

      await renderBus('/?service=bus');

      expect(
        await screen.findByText(
          'No has dado permiso de ubicación: mostrando paradas cerca de la Puerta del Sol',
        ),
      ).toBeInTheDocument();
      expect(await screen.findByRole('button', { name: STOP_LABEL })).toHaveAccessibleName(
        expect.stringContaining('12 metros'),
      );
    });

    it('opens the stop typed in the search, as when it is tapped on the map', async () => {
      const user = userEvent.setup();
      const { router } = await renderBus('/?service=bus');

      await user.type(screen.getByRole('searchbox', { name: 'Buscar parada' }), '72{Enter}');

      await waitFor(() => expect(router.state.location.href).toBe('/?service=bus&stop=72'));
    });

    it('credits EMT at the foot of the Paradas panel', async () => {
      await renderBus('/?service=bus');

      const panel = screen.getByRole('region', { name: 'Paradas' });
      expect(await within(panel).findByRole('link', { name: 'EMT de Madrid' })).toHaveAttribute(
        'href',
        'https://www.emtmadrid.es',
      );
    });

    it('credits EMT once with the card of ?stop open, in the panel', async () => {
      await renderBus('/?service=bus&stop=72');

      await screen.findByRole('table', { name: 'Líneas de la parada y horario de hoy' });
      const [link] = emtLinks();
      expect(emtLinks()).toHaveLength(1);
      expect(screen.getByRole('region', { name: 'Paradas' })).toContainElement(link ?? null);
    });

    it('writes ?stop when a stop is tapped', async () => {
      const user = userEvent.setup();
      const { router } = await renderBus('/?service=bus');

      await user.click(await screen.findByRole('button', { name: STOP_LABEL }));

      expect(router.state.location.href).toBe('/?service=bus&stop=72');
    });

    it('keeps the nearby list beside the card of ?stop, with its row marked', async () => {
      await renderBus('/?service=bus&stop=72');

      expect(
        await screen.findByRole('table', { name: 'Líneas de la parada y horario de hoy' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Paradas cercanas' })).toBeInTheDocument();
      expect(await screen.findByRole('button', { name: STOP_LABEL })).toHaveAttribute(
        'aria-current',
        'true',
      );
      expect(screen.queryByRole('button', { name: 'Volver a la lista' })).not.toBeInTheDocument();
    });

    it('changes the card when another row is tapped', async () => {
      const user = userEvent.setup();
      const [sol] = nearbyBusStopsFixture.stops;
      const other = { ...sol, number: '73', name: 'Sol-Sevilla', distanceMeters: 90 };
      server.use(
        http.get(`${env.apiBaseUrl}/v1/bus/stops`, () =>
          HttpResponse.json({ ...nearbyBusStopsFixture, stops: [sol, other] }),
        ),
      );
      const { router } = await renderBus('/?service=bus&stop=72');
      await screen.findByRole('region', { name: 'Puerta del Sol' });

      await user.click(await screen.findByRole('button', { name: /^Parada 73,/ }));

      expect(router.state.location.href).toBe('/?service=bus&stop=73');
      // Stop 73 is not in the mocked list, so its card is named by its number.
      expect(await screen.findByRole('region', { name: 'Parada 73' })).toBeInTheDocument();
    });

    it('returns the focus to the row of the stop when its card closes', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus');
      await user.click(await screen.findByRole('button', { name: STOP_LABEL }));

      await user.click(await screen.findByRole('button', { name: 'Cerrar la ficha de la parada' }));

      expect(screen.getByRole('button', { name: STOP_LABEL })).toHaveFocus();
    });

    it('focuses the list heading when a card opened from a link closes', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus&stop=72');

      await user.click(await screen.findByRole('button', { name: 'Cerrar la ficha de la parada' }));

      expect(screen.getByRole('heading', { name: 'Paradas cercanas' })).toHaveFocus();
    });

    it('says in the card that the stop of ?stop does not exist, keeping the list', async () => {
      await renderBus('/?service=bus&stop=99999999');

      expect(await screen.findByText(/^No hay ninguna parada de la EMT/)).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Paradas cercanas' })).toBeInTheDocument();
    });
  });

  describe('below md', () => {
    beforeEach(() => stubMatchMedia(false));

    it('opens the sheet when ?stop arrives while it is hidden', async () => {
      const user = userEvent.setup();
      const { router } = await renderBus('/?service=bus');
      await user.click(sheetHandle('Ocultar lista'));
      expect(sheetHandle('Mostrar paradas cercanas')).toHaveAttribute('aria-expanded', 'false');

      await act(async () => router.history.push('/?service=bus&stop=72'));

      expect(await screen.findByRole('button', { name: 'Ocultar detalle' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('credits EMT at the foot of the stop list in the sheet', async () => {
      await renderBus('/?service=bus');

      const body = document.getElementById(
        sheetHandle('Ocultar lista').getAttribute('aria-controls') ?? '',
      ) as HTMLElement;
      expect(await within(body).findByRole('link', { name: 'EMT de Madrid' })).toHaveAttribute(
        'href',
        'https://www.emtmadrid.es',
      );
    });

    it('credits EMT once, at the foot of the open stop, in place of the list', async () => {
      await renderBus('/?service=bus&stop=72');

      await screen.findByRole('list', { name: 'Líneas de la parada' });
      const links = await screen.findAllByRole('link', { name: 'EMT de Madrid' });
      expect(links).toHaveLength(1);
      const body = document.getElementById(
        sheetHandle('Ocultar detalle').getAttribute('aria-controls') ?? '',
      ) as HTMLElement;
      expect(body).toContainElement(links[0] ?? null);
    });

    it('shows the detail of ?stop in the sheet', async () => {
      await renderBus('/?service=bus&stop=72');

      expect(await screen.findByRole('list', { name: 'Líneas de la parada' })).toBeInTheDocument();
    });

    it('keeps the name of the open stop and «Volver a la lista» out of the part that scrolls', async () => {
      await renderBus('/?service=bus&stop=72');

      const name = await screen.findByRole('heading', { name: 'Puerta del Sol' });
      const body = document.getElementById(
        sheetHandle('Ocultar detalle').getAttribute('aria-controls') ?? '',
      ) as HTMLElement;
      expect(body).toContainElement(screen.getByRole('list', { name: 'Líneas de la parada' }));
      expect(body).not.toContainElement(name);
      expect(body).not.toContainElement(screen.getByRole('button', { name: 'Volver a la lista' }));
    });

    it('names the sheet and its handle after the open stop, and back after the list', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus&stop=72');

      expect(screen.getByRole('region', { name: 'Detalle de la parada' })).toBeInTheDocument();
      await user.click(await screen.findByRole('button', { name: 'Volver a la lista' }));

      expect(screen.getByRole('region', { name: 'Paradas' })).toBeInTheDocument();
      expect(sheetHandle('Ocultar lista')).toBeInTheDocument();
    });

    it('names the hidden sheet after the open stop', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus&stop=72');
      await screen.findByRole('heading', { name: 'Puerta del Sol' });

      await user.click(sheetHandle('Ocultar detalle'));

      expect(sheetHandle('Mostrar detalle · Puerta del Sol')).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    it('names the hidden sheet after the number while the stop loads', async () => {
      const user = userEvent.setup();
      server.use(http.get(`${env.apiBaseUrl}/v1/bus/stops/:number`, () => delay('infinite')));
      await renderBus('/?service=bus&stop=72');

      await user.click(sheetHandle('Ocultar detalle'));

      expect(sheetHandle('Mostrar detalle · Parada 72')).toBeInTheDocument();
    });

    it('names the hidden sheet after a stop that is not found', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus&stop=99999999');
      await screen.findByRole('heading', { name: 'Parada no encontrada' });

      await user.click(sheetHandle('Ocultar detalle'));

      expect(sheetHandle('Mostrar detalle · Parada no encontrada')).toBeInTheDocument();
    });

    it('moves the focus to the stop name when it opens from its row, and back on close', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus');

      await user.click(await screen.findByRole('button', { name: STOP_LABEL }));
      expect(await screen.findByRole('heading', { name: 'Puerta del Sol' })).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'Volver a la lista' }));

      expect(await screen.findByRole('button', { name: STOP_LABEL })).toHaveFocus();
    });

    it('returns the focus to the favorite row the stop was opened from', async () => {
      const user = userEvent.setup();
      localStorage.setItem(BUS_FAVORITES_STORAGE_KEY, JSON.stringify(['72']));
      await renderBus('/?service=bus');
      const favorites = await screen.findByRole('region', { name: 'Favoritas · 1' });

      await user.click(await within(favorites).findByRole('button', { name: STOP_LABEL }));
      await user.click(await screen.findByRole('button', { name: 'Volver a la lista' }));

      const favoritesAgain = await screen.findByRole('region', { name: 'Favoritas · 1' });
      expect(within(favoritesAgain).getByRole('button', { name: STOP_LABEL })).toHaveFocus();
    });

    it('focuses the list heading when a stop opened from a link closes', async () => {
      const user = userEvent.setup();
      await renderBus('/?service=bus&stop=72');

      await user.click(await screen.findByRole('button', { name: 'Volver a la lista' }));

      expect(await screen.findByRole('heading', { name: 'Paradas cercanas' })).toHaveFocus();
    });

    it('marks the stop of ?stop on the map without a popup', async () => {
      await renderBus('/?service=bus&stop=72');

      await screen.findByRole('list', { name: 'Líneas de la parada' });
      await waitFor(() => expect(lastMapProps().selectedId).toBe('72'));
      expect(lastMapProps()).not.toHaveProperty('popup');
    });

    it('has the stop search over the map', async () => {
      await renderBus('/?service=bus');

      expect(screen.getByRole('searchbox', { name: 'Buscar parada' })).toBeInTheDocument();
    });
  });
});
