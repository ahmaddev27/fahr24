import type { Coordinates, PlacePredictionDto } from '@fahr24/contracts';
import type { ApiErrorKind } from '../api/client';
import type { PlacesClient } from '../api/places';
import { generateSessionToken } from './sessionToken';

export const DEFAULT_DEBOUNCE_MS = 300;

export interface SelectedPlace {
  placeId: string;
  description: string;
  location: Coordinates;
}

export interface AutocompleteState {
  query: string;
  status: 'idle' | 'loading' | 'success' | 'empty' | 'error';
  predictions: PlacePredictionDto[];
  errorKind: ApiErrorKind | null;
  /** True while placeDetails is in flight after the user picked a prediction. */
  resolving: boolean;
  selected: SelectedPlace | null;
}

export interface AutocompleteOptions {
  client: PlacesClient;
  onSelect?: (place: SelectedPlace) => void;
  /** Called when the user edits the text after a selection, so the parent can drop stale coordinates. */
  onClear?: () => void;
  debounceMs?: number;
  createToken?: () => string;
}

const INITIAL: AutocompleteState = {
  query: '',
  status: 'idle',
  predictions: [],
  errorKind: null,
  resolving: false,
  selected: null,
};

/**
 * Framework-free state machine behind the address field.
 *
 * Places session lifecycle: a token is created when the user starts typing a fresh query, reused for
 * every autocomplete call and the final details call, and discarded after details succeeds so the
 * next query starts a new billing session. Query text is never logged.
 */
export class AutocompleteController {
  private state: AutocompleteState = INITIAL;
  private token: string | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sequence = 0;
  private failedSelection: PlacePredictionDto | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly debounceMs: number;
  private readonly createToken: () => string;

  constructor(private readonly options: AutocompleteOptions) {
    this.debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.createToken = options.createToken ?? generateSessionToken;
  }

  getState = (): AutocompleteState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  setQuery(text: string): void {
    this.cancelPending();
    const hadSelection = this.state.selected !== null;
    if (text.trim() === '') {
      this.update({ ...INITIAL, query: text });
    } else {
      this.token ??= this.createToken();
      this.update({ ...INITIAL, query: text, status: 'loading' });
      const run = this.sequence;
      this.timer = setTimeout(() => void this.search(text, run), this.debounceMs);
    }
    if (hadSelection) this.options.onClear?.();
  }

  async select(prediction: PlacePredictionDto): Promise<void> {
    const token = this.token;
    if (!token) return;
    this.cancelPending();
    const run = this.sequence;
    this.update({ ...this.state, query: prediction.description, resolving: true, errorKind: null });
    const result = await this.options.client.placeDetails({
      placeId: prediction.placeId,
      sessionToken: token,
    });
    if (run !== this.sequence) return;
    if (result.status === 'error') {
      this.failedSelection = prediction;
      this.update({ ...this.state, resolving: false, status: 'error', errorKind: result.kind });
      return;
    }
    const selected = { ...prediction, location: result.location };
    this.token = null; // session ends with a successful details call
    this.update({ ...INITIAL, query: prediction.description, selected });
    this.options.onSelect?.(selected);
  }

  /** Repeats whatever failed last (the details call or the search); a no-op without an error. */
  async retry(): Promise<void> {
    if (this.state.status !== 'error') return;
    if (this.failedSelection) return this.select(this.failedSelection);
    this.cancelPending();
    const run = this.sequence;
    this.update({ ...this.state, status: 'loading', errorKind: null });
    await this.search(this.state.query, run);
  }

  /** Shows an already-resolved place (e.g. a favorite) without a Places session or onSelect callback. */
  prefill(place: SelectedPlace): void {
    this.cancelPending();
    this.token = null;
    this.update({ ...INITIAL, query: place.description, selected: place });
  }

  dispose(): void {
    this.cancelPending();
    this.listeners.clear();
  }

  private async search(text: string, run: number): Promise<void> {
    const sessionToken = this.token;
    if (!sessionToken || run !== this.sequence) return;
    const result = await this.options.client.autocomplete({ query: text, sessionToken });
    if (run !== this.sequence) return;
    if (result.status === 'error') {
      this.update({ ...this.state, status: 'error', errorKind: result.kind });
    } else if (result.status === 'empty') {
      this.update({ ...this.state, status: 'empty' });
    } else {
      this.update({ ...this.state, status: 'success', predictions: result.predictions });
    }
  }

  /** Invalidates any in-flight request so stale responses are dropped. */
  private cancelPending(): void {
    clearTimeout(this.timer);
    this.sequence += 1;
    this.failedSelection = null;
  }

  private update(next: AutocompleteState): void {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }
}
