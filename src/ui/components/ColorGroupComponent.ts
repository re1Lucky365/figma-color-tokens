import { Component } from './Component';
import { ComponentProps, ColorGroup } from '../types';
import { ColorCircle } from './ColorCircle';

export interface ColorGroupProps extends ComponentProps {
  group: ColorGroup;
  onToggle: (groupName: string) => void;
}

export class ColorGroupComponent extends Component<ColorGroupProps> {
  protected render(): HTMLElement {
    const { group, onToggle } = this.props;
    
    const container = this.createElement('div', { className: 'color-group' });
    
    // Header (clickable to expand/collapse)
    const header = this.createElement('button', {
      className: 'color-group-header',
      onClick: () => onToggle(group.name),
    });
    
    const title = this.createElement('span', { className: 'color-group-title' }, group.name);
    header.appendChild(title);
    
    const chevron = this.createElement('span', {
      className: `color-group-chevron ${group.expanded ? 'color-group-chevron--expanded' : ''}`,
    });
    // Chevron SVG
    chevron.innerHTML = `<svg width="6" height="5" viewBox="0 0 6 5" fill="none">
      <path d="M3 5L0 0H6L3 5Z" fill="currentColor"/>
    </svg>`;
    header.appendChild(chevron);
    
    container.appendChild(header);
    
    // Colors row (only shown when expanded)
    if (group.expanded) {
      const colorsRow = this.createElement('div', { className: 'color-group-colors' });
      
      group.colors.forEach(token => {
        const circle = new ColorCircle({ token });
        circle.mount(colorsRow);
        this.children.push(circle);
      });
      
      container.appendChild(colorsRow);
    }
    
    return container;
  }
}
