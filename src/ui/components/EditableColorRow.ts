import { Component } from './Component';
import { ComponentProps, EditableColorToken } from '../types';
import { DragHandle } from './DragHandle';
import { TextInput } from './TextInput';
import { NumericInput } from './NumericInput';

export interface EditableColorRowProps extends ComponentProps {
  token: EditableColorToken;
  groupId: string;  // needed for placeholder conversion
  onNameChange?: (tokenId: string, newName: string) => void;
  onHexChange?: (tokenId: string, newHex: string) => void;
  onPlaceholderFilled?: (groupId: string, name: string, hex: string) => void;
  onDragStart?: (tokenId: string) => void;
  onDragEnd?: () => void;
}

export class EditableColorRow extends Component<EditableColorRowProps> {
  private nameValue: string = '';
  private hexValue: string = '';

  protected render(): HTMLElement {
    const { token, groupId, onNameChange, onHexChange, onPlaceholderFilled, onDragStart, onDragEnd } = this.props;

    const row = this.createElement('div', {
      className: `editable-color-row ${token.isPlaceholder ? 'editable-color-row--placeholder' : ''}`,
      draggable: !token.isPlaceholder,
    });

    // Set data attributes for drag-drop
    if (!token.isPlaceholder) {
      row.setAttribute('data-token-id', token.id);
      
      // Drag event handlers
      row.addEventListener('dragstart', (e) => {
        row.classList.add('dragging');
        if (onDragStart) onDragStart(token.id);
        e.dataTransfer!.effectAllowed = 'move';
        e.dataTransfer!.setData('text/plain', token.id);
      });

      row.addEventListener('dragend', () => {
        row.classList.remove('dragging');
        if (onDragEnd) onDragEnd();
      });
    }

    // Drag handle (only for non-placeholder tokens)
    if (!token.isPlaceholder) {
      const dragHandle = new DragHandle({});
      dragHandle.mount(row);
      this.children.push(dragHandle);
    }

    // Name input (color-red-50 format)
    const nameInput = new TextInput({
      value: token.isPlaceholder ? '' : `color-${token.name}`,
      placeholder: token.isPlaceholder ? 'new color' : '',
      disabled: false,  // Allow editing placeholders
      onChange: (value) => {
        this.nameValue = value;
        if (!token.isPlaceholder && onNameChange) {
          // Extract just the name part after "color-"
          const name = value.startsWith('color-') ? value.substring(6) : value;
          onNameChange(token.id, name);
        }
        // Check if we should convert placeholder to real token
        if (token.isPlaceholder && this.nameValue && this.hexValue) {
          this.convertPlaceholder(groupId, onPlaceholderFilled);
        }
      },
    });
    nameInput.mount(row);
    this.children.push(nameInput);

    // Hex input
    const hexInput = new NumericInput({
      value: token.isPlaceholder ? '' : token.value.replace('#', ''),
      disabled: false,  // Allow editing placeholders
      onChange: (value) => {
        this.hexValue = value;
        if (!token.isPlaceholder && onHexChange) {
          onHexChange(token.id, value);
        }
        // Check if we should convert placeholder to real token
        if (token.isPlaceholder && this.nameValue && this.hexValue) {
          this.convertPlaceholder(groupId, onPlaceholderFilled);
        }
      },
    });
    hexInput.mount(row);
    this.children.push(hexInput);

    return row;
  }

  private convertPlaceholder(groupId: string, onPlaceholderFilled?: (groupId: string, name: string, hex: string) => void): void {
    if (onPlaceholderFilled && this.nameValue && this.hexValue) {
      // Extract name without "color-" prefix
      const name = this.nameValue.startsWith('color-') ? this.nameValue.substring(6) : this.nameValue;
      onPlaceholderFilled(groupId, name, this.hexValue);
    }
  }
}
