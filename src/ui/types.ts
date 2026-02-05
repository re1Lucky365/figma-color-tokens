// Color token parsed from CSS
export interface ColorToken {
  name: string;       // e.g., "red-500"
  value: string;      // e.g., "#fd3921"
  group: string;      // e.g., "red"
  shade: string;      // e.g., "500"
}

// Grouped colors for display
export interface ColorGroup {
  name: string;
  colors: ColorToken[];
  expanded: boolean;
}

// Message types for Figma plugin communication
export interface PluginMessage {
  type: string;
  [key: string]: any;
}

export interface GenerateCardsMessage extends PluginMessage {
  type: 'generate-cards';
  tokens: ColorToken[];
}

export interface FillSelectedCardMessage extends PluginMessage {
  type: 'fill-selected-card';
  token: ColorToken;
}

export interface SaveTokensMessage extends PluginMessage {
  type: 'save-tokens';
  rawTokens: string;
}

export interface GetTokensMessage extends PluginMessage {
  type: 'get-tokens';
}

export interface TokensLoadedMessage extends PluginMessage {
  type: 'tokens-loaded';
  rawTokens: string;
}

export interface CardsGeneratedMessage extends PluginMessage {
  type: 'cards-generated';
  count: number;
}

export interface CardFilledMessage extends PluginMessage {
  type: 'card-filled';
  tokenName: string;
}

export interface ErrorMessage extends PluginMessage {
  type: 'error';
  message: string;
}

export interface SelectionChangedMessage extends PluginMessage {
  type: 'selection-changed';
  hasSelection: boolean;
  isValidTemplate: boolean;
}

// Component props types
export interface ComponentProps {
  [key: string]: any;
}

// App state
export interface AppState {
  currentView: 'preview' | 'edit';
  rawTokens: string;
  parsedTokens: ColorToken[];
  colorGroups: ColorGroup[];
  isLoading: boolean;
  hasSelection: boolean;
  isValidTemplate: boolean;
  message?: {
    text: string;
    type: 'error' | 'success';
  };
}
