import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { colors, typography, type TextVariant } from '../../theme/theme';

export type TextColor = 'text' | 'muted' | 'primary' | 'danger' | 'success';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: TextColor;
  align?: TextStyle['textAlign'];
  uppercase?: boolean;
}

const colorMap: Record<TextColor, string> = {
  text: colors.text,
  muted: colors.textMuted,
  primary: colors.accent,
  danger: colors.danger,
  success: colors.success,
};

export function Text({
  variant = 'body',
  color = 'text',
  align,
  uppercase,
  style,
  maxFontSizeMultiplier = 1.3,
  ...rest
}: TextProps) {
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typography[variant],
        { color: colorMap[color] },
        align ? { textAlign: align } : null,
        uppercase ? { textTransform: 'uppercase' } : null,
        style,
      ]}
    />
  );
}