import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../theme/theme';

type Variant = 'default' | 'outlined' | 'highlight';

export interface CardProps {
  children: ReactNode;
  variant?: Variant;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  variant = 'default',
  padded = true,
  onPress,
  accessibilityLabel,
  style,
}: CardProps) {
  const base = [styles.base, variantStyles[variant], padded ? styles.padded : null, style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [base, pressed ? styles.pressed : null]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View accessibilityLabel={accessibilityLabel} style={base}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.surface, borderRadius: radius.lg },
  padded: { padding: spacing.lg },
  pressed: { backgroundColor: colors.surfaceElevated },
});

const variantStyles = StyleSheet.create({
  default: {},
  outlined: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  highlight: { borderWidth: 1.5, borderColor: colors.primary },
});