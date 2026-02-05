import { Component } from './Component';
import { ComponentProps, ColorGroup, ColorToken } from '../types';
import { ColorCircle } from './ColorCircle';

export interface ColorGroupProps extends ComponentProps {
  group: ColorGroup;
  onToggle: (groupName: string) => void;
  onColorClick?: (token: ColorToken) => void;
}

export class ColorGroupComponent extends Component<ColorGroupProps> {
  protected render(): HTMLElement {
    const { group, onToggle, onColorClick } = this.props;
    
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
    // Triangle SVG - points right when collapsed, down when expanded
    chevron.innerHTML = `<svg width="6" height="6" viewBox="0 0 6 6" fill="none">
      <path d="M0 0L6 3L0 6V0Z" fill="currentColor"/>
    </svg>`;
    header.appendChild(chevron);
    
    container.appendChild(header);
    
    // Colors row (only shown when expanded)
    if (group.expanded) {
      const colorsRow = this.createElement('div', { className: 'color-group-colors' });
      
      group.colors.forEach(token => {
        const circle = new ColorCircle({ 
          token,
          onClick: onColorClick,
        });
        circle.mount(colorsRow);
        this.children.push(circle);
      });
      
      container.appendChild(colorsRow);
    }
    
    return container;
  }
}
