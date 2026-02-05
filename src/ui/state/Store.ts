import { AppState, ColorToken, ColorGroup, EditableColorGroup, EditableColorToken } from '../types';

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

/**
 * Convert color groups to editable format with unique IDs
 */
function toEditableGroups(colorGroups: ColorGroup[]): EditableColorGroup[] {
  let tokenIdCounter = 0;
  
  return colorGroups.map((group, groupIndex) => ({
    id: `group-${groupIndex}`,
    name: group.name,
    colors: [
      ...group.colors.map((token) => ({
        id: `token-${tokenIdCounter++}`,
        name: token.name,
        value: token.value,
        group: token.group,
        shade: token.shade,
      })),
      // Add placeholder for adding new colors
      {
        id: `placeholder-${groupIndex}`,
        name: '',
        value: '',
        group: group.name.toLowerCase(),
        shade: '',
        isPlaceholder: true,
      },
    ],
  }));
}

/**
 * Convert editable groups back to raw CSS tokens string
 */
function editableGroupsToRawTokens(editableGroups: EditableColorGroup[]): string {
  const lines: string[] = [];
  
  editableGroups.forEach(group => {
    group.colors.forEach(token => {
      if (!token.isPlaceholder && token.value) {
        const hex = token.value.startsWith('#') ? token.value : `#${token.value}`;
        lines.push(`--color-${token.name}: ${hex};`);
      }
    });
  });
  
  return lines.join('\n');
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

  public setCurrentView(view: 'preview' | 'edit' | 'raw'): void {
    this.setState({ currentView: view });
  }

  public setRawTokens(rawTokens: string): void {
    const parsedTokens = parseColorTokens(rawTokens);
    const colorGroups = groupTokens(parsedTokens);
    const editableGroups = toEditableGroups(colorGroups);
    this.setState({ rawTokens, parsedTokens, colorGroups, editableGroups });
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

  // Editable groups methods

  public getEditableGroups(): EditableColorGroup[] {
    return this.state.editableGroups;
  }

  public updateGroupName(groupId: string, newName: string): void {
    const editableGroups = this.state.editableGroups.map(group => {
      if (group.id === groupId) {
        // Update group name and all token names to reflect new group
        return {
          ...group,
          name: newName,
          colors: group.colors.map(token => {
            if (token.isPlaceholder) {
              return { ...token, group: newName.toLowerCase() };
            }
            // Update token name to use new group name
            const oldGroupName = token.group;
            const newGroupName = newName.toLowerCase();
            // Replace group part in token name: "red-500" -> "blue-500" if group renamed to "blue"
            const newTokenName = token.name.replace(new RegExp(`^${oldGroupName}-`), `${newGroupName}-`);
            return {
              ...token,
              name: newTokenName,
              group: newGroupName,
            };
          }),
        };
      }
      return group;
    });
    // Update without triggering re-parse to avoid re-render
    this.state = { ...this.state, editableGroups };
    this.syncToRawTokensOnly();
  }

  public updateTokenName(groupId: string, tokenId: string, newName: string): void {
    const editableGroups = this.state.editableGroups.map(group => {
      if (group.id === groupId) {
        return {
          ...group,
          colors: group.colors.map(token => {
            if (token.id === tokenId) {
              // Parse name to extract group and shade
              const parts = newName.split('-');
              const shade = parts[parts.length - 1];
              return { ...token, name: newName, shade };
            }
            return token;
          }),
        };
      }
      return group;
    });
    // Update without triggering re-parse to avoid re-render
    this.state = { ...this.state, editableGroups };
    this.syncToRawTokensOnly();
  }

  public updateTokenHex(groupId: string, tokenId: string, newHex: string): void {
    const editableGroups = this.state.editableGroups.map(group => {
      if (group.id === groupId) {
        return {
          ...group,
          colors: group.colors.map(token => {
            if (token.id === tokenId) {
              const hex = newHex.startsWith('#') ? newHex : `#${newHex}`;
              return { ...token, value: hex };
            }
            return token;
          }),
        };
      }
      return group;
    });
    // Update without triggering re-parse to avoid re-render
    this.state = { ...this.state, editableGroups };
    this.syncToRawTokensOnly();
  }

  public addNewGroup(): void {
    const newGroupId = `group-${Date.now()}`;
    const newGroup: EditableColorGroup = {
      id: newGroupId,
      name: 'New',
      colors: [
        {
          id: `placeholder-${newGroupId}`,
          name: '',
          value: '',
          group: 'new',
          shade: '',
          isPlaceholder: true,
        },
      ],
    };
    
    this.setState({
      editableGroups: [...this.state.editableGroups, newGroup],
    });
    // Trigger re-render for new group
    this.notifyListeners();
  }

  public addTokenToGroup(groupId: string, name: string, hex: string): void {
    const editableGroups = this.state.editableGroups.map(group => {
      if (group.id === groupId) {
        const newTokenId = `token-${Date.now()}`;
        const parts = name.split('-');
        const shade = parts[parts.length - 1];
        
        const newToken: EditableColorToken = {
          id: newTokenId,
          name,
          value: hex.startsWith('#') ? hex : `#${hex}`,
          group: group.name.toLowerCase(),
          shade,
        };
        
        // Insert before placeholder
        const colors = group.colors.filter(t => !t.isPlaceholder);
        colors.push(newToken);
        
        // Re-add placeholder
        colors.push({
          id: `placeholder-${group.id}`,
          name: '',
          value: '',
          group: group.name.toLowerCase(),
          shade: '',
          isPlaceholder: true,
        });
        
        return { ...group, colors };
      }
      return group;
    });
    
    this.setState({ editableGroups });
    this.syncToRawTokens();
    // Trigger re-render for new token
    this.notifyListeners();
  }

  public reorderTokens(groupId: string, fromIndex: number, toIndex: number): void {
    const editableGroups = this.state.editableGroups.map(group => {
      if (group.id === groupId) {
        const colors = [...group.colors];
        const [moved] = colors.splice(fromIndex, 1);
        colors.splice(toIndex, 0, moved);
        return { ...group, colors };
      }
      return group;
    });
    this.setState({ editableGroups });
    this.syncToRawTokens();
    // Trigger re-render for reordered tokens
    this.notifyListeners();
  }

  public reorderGroups(fromIndex: number, toIndex: number): void {
    const editableGroups = [...this.state.editableGroups];
    const [moved] = editableGroups.splice(fromIndex, 1);
    editableGroups.splice(toIndex, 0, moved);
    this.setState({ editableGroups });
    this.syncToRawTokens();
    // Trigger re-render for reordered groups
    this.notifyListeners();
  }

  private syncToRawTokens(): void {
    const rawTokens = editableGroupsToRawTokens(this.state.editableGroups);
    const parsedTokens = parseColorTokens(rawTokens);
    const colorGroups = groupTokens(parsedTokens);
    this.state = { ...this.state, rawTokens, parsedTokens, colorGroups };
  }

  private syncToRawTokensOnly(): void {
    const rawTokens = editableGroupsToRawTokens(this.state.editableGroups);
    const parsedTokens = parseColorTokens(rawTokens);
    const colorGroups = groupTokens(parsedTokens);
    this.state = { ...this.state, rawTokens, parsedTokens, colorGroups };
    // Don't notify listeners - avoid re-render while typing
  }
}

// Create a singleton store instance
export const store = new Store({
  currentView: 'raw',
  rawTokens: '',
  parsedTokens: [],
  colorGroups: [],
  editableGroups: [],
  isLoading: false,
  hasSelection: false,
  isValidTemplate: false,
  message: undefined,
});
