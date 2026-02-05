import { Component } from './Component';
import { ComponentProps } from '../types';

export interface TabsProps extends ComponentProps {
  activeTab: 'preview' | 'edit';
  onTabChange: (tab: 'preview' | 'edit') => void;
}

export class Tabs extends Component<TabsProps> {
  protected render(): HTMLElement {
    const { activeTab, onTabChange } = this.props;
    
    const container = this.createElement('div', { className: 'tabs-container' });
    
    const tabs = this.createElement('div', { className: 'tabs' });
    
    // Preview tab
    const previewTab = this.createElement('button', {
      className: `tab ${activeTab === 'preview' ? 'tab--active' : ''}`,
      onClick: () => onTabChange('preview'),
    }, 'Preview');
    
    // Edit tab
    const editTab = this.createElement('button', {
      className: `tab ${activeTab === 'edit' ? 'tab--active' : ''}`,
      onClick: () => onTabChange('edit'),
    }, 'Edit');
    
    tabs.appendChild(previewTab);
    tabs.appendChild(editTab);
    container.appendChild(tabs);
    
    // Divider
    const divider = this.createElement('div', { className: 'tabs-divider' });
    container.appendChild(divider);
    
    return container;
  }
}
