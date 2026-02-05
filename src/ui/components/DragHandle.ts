import { Component } from './Component';
import { ComponentProps } from '../types';

export interface DragHandleProps extends ComponentProps {
  // No specific props needed - just renders the icon
}

export class DragHandle extends Component<DragHandleProps> {
  protected render(): HTMLElement {
    const handle = this.createElement('div', { className: 'drag-handle' });
    
    // Three-line drag icon SVG
    handle.innerHTML = `
      <svg width="6" height="10" viewBox="0 0 6 10" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="0" y1="1" x2="6" y2="1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="0" y1="5" x2="6" y2="5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="0" y1="9" x2="6" y2="9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    `;
    
    return handle;
  }
}
