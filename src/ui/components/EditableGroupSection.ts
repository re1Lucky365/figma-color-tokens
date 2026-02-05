import { Component } from './Component';
import { ComponentProps, EditableColorGroup } from '../types';
import { DragHandle } from './DragHandle';
import { TextInput } from './TextInput';
import { EditableColorRow } from './EditableColorRow';

export interface EditableGroupSectionProps extends ComponentProps {
  group: EditableColorGroup;
  onGroupNameChange?: (groupId: string, newName: string) => void;
  onTokenNameChange?: (groupId: string, tokenId: string, newName: string) => void;
  onTokenHexChange?: (groupId: string, tokenId: string, newHex: string) => void;
  onPlaceholderFilled?: (groupId: string, name: string, hex: string) => void;
  onReorderTokens?: (groupId: string, fromIndex: number, toIndex: number) => void;
  onDragStart?: (groupId: string) => void;
  onDragEnd?: () => void;
  onDragOver?: (e: DragEvent) => void;
  onDrop?: (e: DragEvent) => void;
}

export class EditableGroupSection extends Component<EditableGroupSectionProps> {
  private dragOverIndex: number = -1;
  private draggingTokenIndex: number = -1;
  private rowContainers: HTMLElement[] = [];

  protected render(): HTMLElement {
    const {
      group,
      onGroupNameChange,
      onTokenNameChange,
      onTokenHexChange,
      onPlaceholderFilled,
      onReorderTokens,
      onDragStart,
      onDragEnd,
      onDragOver,
      onDrop,
    } = this.props;

    this.rowContainers = [];

    const section = this.createElement('div', {
      className: 'editable-group',
      draggable: true,
    });

    section.setAttribute('data-group-id', group.id);

    // Drag event handlers for group
    section.addEventListener('dragstart', (e) => {
      // Only handle group drag if dragging from header
      const target = e.target as HTMLElement;
      if (!target.closest('.editable-group-header')) {
        e.stopPropagation();
        return;
      }
      section.classList.add('dragging');
      if (onDragStart) onDragStart(group.id);
      e.dataTransfer!.effectAllowed = 'move';
      e.dataTransfer!.setData('text/plain', group.id);
    });

    section.addEventListener('dragend', () => {
      section.classList.remove('dragging');
      if (onDragEnd) onDragEnd();
    });

    // Group header with drag handle and name input
    const header = this.createElement('div', { className: 'editable-group-header' });

    const dragHandle = new DragHandle({});
    dragHandle.mount(header);
    this.children.push(dragHandle);

    const groupNameInput = new TextInput({
      value: group.name,
      placeholder: 'Group name',
      onChange: (value) => {
        if (onGroupNameChange) {
          onGroupNameChange(group.id, value);
        }
      },
    });
    groupNameInput.mount(header);
    this.children.push(groupNameInput);

    section.appendChild(header);

    // Color rows container
    const colorsContainer = this.createElement('div', { className: 'editable-group-colors' });

    // Set up drag-over and drop for reordering within group (from parent - for group reordering)
    if (onDragOver) {
      colorsContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        onDragOver(e);
      });
    }

    if (onDrop) {
      colorsContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        onDrop(e);
      });
    }

    // Clear all drag-over states
    const clearAllDragOver = () => {
      this.rowContainers.forEach(container => {
        container.classList.remove('drag-over');
      });
      this.dragOverIndex = -1;
    };

    // Render each color token wrapped in a container for drag feedback
    group.colors.forEach((token, index) => {
      const rowContainer = this.createElement('div', {
        className: 'editable-color-row-container',
      });
      rowContainer.setAttribute('data-index', String(index));

      // Drag over handler for token reordering
      rowContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        // Only show indicator if we're dragging a token (not a group)
        if (this.draggingTokenIndex === -1) return;
        
        // Don't show indicator on the dragged item itself
        if (index === this.draggingTokenIndex) return;

        if (this.dragOverIndex !== index) {
          clearAllDragOver();
          this.dragOverIndex = index;
          rowContainer.classList.add('drag-over');
        }
      });

      rowContainer.addEventListener('dragleave', (e) => {
        const relatedTarget = e.relatedTarget as HTMLElement;
        // Only clear if actually leaving this container
        if (!rowContainer.contains(relatedTarget)) {
          rowContainer.classList.remove('drag-over');
          if (this.dragOverIndex === index) {
            this.dragOverIndex = -1;
          }
        }
      });

      rowContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const fromIndex = this.draggingTokenIndex;
        const toIndex = index;
        
        clearAllDragOver();
        this.draggingTokenIndex = -1;
        
        if (fromIndex !== -1 && fromIndex !== toIndex && onReorderTokens) {
          onReorderTokens(group.id, fromIndex, toIndex);
        }
      });

      const colorRow = new EditableColorRow({
        token,
        groupId: group.id,
        onNameChange: (tokenId, newName) => {
          if (onTokenNameChange) {
            onTokenNameChange(group.id, tokenId, newName);
          }
        },
        onHexChange: (tokenId, newHex) => {
          if (onTokenHexChange) {
            onTokenHexChange(group.id, tokenId, newHex);
          }
        },
        onPlaceholderFilled: (gId, name, hex) => {
          if (onPlaceholderFilled) {
            onPlaceholderFilled(gId, name, hex);
          }
        },
        onDragStart: () => {
          this.draggingTokenIndex = index;
        },
        onDragEnd: () => {
          clearAllDragOver();
          this.draggingTokenIndex = -1;
        },
      });
      colorRow.mount(rowContainer);
      this.children.push(colorRow);
      
      this.rowContainers.push(rowContainer);
      colorsContainer.appendChild(rowContainer);
    });

    section.appendChild(colorsContainer);

    return section;
  }
}
