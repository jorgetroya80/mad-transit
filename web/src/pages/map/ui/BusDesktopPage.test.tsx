import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { server } from '@/shared/api/mocks/node';
import { BUS_FAVORITES_STORAGE_KEY } from '@/shared/config';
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

function stubGeolocation() {
  Object.defineProperty(navigator, 'geolocation', {
    value: {
      getCurrentPosition: (onSuccess: PositionCallback) =>
        onSuccess({ coords: { latitude: USER.lat, longitude: USER.lng } } as GeolocationPosition),
    },
    configurable: true,
  });
}

function renderDesktop(search = '?service=bus') {
  return renderWithRouter(undefined, { initialEntries: [`/${search}`] });
}

describe('BusDesktopPage', () => {
  beforeEach(() => {
    stubMatchMedia(true);
    stubGeolocation();
  });

  afterEach(() => {
    server.events.removeAllListeners();
    Reflect.deleteProperty(navigator, 'geolocation');
    map.props = [];
    localStorage.clear();
  });

  it('returns the focus to the favorite row the stop was opened from', async () => {
    const user = userEvent.setup();
    localStorage.setItem(BUS_FAVORITES_STORAGE_KEY, JSON.stringify(['72']));
    await renderDesktop();
    const favorites = await screen.findByRole('region', { name: 'Favoritas · 1' });
    const favoriteRow = await within(favorites).findByRole('button', { name: /^Parada 72/ });

    await user.click(favoriteRow);
    await user.click(await screen.findByRole('button', { name: 'Cerrar la ficha de la parada' }));

    expect(within(favorites).getByRole('button', { name: /^Parada 72/ })).toHaveFocus();
  });

  it('marks the stop of ?stop on the map without its popup, and leaves room for the card', async () => {
    await renderDesktop('?service=bus&stop=72');

    await screen.findByRole('region', { name: 'Puerta del Sol' });
    await waitFor(() => expect(lastMapProps().selectedId).toBe('72'));
    expect(lastMapProps()).not.toHaveProperty('popup');
    expect(lastMapProps().focusPadding).toEqual({ bottom: 0, right: 396 });
  });

  it('shows the app header with its title and subtitle', async () => {
    await renderDesktop();

    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('heading', { level: 1, name: 'Mad Transit' })).toBeInTheDocument();
    expect(header.getByText('Paradas y llegadas de la EMT en tiempo real')).toBeInTheDocument();
  });

  it('asks the nearby stops again from the refresh button of the header', async () => {
    const user = userEvent.setup();
    const requests: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (new URL(request.url).searchParams.has('near')) requests.push(request.url);
    });
    await renderDesktop();
    // The fixture's date is old, so the header offers «Reintentar»; a fresh one, «Actualizar».
    const refresh = await within(screen.getByRole('banner')).findByRole('button', {
      name: /^(Actualizar|Reintentar)$/,
    });
    const before = requests.length;

    await user.click(refresh);

    await waitFor(() => expect(requests.length).toBeGreaterThan(before));
  });
});
