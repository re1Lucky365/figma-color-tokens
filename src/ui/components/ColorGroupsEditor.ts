import { Component } from './Component';
import { ComponentProps, EditableColorGroup } from '../types';
import { EditableGroupSection } from './EditableGroupSection';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

export interface ColorGroupsEditorProps extends ComponentProps {
  groups: EditableColorGroup[];
  onGroupNameChange?: (groupId: string, newName: string) => void;
  onTokenNameChange?: (groupId: string, tokenId: string, newName: string) => void;
  onTokenHexChange?: (groupId: string, tokenId: string, newHex: string) => void;
  onPlaceholderFilled?: (groupId: string, name: string, hex: string) => void;
  onAddGroup?: () => void;
  onReorderGroups?: (fromIndex: number, toIndex: number) => void;
  onReorderTokens?: (groupId: string, fromIndex: number, toIndex: number) => void;
}

export class ColorGroupsEditor extends Component<ColorGroupsEditorProps> {
  private draggedGroupIndex: number | null = null;
  private dragOverIndex: number | null = null;

  protected render(): HTMLElement {
    const {
      groups,
      onGroupNameChange,
      onTokenNameChange,
      onTokenHexChange,
      onPlaceholderFilled,
      onAddGroup,
      onReorderGroups,
      onReorderTokens,
    } = this.props;

    const container = this.createElement('div', { className: 'color-groups-editor' });

    // Empty state
    if (groups.length === 0) {
      const emptyState = new EmptyState({ text: 'Create new group or paste raw tokens' });
      emptyState.mount(container);
      this.children.push(emptyState);
    } else {
      // Groups container (scrollable)
      const groupsContainer = this.createElement('div', { className: 'color-groups-editor-content' });

      groups.forEach((group, index) => {
        const groupSection = new EditableGroupSection({
          group,
          onGroupNameChange,
          onTokenNameChange,
          onTokenHexChange,
          onPlaceholderFilled,
          onReorderTokens,
          onDragStart: () => {
            this.draggedGroupIndex = index;
          },
          onDragEnd: () => {
            this.draggedGroupIndex = null;
            // Clear all drag-over states
            const items = groupsContainer.querySelectorAll('.color-groups-editor-item');
            items.forEach(item => item.classList.remove('drag-over'));
          },
        });

        const groupWrapper = this.createElement('div', { className: 'color-groups-editor-item' });
        groupWrapper.setAttribute('data-group-index', index.toString());

        // Drag over handler for group reordering
        groupWrapper.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.dataTransfer!.dropEffect = 'move';
          
          if (this.draggedGroupIndex !== null && this.draggedGroupIndex !== index) {
            // Clear previous drag-over
            if (this.dragOverIndex !== null && this.dragOverIndex !== index) {
              const prevItem = groupsContainer.querySelector(`[data-group-index="${this.dragOverIndex}"]`);
              prevItem?.classList.remove('drag-over');
            }
            
            groupWrapper.classList.add('drag-over');
            this.dragOverIndex = index;
          }
        });

        groupWrapper.addEventListener('dragleave', (e) => {
          // Only remove if actually leaving the element
          const rect = groupWrapper.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX >= rect.right ||
            e.clientY < rect.top ||
            e.clientY >= rect.bottom
          ) {
            groupWrapper.classList.remove('drag-over');
            if (this.dragOverIndex === index) {
              this.dragOverIndex = null;
            }
          }
        });

        groupWrapper.addEventListener('drop', (e) => {
          e.preventDefault();
          groupWrapper.classList.remove('drag-over');
          this.dragOverIndex = null;
          
          if (this.draggedGroupIndex !== null && this.draggedGroupIndex !== index && onReorderGroups) {
            onReorderGroups(this.draggedGroupIndex, index);
          }
        });

        groupSection.mount(groupWrapper);
        this.children.push(groupSection);
        groupsContainer.appendChild(groupWrapper);
      });

      container.appendChild(groupsContainer);
    }

    // Footer with +Group button (sticky)
    const footer = this.createElement('div', { className: 'color-groups-editor-footer' });

    const addGroupButton = new Button({
      text: '+ Group',
      onClick: () => {
        if (onAddGroup) onAddGroup();
      },
      variant: 'secondary',
    });
    addGroupButton.mount(footer);
    this.children.push(addGroupButton);

    container.appendChild(footer);

    return container;
  }
}
