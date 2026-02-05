import { Component } from './components/Component';
import { Tabs } from './components/Tabs';
import { Button } from './components/Button';
import { TokenEditor } from './components/TokenEditor';
import { ColorGroupComponent } from './components/ColorGroupComponent';
import { ColorGroupsEditor } from './components/ColorGroupsEditor';
import { Message } from './components/Message';
import { EmptyState } from './components/EmptyState';
import { store } from './state/Store';
import {
  PluginMessage,
  TokensLoadedMessage,
  CardsGeneratedMessage,
  CardFilledMessage,
  ErrorMessage,
  SelectionChangedMessage,
} from './types';

export class App extends Component {
  private tabs!: Tabs;
  private tokenEditor!: TokenEditor;
  private generateButton!: Button;
  private messageComponent!: Message;
  private unsubscribe?: () => void;
  private currentView: 'preview' | 'edit' | 'raw' = 'raw';
  private messageTimeout?: ReturnType<typeof setTimeout>;
  private colorGroupsSnapshot: string = '';
  private editableGroupsSnapshot: string = '';

  constructor() {
    super({});
    this.setupMessageListener();
    this.requestInitialData();
  }

  protected render(): HTMLElement {
    const root = this.createElement('div', { className: 'app-root' });
    const state = store.getState();
    this.currentView = state.currentView;
    this.colorGroupsSnapshot = JSON.stringify(state.colorGroups);
    this.editableGroupsSnapshot = JSON.stringify(state.editableGroups);

    // Tabs
    this.tabs = new Tabs({
      activeTab: state.currentView,
      onTabChange: (tab) => {
        store.setCurrentView(tab);
      },
    });
    this.tabs.mount(root);

    // Content area
    const content = this.createElement('div', { className: 'content' });

    if (state.currentView === 'preview') {
      this.renderPreviewView(content, state);
    } else if (state.currentView === 'edit') {
      this.renderEditView(content, state);
    } else {
      this.renderRawView(content, state);
    }

    root.appendChild(content);

    // Message component
    this.messageComponent = new Message({
      text: state.message?.text,
      type: state.message?.type,
      visible: !!state.message,
    });
    this.messageComponent.mount(root);

    // Footer with generate button (always visible)
    const footer = this.createElement('div', { className: 'footer' });
    
    const hasTokens = state.parsedTokens.length > 0;
    const canGenerate = hasTokens && state.isValidTemplate;
    
    let buttonText = 'Generate color cards';
    if (state.isLoading) {
      buttonText = 'Generating...';
    } else if (!state.hasSelection) {
      buttonText = 'Select sample color card';
    } else if (!state.isValidTemplate) {
      buttonText = 'Select sample color card';
    }
    
    this.generateButton = new Button({
      text: buttonText,
      onClick: () => this.generateCards(),
      disabled: state.isLoading || !canGenerate,
    });
    this.generateButton.mount(footer);
    
    root.appendChild(footer);

    return root;
  }

  private renderRawView(container: HTMLElement, state: ReturnType<typeof store.getState>): void {
    this.tokenEditor = new TokenEditor({
      value: state.rawTokens,
      onChange: (value) => {
        store.setRawTokens(value);
        this.sendMessage({ type: 'save-tokens', rawTokens: value });
      },
      placeholder: '--color-red-500: #fd3921;\n--color-green-500: #4ac264;\n--color-sky-500: #3e85ec;',
    });
    this.tokenEditor.mount(container);
  }

