import { Component } from './Component';
import { ComponentProps } from '../types';

export interface NumericInputProps extends ComponentProps {
  value: string;        // hex value without #
  prefix?: string;      // default "#"
  disabled?: boolean;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export class NumericInput extends Component<NumericInputProps> {
  private inputElement: HTMLInputElement | null = null;

  protected render(): HTMLElement {
    const {
      value,
      prefix = '#',
      disabled = false,
      onChange,
      onFocus,
      onBlur,
    } = this.props;

    const container = this.createElement('div', {
      className: `numeric-input ${disabled ? 'numeric-input--disabled' : ''}`,
    });

    // Prefix label
    const prefixLabel = this.createElement('span', { className: 'numeric-input-prefix' }, prefix);
    container.appendChild(prefixLabel);

    // Input element
    this.inputElement = document.createElement('input');
    this.inputElement.type = 'text';
    this.inputElement.className = 'numeric-input-field';
    this.inputElement.value = value;
    this.inputElement.disabled = disabled;
    this.inputElement.maxLength = 6; // hex color without #
    
    if (disabled) this.inputElement.setAttribute('aria-disabled', 'true');

    // Event handlers
    if (onChange) {
      this.inputElement.addEventListener('input', (e) => {
        const val = (e.target as HTMLInputElement).value;
        // Allow only hex characters
        const filtered = val.replace(/[^0-9a-fA-F]/g, '');
        if (val !== filtered) {
          this.inputElement!.value = filtered;
        }
        onChange(filtered);
      });
    }

    if (onFocus) {
      this.inputElement.addEventListener('focus', onFocus);
    }

    if (onBlur) {
      this.inputElement.addEventListener('blur', onBlur);
    }

    container.appendChild(this.inputElement);

    return container;
  }

  /**
   * Programmatically focus the input
   */
  public focus(): void {
    if (this.inputElement) {
      this.inputElement.focus();
    }
  }

  /**
   * Get current input value
   */
  public getValue(): string {
    return this.inputElement?.value || '';
  }

  /**
   * Set input value programmatically
   */
  public setValue(value: string): void {
    if (this.inputElement) {
      this.inputElement.value = value;
    }
  }
}
