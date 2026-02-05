import { Component } from './Component';
import { ComponentProps } from '../types';

export interface TokenEditorProps extends ComponentProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export class TokenEditor extends Component<TokenEditorProps> {
  private textareaElement: HTMLTextAreaElement | null = null;

  protected render(): HTMLElement {
    const { value, onChange, placeholder = 'Paste tokens here' } = this.props;
    
    const container = this.createElement('div', { className: 'token-editor' });
    
    this.textareaElement = this.createElement('textarea', {
      className: 'token-editor-textarea',
      placeholder,
      onInput: (e: Event) => {
        const target = e.target as HTMLTextAreaElement;
        onChange(target.value);
      },
    }) as HTMLTextAreaElement;
    
    this.textareaElement.value = value;
    container.appendChild(this.textareaElement);
    
    return container;
  }

  public getValue(): string {
    return this.textareaElement?.value || '';
  }

  public setValue(value: string): void {
    if (this.textareaElement) {
      this.textareaElement.value = value;
    }
  }

  public focus(): void {
    this.textareaElement?.focus();
  }
}
