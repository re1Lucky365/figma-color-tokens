import { AppState, ColorToken, ColorGroup } from '../types';

type StateListener<T = AppState> = (state: T) => void;

/**
 * Parse CSS color tokens from raw string
 * Supports format: --color-{group}-{shade}: #{hex};
 */
function parseColorTokens(rawTokens: string): ColorToken[] {
  const tokens: ColorToken[] = [];
  
  // Match patterns like: --color-red-500: #fd3921;
  const regex = /--color-([a-zA-Z]+)-(\d+):\s*(#[0-9a-fA-F]{3,8}|rgb[a]?\([^)]+\)|[a-zA-Z]+)/g;
  
  let match;
  while ((match = regex.exec(rawTokens)) !== null) {
    const [, group, shade, value] = match;
    tokens.push({
      name: `${group}-${shade}`,
      value: value.trim(),
      group: group.toLowerCase(),
      shade,
    });
  }
  
  return tokens;
}

/**
 * Group tokens by their color group name
 */
function groupTokens(tokens: ColorToken[]): ColorGroup[] {
  const groupMap = new Map<string, ColorToken[]>();
  
  tokens.forEach(token => {
    const existing = groupMap.get(token.group) || [];
    existing.push(token);
    groupMap.set(token.group, existing);
  });
  
  // Convert to array and sort by shade within each group
  return Array.from(groupMap.entries()).map(([name, colors]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1), // Capitalize
    colors: colors.sort((a, b) => parseInt(a.shade) - parseInt(b.shade)),
    expanded: true, // Default to expanded
  }));
}

export class Store {
  private state: AppState;
  private listeners: Set<StateListener> = new Set();

  constructor(initialState: AppState) {
    this.state = initialState;
  }

  /**
   * Get the current state
   */
  public getState(): AppState {
    return { ...this.state };
  }

  /**
   * Update the state and notify listeners
   */
  public setState(partial: Partial<AppState>): void {
    const oldState = this.state;
    this.state = { ...this.state, ...partial };
    
    // Only notify if state actually changed
    if (JSON.stringify(oldState) !== JSON.stringify(this.state)) {
      this.notifyListeners();
    }
  }

  /**
   * Subscribe to state changes
   * Returns an unsubscribe function
   */
  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners of state change
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      listener(this.getState());
    });
  }

  // Convenience methods

  public setCurrentView(view: 'preview' | 'edit'): void {
    this.setState({ currentView: view });
  }

  public setRawTokens(rawTokens: string): void {
    const parsedTokens = parseColorTokens(rawTokens);
    const colorGroups = groupTokens(parsedTokens);
    this.setState({ rawTokens, parsedTokens, colorGroups });
  }

  public setLoading(isLoading: boolean): void {
    this.setState({ isLoading });
  }

  public setHasSelection(hasSelection: boolean, isValidTemplate: boolean = false): void {
    this.setState({ hasSelection, isValidTemplate });
  }

  public setMessage(text: string, type: 'error' | 'success'): void {
    this.setState({ message: { text, type } });
  }

  public clearMessage(): void {
    this.setState({ message: undefined });
  }

  public toggleGroupExpanded(groupName: string): void {
    const colorGroups = this.state.colorGroups.map(group => {
      if (group.name === groupName) {
        return { ...group, expanded: !group.expanded };
      }
      return group;
    });
    this.setState({ colorGroups });
  }

  public getParsedTokens(): ColorToken[] {
    return this.state.parsedTokens;
  }
}

// Create a singleton store instance
export const store = new Store({
  currentView: 'edit',
  rawTokens: '',
  parsedTokens: [],
  colorGroups: [],
  isLoading: false,
  hasSelection: false,
  isValidTemplate: false,
  message: undefined,
});
