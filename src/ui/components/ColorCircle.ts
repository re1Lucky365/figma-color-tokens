import { Component } from './Component';
import { ComponentProps, ColorToken } from '../types';

export interface ColorCircleProps extends ComponentProps {
  token: ColorToken;
}

export class ColorCircle extends Component<ColorCircleProps> {
  protected render(): HTMLElement {
    const { token } = this.props;
    
    return this.createElement('div', {
      className: 'color-circle',
      style: { backgroundColor: token.value },
      title: `${token.name}: ${token.value}`,
    });
  }
}
