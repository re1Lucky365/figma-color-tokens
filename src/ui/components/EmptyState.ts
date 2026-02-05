import { Component } from './Component';
import { ComponentProps } from '../types';

export interface EmptyStateProps extends ComponentProps {
  text: string;
}

export class EmptyState extends Component<EmptyStateProps> {
  protected render(): HTMLElement {
    const { text } = this.props;
    
    return this.createElement('div', { className: 'empty-state' }, text);
  }
}
