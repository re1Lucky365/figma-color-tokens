import { Component } from './Component';
import { ComponentProps } from '../types';

export interface ButtonProps extends ComponentProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export class Button extends Component<ButtonProps> {
  protected render(): HTMLElement {
    const { text, onClick, disabled = false, variant = 'primary', className = '' } = this.props;
    
    const classNames = ['button', `button--${variant}`, className].filter(Boolean).join(' ');
    
    return this.createElement('button', {
      className: classNames,
      onClick,
      disabled,
    }, text);
  }
}
