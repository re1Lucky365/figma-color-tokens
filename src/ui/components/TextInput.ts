import { Component } from './Component';
import { ComponentProps } from '../types';

export interface TextInputProps extends ComponentProps {
  value: string;
  placeholder?: string;
  size?: 'default' | 'large';
  disabled?: boolean;
  leadIcon?: string;  // SVG string for optional leading icon
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  id?: string;        // for accessibility
  name?: string;
  ariaLabel?: string;
}

export class TextInput extends Component<TextInputProps> {
  private inputElement: HTMLInputElement | null = null;

  protected render(): HTMLElement {
    const {
      value,
      placeholder = '',
      size = 'default',
      disabled = false,
      leadIcon,
      onChange,
      onFocus,
      onBlur,
      id,
      name,
      ariaLabel,
    } = this.props;

    // Build class names
    const classNames = ['text-input'];
    if (size === 'large') classNames.push('text-input--large');
    if (disabled) classNames.push('text-input--disabled');
    if (leadIcon) classNames.push('text-input--with-icon');
    
    // Create input element
    this.inputElement = document.createElement('input');
    this.inputElement.type = 'text';
    this.inputElement.className = classNames.join(' ');
    this.inputElement.value = value;
    this.inputElement.placeholder = placeholder;
    this.inputElement.disabled = disabled;
    
    if (id) this.inputElement.id = id;
    if (name) this.inputElement.name = name;
    if (ariaLabel) this.inputElement.setAttribute('aria-label', ariaLabel);
    if (disabled) this.inputElement.setAttribute('aria-disabled', 'true');
    
    // Event handlers
    if (onChange) {
      this.inputElement.addEventListener('input', (e) => {
        onChange((e.target as HTMLInputElement).value);
      });
    }
    
    if (onFocus) {
      this.inputElement.addEventListener('focus', onFocus);
    }
    
    if (onBlur) {
      this.inputElement.addEventListener('blur', onBlur);
    }

    // If there's a lead icon, wrap in container
    if (leadIcon) {
      const container = this.createElement('div', { className: 'text-input-container' });
      
      const iconWrapper = this.createElement('span', { className: 'text-input-icon' });
      iconWrapper.innerHTML = leadIcon;
      
      container.appendChild(iconWrapper);
      container.appendChild(this.inputElement);
      
      return container;
    }
    
    return this.inputElement;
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
   * Programmatically blur the input
   */
  public blur(): void {
    if (this.inputElement) {
      this.inputElement.blur();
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