  private renderEditView(container: HTMLElement, state: ReturnType<typeof store.getState>): void {
    const editor = new ColorGroupsEditor({
      groups: state.editableGroups,
      onGroupNameChange: (groupId, newName) => {
        store.updateGroupName(groupId, newName);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
      onTokenNameChange: (groupId, tokenId, newName) => {
        store.updateTokenName(groupId, tokenId, newName);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
      onTokenHexChange: (groupId, tokenId, newHex) => {
        store.updateTokenHex(groupId, tokenId, newHex);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
      onPlaceholderFilled: (groupId, name, hex) => {
        store.addTokenToGroup(groupId, name, hex);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
      onAddGroup: () => {
        store.addNewGroup();
      },
      onReorderGroups: (fromIndex, toIndex) => {
        store.reorderGroups(fromIndex, toIndex);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
      onReorderTokens: (groupId, fromIndex, toIndex) => {
        store.reorderTokens(groupId, fromIndex, toIndex);
        this.sendMessage({ type: 'save-tokens', rawTokens: store.getState().rawTokens });
      },
    });
    editor.mount(container);
    this.children.push(editor);
  }

  private renderPreviewView(container: HTMLElement, state: ReturnType<typeof store.getState>): void {
    if (state.colorGroups.length === 0) {
      const emptyState = new EmptyState({ text: 'No tokens' });
      emptyState.mount(container);
      this.children.push(emptyState);
      return;
    }

    const groupsContainer = this.createElement('div', { className: 'color-groups' });

    state.colorGroups.forEach(group => {
      const groupComponent = new ColorGroupComponent({
        group,
        onToggle: (groupName) => store.toggleGroupExpanded(groupName),
        onColorClick: (token) => this.fillSelectedCard(token),
      });
      groupComponent.mount(groupsContainer);
      this.children.push(groupComponent);
    });

    container.appendChild(groupsContainer);
  }

  private fillSelectedCard(token: import('./types').ColorToken): void {
    this.sendMessage({
      type: 'fill-selected-card',
      token,
    });
  }

  protected onMount(): void {
    // Subscribe to store changes
    this.unsubscribe = store.subscribe((state) => {
      this.handleStateChange(state);
    });
  }

  protected onUnmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
    }
  }

  private handleStateChange(state: ReturnType<typeof store.getState>): void {
    // Check if view changed - need full rerender
    if (state.currentView !== this.currentView) {
      this.rerender();
      return;
    }

    // Re-render preview view when color groups change (e.g., expand/collapse)
    const newColorGroupsSnapshot = JSON.stringify(state.colorGroups);
    if (state.currentView === 'preview' && newColorGroupsSnapshot !== this.colorGroupsSnapshot) {
      this.rerender();
      return;
    }

    // Re-render edit view when editable groups structurally change (new groups, new tokens, reorder)
    // But NOT on every edit (typing in inputs) - those updates don't trigger notifyListeners
    const newEditableGroupsSnapshot = JSON.stringify(state.editableGroups);
    if (state.currentView === 'edit' && newEditableGroupsSnapshot !== this.editableGroupsSnapshot) {
      this.rerender();
      return;
    }

    // Update message component
    this.messageComponent?.update({
      text: state.message?.text,
      type: state.message?.type,
      visible: !!state.message,
    });

    // Update generate button
    const hasTokens = state.parsedTokens.length > 0;
    const canGenerate = hasTokens && state.isValidTemplate;
    
    let buttonText = 'Generate color cards';
    if (state.isLoading) {
      buttonText = 'Generating...';
    } else if (!state.hasSelection || !state.isValidTemplate) {
      buttonText = 'Select sample color card';
    }
    
    this.generateButton?.update({
      text: buttonText,
      disabled: state.isLoading || !canGenerate,
    });
  }

  private generateCards(): void {
    const tokens = store.getParsedTokens();
    
    if (tokens.length === 0) {
      store.setMessage('No tokens to generate', 'error');
      return;
    }

    store.setLoading(true);
    store.clearMessage();

    this.sendMessage({
      type: 'generate-cards',
      tokens,
    });
  }

  private setupMessageListener(): void {
    window.onmessage = (event) => {
      const msg: PluginMessage = event.data.pluginMessage;
      if (msg) {
        this.handlePluginMessage(msg);
      }
    };
  }

  private handlePluginMessage(msg: PluginMessage): void {
    switch (msg.type) {
      case 'tokens-loaded':
        this.handleTokensLoaded(msg as TokensLoadedMessage);
        break;
      case 'cards-generated':
        this.handleCardsGenerated(msg as CardsGeneratedMessage);
        break;
      case 'card-filled':
        this.handleCardFilled(msg as CardFilledMessage);
        break;
      case 'error':
        this.handleError(msg as ErrorMessage);
        break;
      case 'selection-changed':
        this.handleSelectionChanged(msg as SelectionChangedMessage);
        break;
    }
  }

  private handleTokensLoaded(msg: TokensLoadedMessage): void {
    store.setRawTokens(msg.rawTokens);
  }

  private handleCardsGenerated(msg: CardsGeneratedMessage): void {
    store.setLoading(false);
    store.setMessage(`Generated ${msg.count} color cards`, 'success');
    this.autoDismissMessage();
  }

  private handleCardFilled(msg: CardFilledMessage): void {
    store.setMessage(`Filled with ${msg.tokenName}`, 'success');
    this.autoDismissMessage();
  }

  private autoDismissMessage(): void {
    // Auto-dismiss success message after 2 seconds
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
    }
    this.messageTimeout = setTimeout(() => {
      store.clearMessage();
    }, 2000);
  }

  private handleError(msg: ErrorMessage): void {
    store.setLoading(false);
    store.setMessage(msg.message || 'Error occurred', 'error');
  }

  private handleSelectionChanged(msg: SelectionChangedMessage): void {
    store.setHasSelection(msg.hasSelection, msg.isValidTemplate);
  }

  private sendMessage(msg: PluginMessage): void {
    parent.postMessage({ pluginMessage: msg }, '*');
  }

  private requestInitialData(): void {
    this.sendMessage({ type: 'get-tokens' });
  }
}
