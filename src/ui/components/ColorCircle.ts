import { Component } from './Component';
import { ComponentProps, ColorToken } from '../types';

export interface ColorCircleProps extends ComponentProps {
  token: ColorToken;
  onClick?: (token: ColorToken) => void;
}

export class ColorCircle extends Component<ColorCircleProps> {
  protected render(): HTMLElement {
    const { token, onClick } = this.props;
    
    return this.createElement('div', {
      className: 'color-circle',
      style: { backgroundColor: token.value },
      title: `${token.name}: ${token.value}\nClick to fill selected card`,
      onClick: (e: Event) => {
        e.stopPropagation();
        if (onClick) {
          onClick(token);
        }
      },
    });
  }
}
