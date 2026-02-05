import { Component } from './Component';
import { ComponentProps } from '../types';

export interface MessageProps extends ComponentProps {
  text?: string;
  type?: 'error' | 'success';
  visible?: boolean;
}

export class Message extends Component<MessageProps> {
  protected render(): HTMLElement {
    const { text = '', type = 'error', visible = false } = this.props;
    
    const classNames = ['message', `message--${type}`, visible ? 'message--visible' : '']
      .filter(Boolean)
      .join(' ');
    
    return this.createElement('div', { className: classNames }, text);
  }
}
